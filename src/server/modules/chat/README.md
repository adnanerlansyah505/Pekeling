# Module: chat

Percakapan 1-lawan-1 antara pembeli dan pedagang.

## Tanggung jawab

- Membuka percakapan dari halaman pedagang.
- Inbox percakapan untuk pembeli dan pedagang.
- Pengiriman pesan teks/template cepat.
- Status baca (`readAt`) dan unread count.
- Update realtime lewat SSE dengan fallback polling di client.

## Aturan

- Pembeli hanya bisa **memulai chat baru** saat vendor `live` atau `last_known`.
- Percakapan yang sudah ada tetap bisa dibuka walaupun vendor sudah tutup.
- Saat vendor `inactive`/`closed`, pembeli hanya bisa membaca; pengiriman ditolak server-side.
- Vendor tetap bisa membalas selama conversation berstatus `open`.
- Satu pasangan customer-vendor punya satu conversation (`UNIQUE(customer_id, vendor_id)`).
- Nomor HP tidak pernah diekspos di DTO.

## Endpoint

- `GET /api/chat/conversations`
- `POST /api/chat/conversations`
- `GET /api/chat/conversations/[conversationId]`
- `GET /api/chat/conversations/[conversationId]/events` (SSE)
- `POST /api/chat/conversations/[conversationId]/messages`
- `POST /api/chat/conversations/[conversationId]/read`
- `GET /api/chat/unread`

## Catatan

- Core chat v1: belum ada block/report, profanity filter, retensi otomatis 90 hari, atau delivered receipt terpisah.
