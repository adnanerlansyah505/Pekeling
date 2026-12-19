# Database Pekeling

Ringkasan skema, normalisasi, migrasi, seed, dan pemetaan lapisan aplikasi.
Dokumen ini adalah rujukan utama untuk perubahan database. Sumber kebenaran
DDL ada di `db/migrations/*.sql`; tipe TypeScript ada di
`src/server/db/schema.ts`.

- Stack: PostgreSQL + PostGIS, Drizzle ORM, `postgres` (driver).
- Migrasi: file SQL forward-only di `db/migrations`, dijalankan
  `npm run db:migrate` (`scripts/migrate.ts`).
- Seed: `npm run db:seed` (`scripts/seed.ts`), idempoten.
- Uang: Rupiah dengan sen, `numeric(12,2)`.
- Identitas: nomor HP E.164 + OTP/password. Tidak ada email.
- Zona waktu: semua timestamp `timestamptz`; tampilan memakai `Asia/Jakarta`.

---

## 1. Peta domain

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "login"
  USERS ||--o| VENDOR_PROFILES : "punya profil"
  USERS ||--|| NOTIFICATION_PREFS : "preferensi"
  USERS ||--o{ OTP_CODES : "nomor HP"
  CATEGORIES ||--o{ CATEGORIES : "parent"
  CATEGORIES ||--o{ VENDOR_PROFILES : "kategori"
  VENDOR_PROFILES ||--o{ MENU_ITEMS : "menu"
  VENDOR_PROFILES ||--o{ VENDOR_SESSIONS : "sesi jualan"
  VENDOR_SESSIONS ||--o{ LOCATION_PINGS : "jejak"
  USERS ||--o{ FOLLOWS : "follow"
  VENDOR_PROFILES ||--o{ FOLLOWS : "di-follow"
  VENDOR_PROFILES ||--o{ NOTIFICATIONS : "sumber"
  VENDOR_PROFILES ||--o{ CONVERSATIONS : "chat"
  USERS ||--o{ CONVERSATIONS : "pembeli"
  CONVERSATIONS ||--o{ MESSAGES : "pesan"
  VENDOR_PROFILES ||--o{ SALES_ENTRIES : "penjualan"
  VENDOR_SESSIONS ||--o{ SALES_ENTRIES : "dalam sesi"
  USERS ||--o{ VENDOR_INTERACTIONS : "interaksi"
  VENDOR_PROFILES ||--o{ VENDOR_INTERACTIONS : "target"
  VENDOR_PROFILES ||--o{ REVIEWS : "ulasan"
  USERS ||--o{ REVIEWS : "penulis"
  REVIEWS ||--o{ REVIEW_TAGS : "tag"
  TAGS ||--o{ REVIEW_TAGS : "tag"
  REVIEWS ||--o| REVIEW_REPLIES : "balasan"
  VENDOR_PROFILES ||--|| VENDOR_RATING_AGGREGATES : "cache rating"
  USERS ||--o{ REPORTS : "pelapor"
  USERS ||--o{ ADMIN_AUDIT_LOG : "admin"
```

23 tabel + 1 view (`vendor_live`), 9 enum.

| Domain | Tabel |
| --- | --- |
| Auth | `users`, `sessions`, `otp_codes` |
| Katalog | `categories`, `vendor_profiles`, `menu_items` |
| Live tracking | `vendor_sessions`, `location_pings`, view `vendor_live` |
| Engagement | `follows`, `notification_prefs`, `notifications`, `push_subscriptions` |
| Chat | `conversations`, `messages` |
| Penjualan | `sales_entries` |
| Ulasan | `tags`, `vendor_interactions`, `reviews`, `review_tags`, `review_replies`, `vendor_rating_aggregates` |
| Moderasi | `reports`, `admin_audit_log` |

---

## 2. Enum

| Enum | Nilai | Dipakai |
| --- | --- | --- |
| `user_role` | `customer`, `vendor`, `admin` | `users.role` |
| `otp_purpose` | `register`, `login`, `reset` | `otp_codes.purpose` |
| `vendor_profile_status` | `pending`, `approved`, `suspended` | `vendor_profiles.status` |
| `session_end_reason` | `manual`, `auto_close`, `cap_12h`, `system` | `vendor_sessions.end_reason` |
| `interaction_type` | `view`, `chat`, `directions` | `vendor_interactions.type` |
| `review_status` | `published`, `held`, `hidden`, `removed` | `reviews.status` |
| `report_status` | `open`, `reviewing`, `resolved`, `dismissed` | `reports.status` |
| `message_type` | `text`, `template`, `location`, `system` | `messages.type` |
| `conversation_status` | `open`, `blocked`, `archived` | `conversations.status` |

---

## 3. Katalog tabel

### 3.1 Auth

#### `users`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()` |
| `phone` | `text` | E.164, unik, `CHECK ^\+[1-9][0-9]{7,14}$` |
| `phone_verified_at` | `timestamptz` | null = belum verifikasi |
| `password_hash` | `text` | null = akun OTP-only (bcrypt cost 12) |
| `name` | `text` | nama generik (bukan `display_name`) |
| `role` | `user_role` | default `customer` |
| `avatar_url` | `text` | opsional |
| `created_at`, `updated_at` | `timestamptz` | |
| `deleted_at` | `timestamptz` | soft delete |

Index: `users_phone_key (phone)` unik, `users_role_idx (role)`.

#### `sessions`

Sesi login (refresh token), bukan sesi jualan.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK → `users` | cascade |
| `refresh_token_hash` | `text` | SHA-256 + pepper, unik |
| `user_agent`, `ip` | `text` | audit ringan |
| `expires_at` | `timestamptz` | 30 hari |
| `revoked_at` | `timestamptz` | logout / ganti password |
| `last_used_at`, `created_at` | `timestamptz` | |

Index: `sessions_refresh_token_hash_key`, `sessions_user_id_idx`,
`sessions_expires_at_idx`.

#### `otp_codes`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `phone` | `text` | tidak FK; OTP bisa diminta sebelum akun ada |
| `purpose` | `otp_purpose` | `register` / `login` / `reset` |
| `code_hash` | `text` | hash + pepper; kode asli tidak disimpan |
| `attempts` | `smallint` | maksimal 5 |
| `expires_at` | `timestamptz` | 5 menit |
| `consumed_at` | `timestamptz` | sekali pakai |
| `created_at` | `timestamptz` | |

Index: `otp_codes_phone_purpose_idx (phone, purpose, created_at desc)`,
`otp_codes_expires_at_idx`.

Aturan: kode terbaru yang belum `consumed_at` dan belum kedaluwarsa yang
dipakai; permintaan baru meng-consume kode lama; cooldown 60 detik per
`phone + purpose`.

### 3.2 Katalog

#### `categories`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `parent_id` | `uuid` FK → `categories` | self-reference, 2 level |
| `slug` | `text` unik | mis. `makanan`, `siomay-batagor` |
| `name` | `text` | label tampilan |
| `icon` | `text` | nama ikon Lucide |
| `sort_order` | `integer` | urutan chip |
| `is_active` | `boolean` | |
| `created_at` | `timestamptz` | |

Struktur seed:

```
Makanan              → Siomay & batagor
Minuman              → Es teh & kopi
Makanan & Minuman    → Bakso & mie ayam
```

#### `vendor_profiles`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | dipakai sebagai `vendor_id` di domain lain |
| `user_id` | `uuid` FK → `users` | unik; satu akun satu lapak |
| `slug` | `text` unik | URL `/pedagang/[slug]` |
| `name` | `text` | nama generik |
| `category_id` | `uuid` FK → `categories` | leaf |
| `photo_url` | `text` | V2 |
| `bio`, `about` | `text` | ringkas & panjang |
| `operating_area`, `fixed_spot` | `text` | area + patokan |
| `status` | `vendor_profile_status` | hanya `approved` tampil di peta |
| `approved_at`, `approved_by` | | moderasi |
| `created_at`, `updated_at`, `deleted_at` | | |

Index: `vendor_profiles_user_id_key`, `vendor_profiles_slug_key`,
`vendor_profiles_status_category_idx`.

#### `menu_items`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `vendor_id` | `uuid` FK → `vendor_profiles` | cascade |
| `name`, `description` | `text` | |
| `price` | `numeric(12,2)` | Rupiah + sen |
| `is_available_today` | `boolean` | status yang dipilih vendor |
| `availability_date` | `date` | tanggal WIB saat status dipilih; jika bukan hari ini, menu dianggap tersedia lagi |
| `sort_order` | `integer` | |
| `created_at`, `updated_at` | `timestamptz` | |

Index: `menu_items_vendor_id_idx`.

### 3.3 Live tracking

#### `vendor_sessions`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `vendor_id` | `uuid` FK → `vendor_profiles` | |
| `position` | `geography(Point,4326)` | posisi terkini |
| `accuracy_m` | `real` | akurasi GPS |
| `area_radius_m` | `integer` | radius area jualan |
| `landmark` | `text` | patokan teks |
| `started_at`, `last_ping_at` | `timestamptz` | |
| `expected_close_at` | `timestamptz` | target tutup |
| `ended_at`, `end_reason` | | sesi selesai |
| `battery_level` | `smallint` | |
| `visibility` | `text` | `foreground`/`background` |
| `created_at` | `timestamptz` | |

Constraint/index:
- `vendor_sessions_one_active_key` — unik parsial `(vendor_id) WHERE ended_at IS NULL`
  (BR10: satu sesi terbuka per pedagang).
- `vendor_sessions_vendor_ended_idx`, `vendor_sessions_last_ping_idx`.
- GiST `vendor_sessions_position_gix (position)`.

#### `location_pings`

Jejak posisi (cold path), retensi 72 jam.

| Kolom | Tipe |
| --- | --- |
| `id` | `bigserial` PK |
| `session_id` | `uuid` FK → `vendor_sessions` (cascade) |
| `position` | `geography(Point,4326)` |
| `accuracy_m`, `battery_level` | |
| `recorded_at` | `timestamptz` |

Index: `(session_id, recorded_at desc)`, `recorded_at`, GiST `position`.

#### View `vendor_live`

Menggabungkan `vendor_sessions` dengan kolom turunan:

```sql
state = CASE
  WHEN ended_at IS NOT NULL                              THEN 'closed'
  WHEN expected_close_at IS NOT NULL AND now() >= ...    THEN 'closed'
  WHEN now() - started_at >= interval '12 hours'         THEN 'closed'
  WHEN now() - last_ping_at <= interval '2 minutes'      THEN 'live'
  WHEN now() - last_ping_at <= interval '15 minutes'     THEN 'last_known'
  ELSE 'inactive'
END
age_seconds = GREATEST(0, EXTRACT(EPOCH FROM now() - last_ping_at))::int
```

Status **tidak** disimpan sebagai kolom. Lihat §5.

### 3.4 Engagement

| Tabel | Kolom kunci | Catatan |
| --- | --- | --- |
| `follows` | PK `(customer_id, vendor_id)` | follow/favorit pedagang |
| `notification_prefs` | PK `user_id`; `radius_m`, `quiet_start`, `quiet_end`, `digest_mode`, `toggles jsonb` | satu baris per user |
| `notifications` | `user_id`, `type`, `vendor_id?`, `payload jsonb`, `sent_at`, `read_at` | inbox |
| `push_subscriptions` | `endpoint` unik; `p256dh`, `auth` | Web Push V1.5 |

Index inbox: `(user_id, created_at desc)`, index parsial `(user_id) WHERE read_at IS NULL`.

### 3.5 Chat

#### `conversations`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `customer_id` | `uuid` FK → `users` | |
| `vendor_id` | `uuid` FK → `vendor_profiles` | |
| `status` | `conversation_status` | default `open` |
| `last_message_at` | `timestamptz` | denormalisasi untuk urutan inbox |
| `created_at` | `timestamptz` | |

Unik `(customer_id, vendor_id)` — satu percakapan per pasangan.

#### `messages`

`id`, `conversation_id`, `sender_id`, `type`, `body`, `created_at`, `read_at`.
Index `(conversation_id, created_at)`.

Aturan: chat baru hanya saat vendor `live`/`last_known`; conversation lama tetap bisa dibaca saat vendor tutup, tetapi customer tidak bisa mengirim pesan saat vendor `inactive`/`closed`. Pesan disimpan 90 hari (retensi job menyusul).

### 3.6 Penjualan

#### `sales_entries`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `vendor_id` | `uuid` FK | |
| `session_id` | `uuid` FK → `vendor_sessions` | null jika di luar sesi |
| `amount` | `numeric(12,2)` | Rupiah + sen |
| `quantity` | `integer` | |
| `note` | `text` | |
| `recorded_at` | `timestamptz` | |
| `client_uuid` | `uuid` | idempotensi retry offline |
| `created_at` | `timestamptz` | |

Unik `(vendor_id, client_uuid)`; index `(vendor_id, recorded_at desc)`.

### 3.7 Ulasan

#### `tags`

Kamus tag tetap: `id smallserial`, `slug` unik, `label`, `sort_order`,
`is_active`. Seed: `taste`, `portion`, `value`, `friendliness`, `cleanliness`.

#### `vendor_interactions`

Bukti kedekatan (BR11).

`id bigserial`, `customer_id`, `vendor_id`, `session_id?`,
`type interaction_type`, `within_radius boolean`, `distance_bucket text`,
`occurred_at`.

Index: `(customer_id, vendor_id, occurred_at desc)`, `(vendor_id, occurred_at desc)`.

#### `reviews`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `vendor_id` | `uuid` FK | |
| `customer_id` | `uuid` FK | |
| `session_id` | `uuid` FK | null jika sesi dihapus |
| `rating` | `smallint` | `CHECK 1..5` |
| `body` | `text` | `CHECK char_length <= 500` |
| `status` | `review_status` | default `published` |
| `last_published_at` | `timestamptz` | cooldown 30 hari |
| `created_at`, `updated_at`, `edited_at`, `deleted_at` | | |

Unik `(vendor_id, customer_id)` — kirim ulang memperbarui baris yang sama;
index `(vendor_id, status, created_at desc)`, `(customer_id)`.

#### `review_tags`

Junction `(review_id, tag_id)` PK gabungan, cascade.

#### `review_replies`

`id`, `review_id` unik, `body`, `created_at`, `updated_at`. Satu balasan vendor
per ulasan.

#### `vendor_rating_aggregates`

Cache materialisasi untuk read path peta.

| Kolom | Tipe |
| --- | --- |
| `vendor_id` | `uuid` PK FK |
| `review_count` | `integer` |
| `rating_sum` | `integer` |
| `raw_mean` | `numeric(3,2)` |
| `bayesian_score` | `numeric(4,3)` |
| `tag_counts` | `jsonb` |
| `updated_at` | `timestamptz` |

Skor Bayesian: `(5 × 4.2 + rating_sum) / (5 + review_count)`. Rating disembunyikan
di UI bila `review_count < 3`.

### 3.8 Moderasi

#### `reports`

Satu tabel untuk semua target (tanpa `review_reports`).

`id`, `reporter_id`, `target_type text` (`review|message|vendor|user`),
`target_id uuid`, `reason`, `note`, `status report_status`, `resolved_by`,
`resolved_at`, `created_at`.

Unik `(reporter_id, target_type, target_id)` — satu laporan per pelapor per
konten; index `(status, created_at desc)`.

#### `admin_audit_log`

`id bigserial`, `admin_id`, `action`, `target_type`, `target_id`,
`metadata jsonb`, `created_at`. Index `(admin_id, created_at desc)`.

---

## 4. Normalisasi & keputusan desain

1. **Identitas telepon.** `users.phone` unik; tidak ada tabel/kolom email.
   `password_hash` nullable agar akun bisa OTP-only. OTP disimpan ter-hash di
   `otp_codes` dengan `attempts` dan `consumed_at` (bukan kolom di `users`).
2. **Kategori self-reference.** `categories.parent_id` memberi dua level tanpa
   tabel grup terpisah. `vendor_profiles.category_id` menunjuk leaf; nama grup
   diambil lewat join parent.
3. **Tag ulasan ternormalisasi.** `tags` + `review_tags` (many-to-many) supaya
   label bisa berubah tanpa migrasi tipe dan hitungan tag bisa di-query.
4. **Satu tabel laporan.** `reports` polimorfik (`target_type` + `target_id`)
   menggantikan `review_reports` dan tabel laporan per domain.
5. **Hot/cold split posisi.** `vendor_sessions.position` menyimpan posisi
   terkini untuk peta; `location_pings` menyimpan jejak yang cepat kedaluwarsa.
6. **Agregat sebagai cache.** `vendor_rating_aggregates` menghindari
   `AVG`/`COUNT` di read path peta. Nilainya dihitung ulang oleh service setelah
   ulasan berubah.
7. **Denormalisasi kecil yang disengaja.** `conversations.last_message_at`
   untuk urutan inbox; `reviews.last_published_at` untuk cooldown 30 hari.
8. **Uang.** `numeric(12,2)` di semua kolom nominal; tidak ada float.
9. **Soft delete.** `users`, `vendor_profiles`, `reviews` memakai `deleted_at`
   agar riwayat dan audit tidak hilang.
10. **Tanpa RLS pada pilot.** Otorisasi dilakukan di service/repository; RLS
    disiapkan sebagai pekerjaan lanjutan sebelum multi-tenant.

---

## 5. Status sesi turunan

`vendor_sessions` tidak punya kolom `status`. State dihitung dari timestamp:

| State | Syarat |
| --- | --- |
| `LIVE` | `last_ping_at` ≤ 2 menit lalu |
| `LAST KNOWN` | 2–15 menit sejak ping terakhir |
| `INACTIVE` | > 15 menit sejak ping terakhir |
| `CLOSED` | `ended_at` terisi, `expected_close_at` terlewati, atau `started_at` + 12 jam terlewati |

Dua implementasi yang harus tetap sinkron:

- SQL: view `vendor_live` (`db/migrations/0003_live.sql`).
- TypeScript: `deriveSessionState()` di
  `src/server/modules/selling-sessions/domain.ts` (dipakai unit test).

Query peta memakai `ST_DWithin(position, buyer_point, radius)` pada kolom
`geography`, sehingga hasil dalam meter dan memakai indeks GiST. Koordinat
pembeli tidak disimpan.

---

## 6. Urutan migrasi

| File | Isi |
| --- | --- |
| `0000_init.sql` | Bootstrap: ekstensi PostGIS, enum `user_role`, tabel email lama |
| `0001_auth_phone_otp.sql` | **Destruktif pra-pilot**: hapus tabel email, buat ulang `users` (phone), `sessions`, `otp_codes` |
| `0002_catalog.sql` | `categories`, `vendor_profiles`, `menu_items` |
| `0003_live.sql` | `vendor_sessions`, `location_pings`, index GiST, view `vendor_live` |
| `0004_engagement.sql` | `follows`, `notification_prefs`, `notifications`, `push_subscriptions` |
| `0005_chat.sql` | `conversations`, `messages` |
| `0006_sales.sql` | `sales_entries` |
| `0007_reviews.sql` | `tags` (+ seed), `vendor_interactions`, `reviews`, `review_tags`, `review_replies`, `vendor_rating_aggregates` |
| `0008_moderation.sql` | `reports`, `admin_audit_log` |
| `0009_menu_availability.sql` | kolom `menu_items.availability_date` |

`scripts/migrate.ts` menerapkan tiap file dalam transaksi dan mencatatnya di
`_migrations`, jadi kegagalan tidak meninggalkan state setengah jadi.

> **Peringatan:** `0001` menghapus akun email lama. Ini disengaja karena pilot
> belum pernah dirilis. Setelah `db:migrate`, jalankan `db:seed` untuk membuat
> akun demo baru.

---

## 7. Seed demo

`scripts/seed.ts` idempoten dan mempertahankan slug demo lama.

Akun (password `Password123`):

| Nomor HP | Peran |
| --- | --- |
| `+6281200000001` | customer (Rina Pembeli) |
| `+6281200000002` | vendor (Pak Asep) |
| `+6281200000003` | vendor (Bu Sari) |
| `+6281200000004` | vendor (Mang Ujang) |
| `+6281200000005` | admin |
| `+6281200000011`–`18` | customer penulis ulasan |

Pedagang:

| Slug | Kategori leaf | Menu | Ping |
| --- | --- | --- | --- |
| `siomay-pak-asep` | Siomay & batagor | 3 item | 30 dtk (LIVE) |
| `es-teh-bu-sari` | Es teh & kopi | 2 item | 240 dtk (LAST KNOWN) |
| `bakso-mang-ujang` | Bakso & mie ayam | 3 item | 45 dtk (LIVE) |

Seed juga mengisi `vendor_interactions` (dalam radius, 2 jam lalu) agar ulasan
demo lolos aturan kelayakan, serta agregat rating 4.8/23, 4.6/18, 4.7/31 sesuai
data demo lama.

---

## 8. Pemetaan layered architecture

| Lapisan | Lokasi | Tanggung jawab |
| --- | --- | --- |
| Presentation | `src/app/**`, `src/components/**` | Halaman, form, peta, render |
| Application / BFF | `src/app/api/**`, `src/server/http/**`, `src/server/modules/*/service.ts` | Validasi input, authz, use case, transaksi, bentuk response |
| Domain | `src/server/modules/*/domain.ts` | Aturan murni: state sesi, kelayakan ulasan, Bayesian, radius |
| Data access / persistence | `src/server/modules/*/repository.ts`, `src/server/modules/*/presenter.ts` | SQL via Drizzle, mapping row → response shape |
| Database | `src/server/db/schema.ts`, `src/server/db/client.ts`, `db/migrations/**`, `scripts/seed.ts` | Skema, koneksi, DDL, data awal |

Modul yang sudah terisi:

| Modul | Service | Catatan |
| --- | --- | --- |
| `auth` | ✅ | phone + OTP/password, refresh rotation |
| `geo` | ✅ | `nearbyVendors()` PostGIS |
| `selling-sessions` | ✅ | derive state, start/ping/end, nearby query |
| `vendors` | ✅ | detail by slug, menu, ulasan, agregat |
| `reviews` | ✅ | eligibility 24 jam, tag, recompute agregat |
| `notifications` | ✅ | follow, preferensi, inbox, push subscription |
| `chat` | ✅ | buka percakapan saat LIVE/LAST KNOWN, inbox/thread, SSE + fallback polling, read marker; moderasi/retensi menyusul |
| `sales` | ✅ | catat penjualan idempoten, ringkasan |
| `moderation` | ✅ | laporan polimorfik + audit admin |

Endpoint yang sudah memakai database:

- `GET /api/geo/nearby` → `geo/service.nearbyVendors()` (bentuk response tetap
  `{ vendors, polledAt }`).
- `/pedagang/[slug]` + `generateMetadata` → `vendors/service.getVendorBySlug()`.
- `/api/auth/*` → `auth/service` (register, login, OTP, reset, refresh, logout).

---

## 9. Retensi & privasi

Job retensi di bawah ini adalah kebijakan yang disarankan; pilot belum
menjadwalkannya secara otomatis.

| Data | Retensi | Mekanisme |
| --- | --- | --- |
| `location_pings` | 72 jam | job harian `DELETE ... WHERE recorded_at < now() - interval '72 hours'` |
| `messages` | 90 hari | job harian per `created_at` |
| `otp_codes` | 24 jam setelah kedaluwarsa | job pembersihan |
| `sessions` | 30 hari / dicabut | hapus baris `expires_at < now()` |
| `notifications` | 30 hari | job pembersihan |
| Ulasan | soft delete | `reviews.deleted_at` |
| Laporan & audit | permanen | arsip |

Privasi:

- Koordinat pembeli tidak pernah disimpan; hanya dipakai per request.
- Koordinat vendor dibulatkan 4 desimal (~11 m) sebelum dikirim ke browser.
- Kode OTP dan refresh token hanya disimpan sebagai hash + pepper.
- Tidak ada email; pemulihan akun lewat OTP ke nomor terdaftar.
- Statistik penjualan bersifat privat milik pedagang.

---

## 10. Perintah operasional

```bash
npm run db:check     # koneksi, versi PostGIS, daftar tabel
npm run db:migrate   # terapkan migrasi yang belum jalan
npm run db:seed      # reset data demo
npm run db:studio    # Drizzle Studio
```

Saat mengubah skema:

1. Ubah `db/migrations/NNNN_*.sql` (file baru, jangan edit yang sudah dirilis).
2. Sinkronkan `src/server/db/schema.ts`.
3. Jalankan `npm run db:migrate` lalu `npm run db:seed`.
4. `npm run typecheck && npm run lint && npm test`.
