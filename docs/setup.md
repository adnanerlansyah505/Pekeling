# Setup

Panduan dari nol sampai bisa login di `http://localhost:3000`.

## 1. Prasyarat

- Node.js 20.9 atau lebih baru (disarankan 22 LTS)
- npm 10+
- Database PostgreSQL 14+ dengan ekstensi PostGIS

Tidak perlu Docker. Pilih salah satu opsi database di bawah.

## 2. Pilih database

### Opsi A — Neon (disarankan, cocok untuk produksi)

1. Buat project di [neon.tech](https://neon.tech). Pilih region **Singapore
   (ap-southeast-1)** agar latensi ke Indonesia wajar.
2. Buka **Connection Details** dan salin **Pooled connection** — hostname-nya
   mengandung `-pooler`.
3. Bentuk connection string:

   ```
   postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/pekeling?sslmode=require
   ```

4. Neon sudah menyediakan PostGIS. Migrasi pertama akan mengaktifkannya.

> Gunakan connection string **pooled**, bukan direct. Aplikasi sudah
> dikonfigurasi dengan `prepare: false` karena PgBouncer milik Neon tidak
> mendukung prepared statement pada mode transaction.

### Opsi B — PostgreSQL lokal

Jika PostgreSQL + PostGIS sudah terpasang:

```bash
createdb pekeling_dev
```

Lalu gunakan:

```
postgresql://postgres:postgres@127.0.0.1:5432/pekeling_dev
```

PostGIS dibutuhkan oleh fitur peta, bukan oleh autentikasi. Kalau ekstensi belum
tersedia di mesin Anda, pasang paket `postgis` untuk PostgreSQL tersebut —
migrasi akan gagal tanpanya.

## 3. Environment

```bash
cp .env.example .env.local
npm run gen:secrets
```

Tempel dua nilai dari `gen:secrets` ke `.env.local`, lalu isi `DATABASE_URL`.

| Variabel                     | Wajib | Default                 | Keterangan                                                                |
| ---------------------------- | :---: | ----------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`               |  ✅   | —                       | Connection string Postgres (pooled untuk Neon).                           |
| `APP_URL`                    |  ✅   | `http://localhost:3000` | Basis URL aplikasi.                                                       |
| `JWT_ACCESS_SECRET`          |  ✅   | —                       | Minimal 32 karakter. Merotasi nilai ini = semua user logout.              |
| `JWT_REFRESH_PEPPER`         |  ✅   | —                       | Minimal 32 karakter. Dipakai untuk hash refresh dan kode OTP.             |
| `REQUIRE_PHONE_VERIFICATION` |   —   | `false`                 | `true` = user tidak bisa login sebelum nomor HP terverifikasi.            |
| `AUTH_PROVIDER`              |   —   | `local`                 | Siapa yang memverifikasi identitas. Saat ini hanya `local`.               |
| `OTP_PROVIDER`               |   —   | `console`               | Pengiriman OTP: `console` atau `otp-id`.                                  |
| `OTP_CHANNEL`                |   —   | `whatsapp`              | Channel utama OTP.id: `whatsapp` atau `sms`.                              |
| `OTP_FALLBACK_CHANNEL`       |   —   | `sms`                   | Channel cadangan bila channel utama gagal. Kosongkan untuk menonaktifkan. |
| `OTP_BRAND`                  |   —   | `Pekeling`              | Nama brand yang muncul di pesan OTP (maks. 40 karakter).                  |
| `OTPID_API_KEY`              |  ✅*  | —                       | Wajib saat `OTP_PROVIDER=otp-id`. Jangan pernah dipakai di browser.       |
| `OTPID_BASE_URL`             |   —   | `https://api.otp.id`    | Override hanya untuk pengujian/self-hosted.                               |
| `OTPID_TIMEOUT_MS`           |   —   | `10000`                 | Timeout request ke OTP.id (1.000–60.000 ms).                              |
| `ALLOW_DEV_OTP_PREVIEW`      |   —   | `false`                 | Hanya development. Mengembalikan kode OTP di respons API.                 |
| `NEXT_PUBLIC_MAP_STYLE_URL`  |   —   | OpenFreeMap Liberty     | Gaya peta untuk layar pencarian.                                          |

\* Wajib hanya ketika `OTP_PROVIDER=otp-id`. Boot akan gagal bila key kosong.

## 4. Migrasi dan seed

```bash
npm run db:migrate   # membuat tabel + ekstensi PostGIS
npm run db:seed      # akun demo + katalog + sesi live + ulasan
npm run db:check     # ringkasan koneksi dan tabel
```

Akun hasil seed (password sama untuk semuanya: `Password123`):

| Nomor HP         | Peran    | Status nomor HP |
| ---------------- | -------- | --------------- |
| `+6281200000001` | customer | terverifikasi   |
| `+6281200000002` | vendor   | terverifikasi   |
| `+6281200000003` | vendor   | terverifikasi   |
| `+6281200000004` | vendor   | terverifikasi   |
| `+6281200000005` | admin    | terverifikasi   |

Seed juga membuat tiga pedagang demo (`siomay-pak-asep`, `es-teh-bu-sari`,
`bakso-mang-ujang`), menu, sesi live, ulasan, dan favorit demo untuk akun
customer. Alur OTP mencetak kode 6 digit
di terminal server. Seed bersifat idempoten: menjalankannya ulang akan
mengembalikan password akun ke `Password123` dan mereset data demo.

## 5. Jalankan

```bash
npm run dev
```

Buka `http://localhost:3000`.

## 6. Menguji alur login dan OTP tanpa SMS

Login default memakai nomor HP lalu password. Jalur ini memanggil
`POST /api/auth/login` dan **tidak** mengirim OTP. Kode OTP baru dikirim setelah
user secara eksplisit memilih “Masuk dengan kode OTP” atau memulai lupa password.

Dengan `OTP_PROVIDER=console`, kode OTP tidak dikirim lewat SMS — kode 6 digit
dicetak ke terminal tempat `npm run dev` berjalan.

Saat `ALLOW_DEV_OTP_PREVIEW=true` dan mode development, respons
`/api/auth/request-otp` dan `/api/auth/forgot-password` juga menyertakan
`devCode`, sehingga alur bisa diuji tanpa membuka terminal. Jangan aktifkan opsi
ini di produksi.

Pada alur OTP, login memeriksa nomor terdaftar sebelum mengirim kode. Nomor yang
belum punya akun mendapat `PHONE_NOT_REGISTERED` dan UI mengarahkan ke
pendaftaran, sehingga tidak ada biaya pengiriman yang terbuang. Alur daftar
sebaliknya menolak nomor yang sudah terdaftar (`PHONE_ALREADY_REGISTERED`).

Setelah verifikasi OTP pendaftaran, user membuat password di langkah pilih tipe
akun. Dengan begitu login berikutnya tidak perlu OTP. Akun lama yang belum punya
password mendapat `PASSWORD_NOT_SET` dan diarahkan masuk lewat OTP, lalu dapat
membuat password di halaman Pengaturan.

Setelah login, periksa hasil berikut:

- `+6281200000001` (customer) masuk ke `/beranda` dan melihat **Beranda
  Pembeli**, bukan dashboard pedagang.
- `+6281200000002` (vendor) masuk ke `/beranda` dan melihat **Beranda
  Pedagang**.
- Vendor dapat membuka `/beranda/usaha` dan `/beranda/usaha/menu`, lalu
  menambah, mengedit, menghapus, menandai habis/tersedia, dan mengurutkan menu.
- Item yang ditandai habis tampil sebagai "Habis hari ini" di halaman publik
  `/pedagang/[slug]`, lalu otomatis kembali tersedia pada hari WIB berikutnya.
- Vendor dapat membuka `/beranda/catatan`, mencatat penjualan hari ini, melihat
  ringkasan/grafik/riwayat, mengganti tanggal, dan mengekspor CSV.
- Vendor dapat membuka `/beranda/jualan` untuk mulai jualan, mengirim ping lokasi
  saat halaman aktif, pindah lokasi, mencatat penjualan, dan menutup sesi. Batas
  sesi otomatis 18 jam; koordinat presisi tidak ditampilkan ke publik setelah sesi
  ditutup.
- Customer bisa memulai chat dari halaman pedagang saat vendor `live`/`last_known`;
  vendor bisa membuka `/beranda/chat` untuk membalas. Percakapan lama tetap bisa
  dibaca saat vendor tutup, tetapi customer tidak bisa mengirim pesan baru sampai
  vendor aktif lagi.
- Customer dapat membuka `/favorit`, melihat daftar pedagang favorit, dan
  berpindah halaman dengan `?page=2`.
- Vendor/admin yang membuka `/favorit` dikembalikan ke beranda role masing-masing.
- Customer yang membuka `/beranda/usaha` dikembalikan ke `/beranda`; area
  vendor-only tidak boleh tampil untuk customer.
- User yang sudah login lalu membuka `/masuk` atau `/daftar` dikembalikan ke
  beranda. Sub-halaman pendaftaran seperti `/daftar/pedagang/usaha` tetap bisa
  diakses karena dibutuhkan setelah registrasi.
- Setelah logout dari `/cari`, halaman tetap `/cari` dan header berubah menjadi
  “Masuk”. Halaman publik tidak boleh memaksa login hanya karena cookie refresh
  sudah kedaluwarsa.

## 7. Mengirim OTP sungguhan (OTP.id)

Pilot default memakai `OTP_PROVIDER=console` agar tidak ada biaya. Untuk
mengirim WhatsApp/SMS sungguhan:

1. Buat API key di dashboard OTP.id dan pastikan saldo mencukupi.
2. Isi `.env.local`:

   ```bash
   OTP_PROVIDER=otp-id
   OTP_CHANNEL=whatsapp
   OTP_FALLBACK_CHANNEL=sms
   OTP_BRAND=Pekeling
   OTPID_API_KEY=...
   ```

3. Restart server. `OTPID_API_KEY` divalidasi saat boot, jadi server menolak
   start bila key kosong.

Kode OTP tetap dibuat dan diverifikasi oleh aplikasi ini; OTP.id hanya
mengirimkannya. Baris `otp_codes` (hash + pepper) tetap menjadi sumber
kebenaran. Bila pengiriman gagal, baris OTP langsung diinvalidasi agar kode
tidak bisa dipakai, lalu API mengembalikan error yang bisa ditampilkan UI.

Batasan yang perlu diketahui:

- OTP.id membatasi 5 permintaan per nomor per 10 menit dan 10 per jam. Aplikasi
  juga punya cooldown 60 detik dan rate limit per IP; error 429 diteruskan
  sebagai `RATE_LIMITED` beserta `retryAfter`.
- Setiap transaksi yang berhasil dikirim dapat dikenai biaya. Karena itu login
  default tidak memakai OTP; kode hanya dikirim setelah user memilih jalur OTP
  atau reset password. Pada alur OTP, login memeriksa nomor terdaftar lebih dulu
  (`PHONE_NOT_REGISTERED`) dan pendaftaran menolak nomor yang sudah punya akun.
- Bila WhatsApp tidak tersedia untuk nomor tersebut, adapter mencoba channel
  cadangan dengan `external_id` berbeda supaya OTP.id tidak mengembalikan
  transaksi gagal yang sama.
- Allowlist IP server di dashboard OTP.id bila fitur itu diaktifkan.

Detail arsitektur, cara menambah identity provider, dan resep Firebase ada di
[`docs/auth-providers.md`](./auth-providers.md).

## 8. Troubleshooting

**`prepared statement "s0" already exists`**
Connection string mengarah ke pooler yang tidak mendukung prepared statement.
Pastikan `prepare: false` tetap ada di `src/server/db/client.ts` (sudah default).

**`self-signed certificate` / `SSL required`**
Tambahkan `?sslmode=require` pada `DATABASE_URL`.

**`type "user_role" does not exist`**
Migrasi belum dijalankan. Jalankan `npm run db:migrate`.

**`extension "postgis" is not available`**
Database tidak menyediakan PostGIS. Neon mendukungnya; untuk Postgres lokal,
pasang paket PostGIS.

**Login berhasil tapi langsung terlempar ke `/masuk`**
Cookie `Secure` hanya dikirim lewat HTTPS di produksi. Saat development di
`http://localhost` cookie tidak memakai `Secure`, jadi seharusnya aman. Periksa
apakah jam sistem Anda jauh dari waktu server — access token berumur 15 menit.

**Customer melihat dashboard pedagang**

Pastikan migrasi/seed sudah jalan dan role akun di database benar. `/beranda`
memilih tampilan dari role terbaru di database, bukan dari angka di cookie.
Jika role baru diubah, logout lalu login lagi juga akan menerbitkan token baru.
Halaman `/cari` dan `/pedagang/[slug]` harus menampilkan header akun, bukan
tombol “Masuk”, saat sesi masih valid.

**Rate limit terasa aneh saat development**
Limiter in-memory di-reset setiap server restart dan tidak dibagi antar
instance. Untuk produksi multi-instance, ganti implementasi di
`src/server/rate-limit/index.ts` (interface-nya sudah disiapkan).

**Perubahan kode tidak muncul di browser**
Service worker hanya didaftarkan pada build produksi. Kalau Anda pernah membuka
`next start`, hapus service worker lewat DevTools → Application → Service
Workers → Unregister.

## 9. Deploy

1. Set semua variabel environment di platform hosting (Vercel: Project →
   Settings → Environment Variables). Jangan lupa `APP_URL` diisi URL produksi.
2. Jalankan migrasi dari mesin lokal atau CI dengan `DATABASE_URL` produksi:
   `npm run db:migrate`.
3. Build: `npm run build`, start: `npm run start`.
4. Pastikan domain produksi memakai HTTPS — cookie `Secure` bergantung padanya.
