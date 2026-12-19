# Module: selling-sessions

Sesi jualan pedagang — **bukan** sesi autentikasi. Sesi login ada di
`src/server/modules/auth`.

## Tanggung jawab

- Siklus hidup "mode berjualan": mulai, jeda, selesai.
- Posisi terkini selama sesi aktif (`vendor_locations` atau kolom PostGIS pada
  `selling_sessions`).
- Berhenti otomatis saat sesi kedaluwarsa agar peta tidak menampilkan pedagang
  yang sudah pulang.

## Aturan dari PRD

- Pelacakan hanya berjalan saat pedagang mengaktifkan mode berjualan dan aplikasi
  di foreground (PRD §6).
- Pembeli hanya menerima posisi terkini, tidak pernah riwayat perjalanan.
- Data posisi disimpan sebagai `geography(Point, 4326)`; PostGIS sudah diaktifkan
  oleh migrasi awal.

## Kenapa dipisah dari `auth`

Kata "session" berarti dua hal berbeda di produk ini. Memisahkan foldernya
mencegah kebingungan saat membaca kode dan mencegah import melingkar.

## Status

Sudah diimplementasikan:

- `domain.ts` — `deriveSessionState()` menghitung `LIVE`, `LAST KNOWN`,
  `INACTIVE`, dan `CLOSED` dari timestamp (tanpa kolom status).
- `repository.ts` — query peta `ST_DWithin` pada `geography`, mulai/ping/akhiri
  sesi, dan trail `location_pings` dalam satu transaksi untuk hotspot ping.
- `service.ts` — use case mode berjualan.
- `presenter.ts` — bentuk ringkas sesi untuk UI.

View SQL `vendor_live` menjadi padanan query dari aturan yang sama; keduanya
harus diubah bersamaan.
