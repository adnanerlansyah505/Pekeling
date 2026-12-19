# Provider Autentikasi & Pengiriman OTP

Dokumen ini menjelaskan dua lapisan yang sengaja dipisah:

1. **Identitas** — siapa yang memverifikasi user. Dipilih lewat `AUTH_PROVIDER`.
2. **Pengiriman OTP** — bagaimana kode 6 digit sampai ke user. Dipilih lewat
   `OTP_PROVIDER`.

Keduanya independen. Hari ini identitas memakai `local` (aplikasi ini sendiri),
sedangkan pengiriman bisa `console` (gratis, untuk pilot) atau `otp-id`
(WhatsApp/SMS sungguhan).

```
UI (form auth)
  │
  ├─ POST /api/auth/login (phone + password)  ← jalur utama, tanpa OTP
  │     └─ AuthProvider.verifyPassword()
  │
  ├─ POST /api/auth/request-otp               ← hanya setelah user memilih OTP
  │     └─ AuthService (policy nomor terdaftar/cooldown)
  │           └─ AuthProvider.startChallenge()  ← adapter identitas (`local`)
  │                 ├─ buat baris otp_codes (hash + pepper)
  │                 └─ OtpProvider.send()        ← adapter pengiriman (`console`/`otp-id`)
  │
  ├─ POST /api/auth/verify-otp   (cek kode, belum dikonsumsi)
  │     └─ AuthProvider.checkChallenge()
  │
  └─ POST /api/auth/register | login (OTP) | reset-password
        └─ AuthProvider.verifyChallenge() (konsumsi kode)
              └─ AuthService membuat user/sesi + cookie
```

Login default adalah nomor HP → password. OTP tidak dikirim otomatis: user harus
memilih “Masuk dengan kode OTP” atau memulai lupa password. Dengan begitu biaya
pengiriman provider hanya keluar saat jalur cadangan benar-benar dipakai.

## Invarian

Aturan berikut tidak boleh berubah saat menambah provider:

- **Provider hanya memverifikasi identitas.** Kontraknya mengembalikan
  `AuthIdentity` (`provider`, `phone`, `phoneVerified`, opsional `externalId`).
- **Pembuatan user, sesi, dan cookie selalu di `AuthService`.** Mengganti
  provider tidak boleh mengubah model sesi (JWT access + refresh opaque di
  cookie `httpOnly`).
- **Kontrak `/api/auth/*` stabil.** Perubahan harus aditif; UI memakai
  capabilities dari `GET /api/auth/config`, bukan nama provider.
- **Kode OTP tidak pernah disimpan plaintext.** Hanya hash + pepper di
  `otp_codes`; verifikasi tetap lokal.
- **Pengiriman gagal = kode dibuang.** Baris OTP diinvalidasi sebelum error
  dikembalikan, sehingga kode yang tidak pernah sampai tidak bisa dipakai.

## Konfigurasi

| Variabel                | Default              | Fungsi                                                    |
| ----------------------- | -------------------- | --------------------------------------------------------- |
| `AUTH_PROVIDER`         | `local`              | Slug adapter identitas. Wajib terdaftar di registry.      |
| `OTP_PROVIDER`          | `console`            | Adapter pengiriman OTP: `console` atau `otp-id`.          |
| `OTP_CHANNEL`           | `whatsapp`           | Channel utama OTP.id (`whatsapp`/`sms`).                  |
| `OTP_FALLBACK_CHANNEL`  | `sms`                | Channel cadangan; kosongkan untuk menonaktifkan fallback. |
| `OTP_BRAND`             | `Pekeling`           | Nama brand di pesan OTP.                                  |
| `OTPID_API_KEY`         | —                    | Wajib bila `OTP_PROVIDER=otp-id`. Hanya untuk server.     |
| `OTPID_BASE_URL`        | `https://api.otp.id` | Override endpoint (pengujian).                            |
| `OTPID_TIMEOUT_MS`      | `10000`              | Timeout request ke OTP.id.                                |
| `ALLOW_DEV_OTP_PREVIEW` | `false`              | Development saja; mengembalikan `devCode` di respons API. |

`AUTH_PROVIDER` divalidasi dua kali:

- Saat boot, `src/instrumentation.ts` memeriksa slug terhadap
  `AUTH_PROVIDER_IDS`. Typo menggagalkan startup, bukan login pertama.
