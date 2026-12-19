# ADR 0001 — Autentikasi berbasis cookie: access JWT + refresh token opaque

- **Status:** Diterima
- **Tanggal:** 22 November 2026
- **Konteks:** boilerplate Next.js 15 (App Router) dengan BFF di `src/app/api`

## Masalah

Pekeling adalah PWA yang harus tetap login dalam waktu lama (pedagang membuka
aplikasi sambil berjualan), tetapi tetap bisa mencabut akses dengan cepat
(mis. HP hilang atau password direset).

Kebutuhan yang saling bertentangan:

1. **Middleware** berjalan di Edge runtime dan harus bisa menentukan "sudah
   login atau belum" tanpa query database.
2. **Pencabutan sesi** harus instan — logout dan reset password wajib
   mematikan sesi di semua perangkat.
3. **Token tidak boleh bisa dibaca JavaScript**, karena XSS pada satu komponen
   tidak boleh berarti pencurian sesi permanen.
4. **Tidak ada Redis** di deployment awal, jadi state harus hidup di Postgres.

## Keputusan

Dua cookie `httpOnly`, keduanya `SameSite=Lax`, `Secure` di produksi:

| Cookie        | Isi                             | Umur    |
| ------------- | ------------------------------- | ------- |
| `pekeling_at` | JWT HS256 (sub, role, verified) | 15 mnt  |
| `pekeling_rt` | token acak 32 byte, opaque      | 30 hari |

- Refresh token **tidak** berupa JWT. Nilainya acak, dan yang disimpan di
  database hanya `sha256(token + pepper)`. Database yang bocor tidak memberi
  penyerang token yang bisa dipakai.
- Setiap refresh **merotasi** token: token lama langsung tidak berlaku. Ini
  mendeteksi pencurian token (reuse = sesi dicabut).
- Access token membawa klaim `verified` dan `role` agar middleware dan BFF bisa
  mengambil keputusan tanpa query.
- Middleware hanya melakukan pemeriksaan kasar:
  1. access token valid → lanjut, kecuali `/masuk`/`/daftar` (redirect ke
     `next` yang aman atau beranda role) dan area vendor-only (non-vendor
     dikembalikan ke beranda role);
  2. access token tidak ada/kedaluwarsa tapi refresh ada → redirect ke
     `GET /api/auth/refresh?next=…`, yang merotasi sesi lalu mengembalikan user
     ke halaman asal. Halaman publik memakai `mode=public`: jika refresh gagal,
     cookie dibersihkan dan user tetap di halaman publik sebagai anonim;
  3. tidak ada keduanya → halaman publik tetap terbuka; halaman terlindungi
     diarahkan ke `/masuk?next=…`.
- Role di klaim JWT dipakai untuk navigasi kasar. `/beranda` memilih dashboard
  customer atau vendor dari role terbaru di database, sehingga perubahan role
  tidak bergantung pada token yang bisa tertinggal hingga 15 menit.
- Otorisasi halus (kepemilikan resource, verifikasi nomor HP, akses vendor)
  selalu terjadi di route handler, tidak pernah di middleware.
- CSRF ditangani dengan memeriksa header `Origin` pada setiap request non-GET.
  Di produksi, request tanpa `Origin` ditolak.

## Konsekuensi

**Positif**

- Middleware tetap murah dan Edge-compatible.
- Logout, reset password, dan perubahan password mencabut sesi seketika, karena
  refresh token hidup di database.
- Token tidak pernah bisa dibaca JavaScript.
- Rotasi memberi sinyal deteksi penyalahgunaan token.

**Negatif / trade-off**

- Setiap 15 menit ada satu redirect tambahan lewat `/api/auth/refresh`. Ini
  terasa sebagai satu navigasi ekstra, bukan halaman error.
- Klaim `role` dan `verified` bisa tertinggal hingga 15 menit. Karena itu,
  endpoint yang mengubah status penting (verifikasi nomor HP, ubah password)
  menerbitkan token baru atau menghapus cookie agar klien login ulang.
- Dua cookie berarti dua jalur yang harus dijaga konsisten saat logout dan
  gagal refresh.
- `SameSite=Lax` cukup untuk aplikasi satu domain. Kalau nanti ada frontend di
  domain terpisah, perlu `SameSite=None; Secure` plus proteksi CSRF tambahan.

## Alternatif yang ditolak

| Alternatif                                   | Alasan ditolak                                                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Satu cookie sesi opaque, cek DB tiap request | Paling sederhana dan paling aman, tapi menambah satu query ke setiap request termasuk aset yang dilindungi middleware. |
| Access token di memori + refresh di cookie   | Tidak bisa dipakai middleware (server tidak melihat memori browser).                                                   |
| JWT untuk refresh juga                       | Tidak bisa dicabut tanpa tabel deny-list, yang mengembalikan masalah query DB.                                         |
| `localStorage`                               | Rentan XSS dan tidak bisa dikirim otomatis ke BFF.                                                                     |

## Kapan keputusan ini ditinjau ulang

- Jika muncul frontend di domain terpisah (butuh CORS + CSRF token eksplisit).
- Jika p95 latency menunjukkan query sesi per request masih dapat diterima
  (maka skema bisa disederhanakan menjadi satu cookie sesi).
- Jika pindah ke infrastruktur dengan Redis/Upstash, rate limiter dan deteksi
  reuse token bisa dipindahkan ke sana.
