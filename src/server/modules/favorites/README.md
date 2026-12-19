# Modul favorites

Modul ini menyimpan relasi "favorit" customer ke pedagang.

## Sumber data

- Menggunakan tabel `follows` yang sudah ada (`customer_id`, `vendor_id`).
- Tidak ada migrasi baru.

## API

- `GET /api/favorites?page=1` — daftar favorit customer (paginated).
- `POST /api/favorites` — tambah favorit (`{ vendorSlug }`).
- `DELETE /api/favorites/[vendorSlug]` — hapus favorit.

## Status

Status card dihitung dari sesi jualan terbaru (`vendor_sessions`) lewat
`deriveSessionState`:

- `live` → online
- `last_known` / `inactive` → offline (dengan waktu terakhir terlihat)
- `closed` → tutup
- tanpa sesi → belum berjualan

## Pagination

Daftar favorit memakai helper reusable `src/shared/pagination.ts` dan komponen
UI `src/components/ui/pagination.tsx` (page number, jump-to-page, deep-link).
