# Pekeling

PWA untuk melacak posisi pedagang jajanan keliling (siomay, batagor, dan
sejenisnya) di sekitar pembeli. Gratis untuk pembeli maupun pedagang.

Repositori ini berisi **boilerplate**: fondasi Next.js + BFF dengan alur
autentikasi yang lengkap dan teruji. Fitur produk (peta, sesi jualan, ulasan)
belum dibangun — lihat [`PRD.md`](./PRD.md) untuk cakupan lengkapnya.

## Status

| Area                                                  | Status  |
| ----------------------------------------------------- | ------- |
| Registrasi, login, logout                             | ✅      |
| Beranda customer & pedagang (role-aware)              | ✅      |
| Verifikasi nomor HP + kirim ulang OTP                 | ✅      |
| Lupa password + reset password                        | ✅      |
| Ubah password (mencabut sesi lain)                    | ✅      |
| Rotasi refresh token + refresh otomatis               | ✅      |
| Rate limiting, CSRF origin check, validasi Zod        | ✅      |
| PWA (manifest, ikon, service worker, halaman offline) | ✅      |
| Peta & pelacakan posisi (PostGIS)                     | ✅      |
| Ulasan, chat, penjualan, moderasi (service + repo)    | ✅      |
| UI ulasan / chat / penjualan                          | ⛔ stub |

## Stack

- **Next.js 15** (App Router) + React 19, TypeScript strict
- **Tailwind CSS v4** + komponen bergaya shadcn/ui (ditulis tangan, tanpa CLI)
- **PostgreSQL + PostGIS** via Drizzle ORM dan driver `postgres.js`
- **jose** untuk access token JWT, **bcryptjs** untuk hashing password
- **react-hook-form + Zod** — skema yang sama dipakai form dan BFF
- **Vitest** untuk unit test

Tanpa Docker, tanpa ORM berat, tanpa layanan berbayar di jalur kritis.

## Mulai cepat

```bash
npm install
cp .env.example .env.local
npm run gen:secrets          # tempel hasilnya ke .env.local
# isi DATABASE_URL di .env.local

npm run db:migrate
npm run db:seed
npm run dev
```

Buka `http://localhost:3000` dan masuk dengan nomor HP `+6281200000001` /
`Password123`. Login default memakai password dan tidak mengirim OTP. Kode OTP
hanya dikirim setelah kamu memilih “Masuk dengan kode OTP” atau memulai lupa
password; kode 6 digit dicetak di terminal server (provider `console`).

Panduan lengkap (Neon, OTP, troubleshooting): [`docs/setup.md`](./docs/setup.md).
Ringkasan skema, migrasi, dan seed: [`docs/database.md`](./docs/database.md).

## Alur autentikasi

Semua endpoint mengembalikan envelope konsisten:

```jsonc
// sukses
{ "data": { /* ... */ } }

// gagal
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": { "fields": { "phone": "…" } } } }
```