- Saat request, registry di `src/server/modules/auth/providers/index.ts`
  memastikan adapter benar-benar ada. Typecheck menjaga daftar id dan adapter
  tetap sinkron.

Slug yang tidak valid atau tidak terdaftar akan menampilkan daftar provider
yang tersedia pada pesan error.

## Kontrak `AuthProvider`

```ts
interface AuthProvider {
  readonly id: string;
  readonly mode: 'server' | 'client' | 'redirect';
  readonly capabilities: {
    otp: boolean;
    password: boolean;
    passwordReset: boolean;
    registration: boolean;
  };
  readonly client?: { strategy: string; config: Record<string, string> } | null;

  startChallenge?(input: { phone: string; purpose: AuthPurpose }): Promise<ChallengeResult>;
  checkChallenge?(input: VerifyRequest): Promise<void>;
  verifyChallenge?(input: VerifyRequest): Promise<AuthIdentity>;
  verifyPassword?(input: VerifyRequest): Promise<AuthIdentity>;
}
```

Method bersifat opsional. Bila provider tidak mendukung suatu strategi,
`AuthService` mengembalikan `NOT_IMPLEMENTED` dengan pesan yang bisa
ditampilkan UI. `mode: 'client'` berarti tantangan diselesaikan SDK di browser;
`mode: 'server'` berarti tantangan dikelola server (seperti `local`).

### `GET /api/auth/config`

Endpoint publik, tanpa sesi dan tanpa rahasia:

```json
{
  "data": {
    "provider": "local",
    "mode": "server",
    "capabilities": {
      "otp": true,
      "password": true,
      "passwordReset": true,
      "registration": true
    },
    "client": null
  }
}
```

UI hanya membaca `capabilities`/`mode`. Form login, daftar, dan lupa password
tidak boleh mengecek `provider === 'local'`.

## Menambah identity provider

Contoh: provider fiktif `acme`.

1. Tambahkan id ke `AUTH_PROVIDER_IDS` di `src/shared/auth-provider.ts`.
2. Buat `src/server/modules/auth/providers/acme.ts` yang mengembalikan
   `AuthProvider`. Normalisasi nomor ke E.164 dan isi `capabilities` sesuai
   dukungan nyata.
3. Daftarkan factory di `registry` pada
   `src/server/modules/auth/providers/index.ts`. Typecheck akan gagal bila ada
   id tanpa adapter.
4. Implementasikan hanya method yang didukung. `verifyChallenge` dipakai
   register/login/reset; `verifyPassword` dipakai login password;
   `startChallenge`/`checkChallenge` dipakai alur OTP.
5. Untuk provider dengan SDK browser (`mode: 'client'`), isi `client` dengan
   konfigurasi publik saja. Jangan pernah mengirim API secret/service account.
   Alur browser saat ini hanya mendukung `mode: 'server'`; menambah provider
   client berarti menambah form/SDK di UI dan endpoint penukaran token.
6. Uji dengan `GET /api/auth/config`, login, daftar, dan reset di environment
   staging sebelum mengubah produksi.

### Batasan linking identitas

Saat ini `users.phone` (E.164, unik) adalah kunci identitas. Provider yang tidak
memberi nomor HP tidak bisa dipetakan. Tabel `identities` (provider + subject →
user) sengaja ditunda sampai ada adapter eksternal pertama yang benar-benar
dipakai. Konsekuensinya:

- Satu deployment hanya memakai satu provider aktif.
- User dari provider eksternal akan dibuat/ditemukan berdasarkan nomor HP
  terverifikasi.
- Belum ada alur “hubungkan akun” atau migrasi user antar-provider.

### Resep Firebase (belum dipasang)

Firebase bukan drop-in `OTP_PROVIDER`; ia identity provider dengan SDK browser.
Langkah yang diperlukan:

1. Aktifkan Phone sign-in di Firebase dan simpan konfigurasi publik
   (`apiKey`, `authDomain`, `projectId`) untuk client.
2. Di browser, verifikasi nomor dengan `signInWithPhoneNumber`, lalu ambil ID
   token.
3. Tambahkan endpoint aditif, mis. `POST /api/auth/exchange`, yang memverifikasi
   ID token memakai `firebase-admin` di server (service account hanya di env
   server).
4. Tambahkan method baru pada kontrak provider, mis. `verifyCredential()`, yang
   mengembalikan `AuthIdentity` dari token tersebut; lalu panggil alur
   pembuatan sesi yang sama di `AuthService`.
