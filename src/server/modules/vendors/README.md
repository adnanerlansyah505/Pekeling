# Module: vendors

Profil pedagang dan moderasi pendaftaran.

## Tanggung jawab

- Data lapak: nama, jenis jajanan, deskripsi, foto (V2), landmark teks bebas.
- Status moderasi: `pending`, `approved`, `rejected`, `suspended`.
- Relasi ke `users` (satu user dengan role `vendor` memiliki satu profil vendor).

## Aturan dari PRD

- Onboarding bersifat self-declare, lalu dimoderasi admin (D9). Vendor tidak bisa
  tampil di peta sebelum `approved`.
- Tidak ada geocoding API (D7). Lokasi awal ditentukan lewat pin peta dan
  diperjelas dengan landmark teks bebas.
- Satu vendor = satu lapak pada V1. Multi-outlet ditunda.

## Status

Sudah diimplementasikan:

- `repository.ts` — profil + kategori (leaf & grup), menu, ulasan terbit.
- `presenter.ts` — memetakan row ke bentuk `Vendor` yang dipakai peta/detail.
- `service.ts` — `getVendorBySlug()` untuk `/pedagang/[slug]`.
- Endpoint profil publik dan UI pendaftaran lapak masih pekerjaan lanjutan.

## Batasan arsitektur

Route handler di `src/app/api/**` memanggil `service.ts` di modul ini. Jangan
query database langsung dari komponen React — lihat `eslint.config.mjs`.
