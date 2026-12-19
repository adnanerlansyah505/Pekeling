# Module: geo

Query spasial dan aturan radius.

## Tanggung jawab

- `nearbyVendors({ latitude, longitude, radiusMeters })` memakai PostGIS
  (`ST_DWithin` pada `geography`).
- Pembulatan koordinat sebelum dikirim ke pembeli (privasi: posisi pedagang
  tidak perlu presisi sentimeter).
- Perhitungan jarak untuk pengurutan hasil.

## Aturan dari PRD

- Radius default 2 km, dapat diubah pembeli (1–5 km).
- Rating diurutkan dengan Bayesian average, bukan rata-rata mentah (F9).
- Lokasi pembeli tidak pernah disimpan permanen; hanya dipakai per request.

## Catatan implementasi

Gunakan indeks GiST pada kolom `geography` dan selalu batasi hasil (mis. 50
vendor) agar query tetap murah saat data bertambah.

## Status

Sudah diimplementasikan di `service.ts`:

- `nearbyVendors()` memanggil query PostGIS di `selling-sessions/repository`,
  membatasi radius 500–5000 m dan hasil 50 vendor.
- Response `{ vendors, polledAt }` sama dengan feed demo, sehingga komponen peta
  tidak berubah.
- Koordinat vendor dibulatkan 4 desimal di `vendors/presenter` sebelum dikirim.