| Method | Endpoint                       | Auth | Keterangan                                                     |
| ------ | ------------------------------ | ---- | -------------------------------------------------------------- |
| GET    | `/api/auth/config`             | —    | Provider, mode, dan capabilities publik untuk UI.              |
| POST   | `/api/auth/request-otp`        | —    | Kirim OTP 6 digit (register/login/reset), cooldown 60 dtk.     |
| POST   | `/api/auth/verify-otp`         | —    | Cek kode register/reset **tanpa** mengonsumsi baris OTP.       |
| POST   | `/api/auth/register`           | —    | 201. Nomor + kode OTP + nama; UI meminta password.             |
| POST   | `/api/auth/login`              | —    | Nomor + password (utama) atau kode OTP (cadangan). Set cookie. |
| POST   | `/api/auth/refresh`            | —    | Rotasi refresh token (dipakai api-client).                     |
| GET    | `/api/auth/refresh?next=/path` | —    | Rotasi + redirect; `mode=public` untuk halaman publik.         |
| POST   | `/api/auth/logout`             | opt  | Cabut sesi, hapus cookie.                                      |
| GET    | `/api/auth/me`                 | ✅   | Data user terbaru dari database.                               |
| POST   | `/api/auth/forgot-password`    | —    | Kirim OTP reset; respons generik (anti-enumerasi).             |
| POST   | `/api/auth/reset-password`     | —    | Nomor + kode OTP + password baru. Mencabut **semua** sesi.     |
| POST   | `/api/auth/change-password`    | ✅   | Mencabut sesi lain, menerbitkan sesi baru.                     |
| GET    | `/api/geo/nearby`              | —    | Daftar pedagang terdekat (PostGIS).                           |
| GET    | `/api/favorites`               | cust | Daftar favorit customer (pagination `?page=`).                 |
| POST   | `/api/favorites`               | cust | Simpan favorit: `{ vendorSlug }`.                             |
| DELETE | `/api/favorites/[vendorSlug]`   | cust | Hapus favorit.                                                 |
| GET    | `/api/vendor/menu`             | vend | Daftar menu vendor yang sedang login.                         |
| POST   | `/api/vendor/menu`             | vend | Tambah menu.                                                  |
| PATCH  | `/api/vendor/menu/[itemId]`    | vend | Edit menu / ubah ketersediaan.                                |
| DELETE | `/api/vendor/menu/[itemId]`    | vend | Hapus menu.                                                   |
| PUT    | `/api/vendor/menu/order`       | vend | Simpan urutan menu.                                           |
| GET    | `/api/vendor/sales`            | vend | Ringkasan dan riwayat penjualan harian (`?date=&page=`).      |
| POST   | `/api/vendor/sales`            | vend | Catat penjualan manual (idempoten `clientUuid`).              |
| GET    | `/api/vendor/sales/export`     | vend | Ekspor CSV catatan penjualan per tanggal.                     |
| GET    | `/api/vendor/selling-sessions/current` | vend | Ringkasan sesi jualan aktif + penjualan hari ini.     |
| POST   | `/api/vendor/selling-sessions` | vend | Mulai/resume sesi jualan (GPS + radius + landmark).           |
| PATCH  | `/api/vendor/selling-sessions/[id]` | vend | Pindah lokasi jualan aktif.                              |
| POST   | `/api/vendor/selling-sessions/[id]/ping` | vend | Ping lokasi sesi aktif.                             |
| POST   | `/api/vendor/selling-sessions/[id]/close` | vend | Tutup sesi jualan.                                 |
| GET    | `/api/chat/conversations`      | auth | Daftar percakapan + unread + pagination.                      |
| POST   | `/api/chat/conversations`      | cust | Mulai/buka chat ke vendor (`vendorSlug`).                     |
| GET    | `/api/chat/conversations/[id]` | auth | Snapshot thread percakapan.                                   |
| GET    | `/api/chat/conversations/[id]/events` | auth | SSE realtime thread (snapshot/message/read/status).     |
| POST   | `/api/chat/conversations/[id]/messages` | auth | Kirim pesan (customer dibatasi saat vendor tutup).   |
| POST   | `/api/chat/conversations/[id]/read` | auth | Tandai pesan masuk sebagai dibaca.                        |
| GET    | `/api/chat/unread`             | auth | Total pesan belum dibaca.                                     |
| GET    | `/api/health`                  | —    | Cek koneksi database.                                          |

Halaman: `/`, `/cari`, `/pedagang/[slug]`, `/masuk`, `/daftar`,
`/daftar/pilih-akun`, `/daftar/verifikasi`, `/verifikasi-hp`,
`/kirim-ulang-verifikasi`, `/lupa-kata-sandi`, `/lupa-kata-sandi/verifikasi`,
`/atur-ulang-kata-sandi`, `/beranda`, `/beranda/jualan`, `/beranda/usaha`, `/beranda/usaha/menu`,
`/beranda/catatan`, `/beranda/chat`, `/beranda/chat/[conversationId]`, `/favorit`, `/pengaturan`, `/luring`.

### Beranda dan routing per peran

