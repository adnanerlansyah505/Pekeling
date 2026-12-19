# Modul menus

Modul ini mengelola menu usaha milik vendor yang sedang login.

## Tanggung jawab

- CRUD menu (`menu_items`) untuk vendor yang terautentikasi.
- Ketersediaan harian (`is_available_today` + `availability_date`).
- Urutan menu (`sort_order`).

## Aturan

- `vendorId` selalu diambil dari sesi login, bukan dari request body.
- Semua query tulis difilter `id + vendorId`.
- Status "habis hari ini" disimpan dengan `availability_date` tanggal WIB.
  Jika tanggal berbeda dari hari ini, menu dianggap tersedia lagi.
- Hapus menu bersifat hard delete.

## API

- `GET /api/vendor/menu`
- `POST /api/vendor/menu`
- `PATCH /api/vendor/menu/[itemId]`
- `DELETE /api/vendor/menu/[itemId]`
- `PUT /api/vendor/menu/order`