5. Daftarkan adapter `firebase` dengan `mode: 'client'`,
   `capabilities.otp = false` (tantangan ditangani Firebase), dan
   `client.strategy = 'firebase'`.
6. Ganti form auth ke alur SDK Firebase. `OTP_PROVIDER` tidak lagi dipakai
   selama `AUTH_PROVIDER=firebase`.

Jangan set `AUTH_PROVIDER=firebase` sebelum langkah 3–6 selesai; registry akan
menolak id yang belum terdaftar.

## OTP.id

Adapter memakai SDK resmi `@otp-id/sdk` dan memanggil `sendOtp` (setara
`POST /v3/send`). Kode dibuat oleh aplikasi, bukan OTP.id, sehingga:

- `otp_codes` tetap menjadi sumber kebenaran verifikasi.
- OTP.id hanya bertanggung jawab mengantarkan pesan.
- Kode yang gagal dikirim tidak pernah dianggap valid.

Perilaku adapter:

- Nomor dikirim sebagai digit tanpa `+` (mis. `62812...`).
- `ttl` mengikuti `OTP_TTL_SECONDS` (5 menit).
- `external_id` memakai id baris OTP (`otp_<uuid>`). Retry/fallback memakai
  suffix channel agar OTP.id tidak mengembalikan transaksi gagal yang sama.
- Fallback dicoba untuk `NUMBER_NOT_ON_WHATSAPP`, `CHANNEL_UNAVAILABLE`, dan
  `PROVIDER_UNAVAILABLE`.
- Error yang bisa ditindaklanjuti user dipetakan ke kode aplikasi:
  `INVALID_NUMBER` → `INVALID_PHONE`, rate limit → `RATE_LIMITED` dengan
  `retryAfter`, kegagalan lain → `OTP_DELIVERY_FAILED` (503).
- Error konfigurasi/transport (`UNAUTHORIZED`, `IP_NOT_ALLOWED`,
  `INVALID_CHANNEL`, `INVALID_RESPONSE`, timeout) tidak dikembalikan detailnya
  ke user; server mencatat log dan mengembalikan error generik.

Rate limit OTP.id yang perlu diperhitungkan: 5 permintaan per nomor per 10 menit
dan 10 per jam, serta batas global. Aplikasi menambahkan cooldown 60 detik,
rate limit per IP (5/15 menit untuk request OTP), dan pengecekan nomor
terdaftar agar tidak membuang biaya.

## Keamanan

- API key OTP.id hanya dibaca di server dan tidak pernah masuk cache key/log.
- Jangan mengaktifkan `ALLOW_DEV_OTP_PREVIEW` di produksi; nilai itu hanya
  berlaku saat `NODE_ENV=development`.
- Semua request non-GET melewati pemeriksaan `Origin` (CSRF) di `withRoute`.
- Redirect setelah login hanya menerima path internal lewat
  `safeRedirectPath`.
- Reset/ubah password mencabut semua sesi. Login password tetap memakai
  perbandingan dummy saat nomor tidak ditemukan agar timing setara, lalu
  mengembalikan `PHONE_NOT_REGISTERED` atau `PASSWORD_NOT_SET` agar UI bisa
  mengarahkan ke pendaftaran/OTP. Status nomor memang sudah diungkapkan oleh
  alur OTP.
- Log tidak boleh memuat kode OTP, API key, atau nomor lengkap. Adapter OTP.id
  hanya mencatat channel, status, kode error, dan purpose.
- Tambahkan IP server ke allowlist OTP.id bila fitur itu dipakai.

## Pengujian

Unit test yang tersedia:

- `tests/unit/auth-provider.test.ts` — registry, capabilities, slug invalid.
- `tests/unit/auth-local-provider.test.ts` — login password: nomor tak terdaftar,
  akun tanpa password, dan akun dengan password.
- `tests/unit/otp-id.test.ts` — fallback SMS + `external_id` berbeda, failure
  mapping, error konfigurasi.
- `tests/unit/auth-flow.test.ts` — draft sessionStorage, merge, TTL 10 menit,
  data rusak.
- `tests/unit/phone.test.ts` — normalisasi E.164 dan konversi tampilan.

Untuk uji end-to-end OTP.id diperlukan `OTPID_API_KEY` dengan saldo. Gunakan
nomor uji, pantau dashboard OTP.id, lalu hapus baris OTP setelah pengujian bila
perlu.