- `/beranda` adalah halaman bersama untuk customer dan vendor, tetapi isinya
  berbeda: customer mendapat ringkasan pembeli + CTA ke `/cari`, vendor mendapat
  dashboard pedagang.
- `/beranda/usaha` adalah halaman ringkasan usaha vendor (profil + tab menu).
- `/beranda/usaha/menu` adalah halaman kelola menu vendor: tambah, edit, hapus,
  ubah ketersediaan hari ini, dan atur urutan. Status "habis hari ini" reset
  otomatis pada hari WIB berikutnya (`availability_date`).
- `/favorit` adalah halaman khusus customer untuk daftar pedagang favorit.
  Halaman ini memakai pagination page number (`?page=`) dengan deep-link dan
  jump-to-page.
- Admin diarahkan ke `/pengaturan` karena dashboard admin belum dibangun.
- Login, refresh, dan redirect `next` memakai `resolvePostLoginPath`: hanya path
  internal yang aman, tidak kembali ke `/masuk`/`/daftar`, customer tidak
  diarahkan ke area vendor-only, dan non-customer tidak diarahkan ke area
  customer-only.
- Halaman publik `/`, `/cari`, dan `/pedagang/[slug]` membaca sesi dan
  menampilkan nama, tombol beranda, serta tombol keluar saat user sudah login.
- Middleware menyegarkan sesi di halaman publik juga. Jika refresh gagal, user
  tetap melihat halaman publik sebagai anonim alih-alih dipaksa ke `/masuk`.

- Favorit customer memakai tabel `follows` yang sudah ada. Status card dihitung
  dari sesi jualan terbaru: `live` = online, `last_known`/`inactive` = offline
  dengan info terakhir terlihat, `closed` = tutup.

## Struktur proyek

```
src/
  app/
    (public)/          halaman publik (landing, pencarian, detail pedagang)
    (auth)/            login, register, verifikasi, reset password
    (app)/             area terautentikasi (dashboard, pengaturan)
    api/               BFF — satu route per endpoint
  components/          UI (shadcn-style) dan komponen domain
  lib/                 api-client, utils
  platform/            adapter browser: lokasi, wake lock, storage, push, peta
  server/
    auth/              JWT + helper sesi untuk server component
    db/                schema Drizzle + koneksi lazy
    otp/               pengiriman OTP (console, OTP.id)
    http/              withRoute, error mapping, cookie, rate limit
    modules/           domain: auth (provider registry), vendors, selling-sessions, geo, …
  shared/              konstanta, skema Zod, tipe — dipakai klien & server
  middleware.ts        proteksi rute kasar + refresh + redirect role-aware
db/migrations/         SQL yang dijalankan berurutan oleh scripts/migrate.ts
docs/                  setup dan architecture decision record
scripts/               migrate, seed, db-check, gen-secrets, gen-icons
tests/unit/            unit test Vitest
```

Aturan penting: **UI tidak boleh menyentuh database.** Komponen React memanggil
`@/lib/api-client`; hanya route handler di `src/app/api/**` dan modul di
`src/server/**` yang boleh mengimpor Drizzle. Aturan ini ditegakkan lewat ESLint
(`no-restricted-imports`).

## Keputusan keamanan

- Password di-hash dengan bcrypt cost 12. Login password menjalankan
  perbandingan dummy sebelum mengembalikan `PHONE_NOT_REGISTERED` (nomor baru)
  atau `PASSWORD_NOT_SET` (akun OTP-only). UI mengarahkan user ke pendaftaran
  atau jalur OTP; keberadaan nomor memang sudah diungkapkan oleh alur OTP.
- Access token (JWT, 15 menit) dan refresh token (opaque, 30 hari) berada di
  cookie `httpOnly`; refresh token dirotasi setiap kali dipakai dan hanya
  hash-nya yang disimpan.
- Semua request non-GET diperiksa header `Origin`-nya (CSRF). Di produksi,
  request tanpa `Origin` ditolak.
