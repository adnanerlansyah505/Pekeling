# Module: sales

Pencatatan transaksi sederhana milik pedagang.

## Tanggung jawab

- Mencatat penjualan harian (manual, tanpa payment gateway).
- Ringkasan pendapatan harian untuk halaman catatan dan dashboard vendor.
- Ekspor CSV catatan per tanggal.

## Aturan dari PRD

- Pekeling tidak memproses pembayaran. Uang berpindah langsung antara pembeli
  dan pedagang; aplikasi hanya mencatat.
- Tidak ada data pelanggan yang dikumpulkan pada transaksi manual.
- Angka penjualan bersifat privat milik pedagang.
- Tanggal operasional memakai hari WIB (`Asia/Jakarta`).

## API

- `GET /api/vendor/sales?date=YYYY-MM-DD&page=1` — ringkasan + riwayat harian.
- `POST /api/vendor/sales` — catat penjualan (idempoten lewat `clientUuid`).
- `GET /api/vendor/sales/export?date=YYYY-MM-DD` — ekspor CSV.

## UI

- `/beranda/catatan` — ringkasan hari, grafik jam ramai, riwayat, dan form cepat.
