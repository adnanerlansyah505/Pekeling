# Module: reviews

Rating dan ulasan dengan verifikasi kedekatan.

## Tanggung jawab

- Menyimpan rating (1–5) dan ulasan teks.
- Menghitung skor peringkat dengan Bayesian average.
- Menentukan kelayakan menulis ulasan.

## Aturan dari PRD (F9)

- Hanya pembeli yang pernah berada dalam radius tertentu dari vendor pada sesi
  jualan yang sama yang boleh menulis ulasan.
- Satu ulasan per pembeli per vendor per 30 hari.
- Tanpa foto di V1.
- Ulasan bisa dilaporkan; admin dapat menyembunyikan ulasan yang melanggar.
- Skor yang ditampilkan memakai Bayesian average agar vendor dengan satu ulasan
  bintang lima tidak mengalahkan vendor dengan ratusan ulasan bagus.

## Status

Sudah diimplementasikan:

- `domain.ts` — jendela 24 jam, cooldown 30 hari, Bayesian average, batas tag.
- `repository.ts` — upsert ulasan, junction tag, recompute agregat.
- `service.ts` — `submitReview()` memeriksa `vendor_interactions` dalam radius
  sebelum menulis.

Endpoint HTTP ulasan belum dibuka; service siap dipanggil route handler.