- Rate limit per IP: login 5/15 menit, register 5/15 menit, request OTP 5/15
  menit, lupa password dan reset 3–10/15 menit.
- Respons lupa password selalu generik agar tidak bisa dipakai menebak nomor
  terdaftar. Kode OTP disimpan sebagai hash + pepper dan dibatasi 5 percobaan.
- Redirect setelah login hanya menerima path internal (`/...`), mencegah open
  redirect. `resolvePostLoginPath` juga menolak kembali ke halaman auth dan
  mencegah customer masuk ke area vendor-only.
- Middleware memakai klaim `role` hanya untuk navigasi kasar. Pemilihan dashboard
  customer/vendor tetap memakai role terbaru dari database, dan otorisasi
  resource tetap dilakukan di BFF.
- Halaman publik yang memiliki cookie lama tetap bisa diakses tanpa login:
  kegagalan refresh di mode publik membersihkan cookie lalu menampilkan header
  anonim.
- Reset password dan ubah password mencabut seluruh sesi aktif.
- Login default adalah nomor HP → password; OTP hanya dikirim setelah user
  memilih jalur OTP atau reset password. Pendaftaran dari UI mewajibkan password
  agar login berikutnya tidak memakai OTP. API tetap menerima password opsional
  untuk kompatibilitas klien lama.
- Identitas dan pengiriman OTP dipisah: `AUTH_PROVIDER` menentukan siapa yang
  memverifikasi user, `OTP_PROVIDER` menentukan cara kode dikirim. Provider
  hanya menghasilkan identitas; pembuatan user, sesi, dan cookie selalu di
  `AuthService`. Kode OTP tidak pernah disimpan sebagai plaintext.

Detail dan trade-off: [`docs/adr/0001-auth-cookie-strategy.md`](./docs/adr/0001-auth-cookie-strategy.md).
Panduan provider: [`docs/auth-providers.md`](./docs/auth-providers.md).

## Scripts

| Perintah              | Fungsi                                                |
| --------------------- | ----------------------------------------------------- |
| `npm run dev`         | Server development                                    |
| `npm run build`       | Build produksi                                        |
| `npm run start`       | Jalankan hasil build                                  |
| `npm run typecheck`   | `tsc --noEmit`                                        |
| `npm run lint`        | ESLint (termasuk batas UI ↔ server)                   |
| `npm run test`        | Unit test Vitest                                      |
| `npm run db:migrate`  | Jalankan migrasi SQL yang belum diterapkan            |
| `npm run db:seed`     | Akun demo, katalog, sesi live, dan ulasan             |
| `npm run db:check`    | Cek koneksi, versi PostGIS, daftar tabel              |
| `npm run db:studio`   | Drizzle Studio                                        |
| `npm run gen:secrets` | Generate `JWT_ACCESS_SECRET` dan `JWT_REFRESH_PEPPER` |
| `npm run gen:icons`   | Regenerate ikon PWA (PNG dibuat tanpa dependensi)     |
| `npm run format`      | Prettier                                              |

## PWA

- `src/app/manifest.ts` menghasilkan `/manifest.webmanifest`.
- Ikon PNG di `public/icons/` dibuat oleh `scripts/gen-icons.ts` — ganti dengan
  artwork final saat brand siap.
- `public/sw.js` melakukan cache app shell dan aset statis, tidak pernah
  menyentuh `/api/*`. Halaman `/luring` menjadi fallback navigasi.
- Service worker hanya didaftarkan pada build produksi agar tidak mengganggu
  hot reload.

## Yang belum ada

Boilerplate ini sengaja berhenti di batas autentikasi. Folder
`src/server/modules/{vendors,selling-sessions,geo,notifications,chat,sales,reviews}`
berisi README yang menjelaskan tanggung jawab dan aturan dari PRD, tetapi belum
ada tabel maupun endpoint. `src/platform/*` menyediakan adapter browser
(lokasi foreground-only, wake lock, storage, peta) sebagai titik mulai.

Urutan pengerjaan berikutnya ada di `PRD.md` bagian milestones.
