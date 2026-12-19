/**
 * Development seed.
 *
 * Idempotent: each run resets the demo accounts, categories, vendors, menus,
 * sessions and reviews to the values below. The vendor `slug` values are the
 * same as the old hard-coded demo data, so `/pedagang/[slug]` URLs keep working.
 *
 * Accounts use phone numbers (E.164). All seeded accounts share the password
 * `Password123` unless noted otherwise.
 */
import bcrypt from 'bcryptjs';
import postgres from 'postgres';
import { loadEnv } from './load-env';

loadEnv();

const PASSWORD = 'Password123';

type Role = 'customer' | 'vendor' | 'admin';

interface Account {
  phone: string;
  name: string;
  role: Role;
}

const ACCOUNTS: Account[] = [
  { phone: '+6281200000001', name: 'Rina Pembeli', role: 'customer' },
  { phone: '+6281200000002', name: 'Pak Asep', role: 'vendor' },
  { phone: '+6281200000003', name: 'Bu Sari', role: 'vendor' },
  { phone: '+6281200000004', name: 'Mang Ujang', role: 'vendor' },
  { phone: '+6281200000005', name: 'Admin Pekeling', role: 'admin' },
  // Review authors.
  { phone: '+6281200000011', name: 'Rina S.', role: 'customer' },
  { phone: '+6281200000012', name: 'Dedi P.', role: 'customer' },
  { phone: '+6281200000013', name: 'Siti M.', role: 'customer' },
  { phone: '+6281200000014', name: 'Budi S.', role: 'customer' },
  { phone: '+6281200000015', name: 'Maya R.', role: 'customer' },
  { phone: '+6281200000016', name: 'Andi W.', role: 'customer' },
  { phone: '+6281200000017', name: 'Rina K.', role: 'customer' },
  { phone: '+6281200000018', name: 'Tommy L.', role: 'customer' },
];

interface CategorySeed {
  slug: string;
  name: string;
  icon: string;
  parent: string | null;
  sortOrder: number;
}

const CATEGORIES: CategorySeed[] = [
  { slug: 'makanan', name: 'Makanan', icon: 'utensils', parent: null, sortOrder: 1 },
  { slug: 'minuman', name: 'Minuman', icon: 'cup-soda', parent: null, sortOrder: 2 },
  {
    slug: 'makanan-minuman',
    name: 'Makanan & Minuman',
    icon: 'utensils-crossed',
    parent: null,
    sortOrder: 3,
  },
  {
    slug: 'siomay-batagor',
    name: 'Siomay & batagor',
    icon: 'utensils',
    parent: 'makanan',
    sortOrder: 10,
  },
  {
    slug: 'es-teh-kopi',
    name: 'Es teh & kopi',
    icon: 'cup-soda',
    parent: 'minuman',
    sortOrder: 11,
  },
  {
    slug: 'bakso-mie-ayam',
    name: 'Bakso & mie ayam',
    icon: 'utensils',
    parent: 'makanan-minuman',
    sortOrder: 12,
  },
];

interface VendorSeed {
  slug: string;
  phone: string;
  name: string;
  category: string;
  bio: string;
  about: string;
  fixedSpot: string;
  latitude: number;
  longitude: number;
  ageSeconds: number;
  closeInHours: number;
  rating: number;
  reviewCount: number;
  menu: Array<{ name: string; price: number; description: string }>;
}

const VENDORS: VendorSeed[] = [
  {
    slug: 'siomay-pak-asep',
    phone: '+6281200000002',
    name: 'Siomay Pak Asep',
    category: 'siomay-batagor',
    bio:
      'Siomay & batagor khas Bandung buatan Pak Asep yang sudah puluhan tahun di Cikarang Utara. ' +
      'Bumbu kacang homemade, porsi pas, harga terjangkau.',
    about:
      'Pak Asep mulai berjualan siomay sejak 2005. Resep warisan keluarga dari Bandung yang ' +
      'dijaga keasliannya. Setiap pagi Pak Asep sendiri yang membuat adonan siomay dan batagor ' +
      'agar tetap segar. Bumbu kacang dimasak tradisional dengan wajan tembaga biar rasa lebih gurih.',
    fixedSpot: 'Di depan gerbang perumahan',
    latitude: -6.2568,
    longitude: 107.1542,
    ageSeconds: 30,
    closeInHours: 4,
    rating: 4.8,
    reviewCount: 23,
    menu: [
      {
        name: 'Siomay campur',
        price: 10000,
        description: 'Siomay, batagor, tahu, kentang, telur, kol, siram kacang',
      },
      {
        name: 'Batagor',
        price: 8000,
        description: 'Baso tahu goreng, siram kacang, kecap, sambal',
      },
      { name: 'Es jeruk', price: 4000, description: 'Jeruk peras segar, es batu' },
    ],
  },
  {
    slug: 'es-teh-bu-sari',
    phone: '+6281200000003',
    name: 'Es Teh Bu Sari',
    category: 'es-teh-kopi',
    bio:
      'Es teh & kopi khas Bu Sari yang sudah jadi langganan warga sekitar lapangan. ' +
      'Teh manisnya pas, kopi tubuknya kental.',
    about:
      'Bu Sari sudah berjualan di sudut lapangan ini sejak 2010. Tehnya dibrew manual pake teh ' +
      'celup berkualitas, gula pasir yang diukur biar pas. Kopi tubuknya dari biji lokal yang ' +
      'disangrai sendiri.',
    fixedSpot: 'Di sudut lapangan',
    latitude: -6.2551,
    longitude: 107.1498,
    ageSeconds: 240,
    closeInHours: 3,
    rating: 4.6,
    reviewCount: 18,
    menu: [
      { name: 'Es teh manis', price: 5000, description: 'Teh manis dingin, es batu' },
      { name: 'Kopi susu', price: 8000, description: 'Kopi tubuk, susu kental manis, es batu' },
    ],
  },
  {
    slug: 'bakso-mang-ujang',
    phone: '+6281200000004',
    name: 'Bakso Mang Ujang',
    category: 'bakso-mie-ayam',
    bio:
      'Bakso & mie ayam khas Mang Ujang. Bakso kenyal buatan sendiri, kuah kaldu sapi asli, ' +
      'porsi melimpah.',
    about:
      'Mang Ujang anak kedua dari pedagang bakso legendaris di Cikarang. Respek warisan ayahnya, ' +
      'bakso dibuat manual setiap pagi tanpa pengembang. Kuah kaldu sapi dimasak 6 jam biar bening ' +
      'dan gurih alami.',
    fixedSpot: 'Depan mini market',
    latitude: -6.2594,
    longitude: 107.1512,
    ageSeconds: 45,
    closeInHours: 5,
    rating: 4.7,
    reviewCount: 31,
    menu: [
      {
        name: 'Bakso campur',
        price: 12000,
        description: 'Bakso, mie, tahu, pangsit, sawi, kuah kaldu sapi',
      },
      {
        name: 'Mie ayam',
        price: 11000,
        description: 'Mie, ayam cincang, bakso, pangsit, sawi, kuah',
      },
      { name: 'Es teh', price: 4000, description: 'Teh manis dingin, es batu' },
    ],
  },
];

interface ReviewSeed {
  vendor: string;
  phone: string;
  rating: number;
  body: string;
  daysAgo: number;
  tags: string[];
}

const REVIEWS: ReviewSeed[] = [
  {
    vendor: 'siomay-pak-asep',
    phone: '+6281200000011',
    rating: 5,
    body:
      'Siomay nya enak banget, kacangnya pas nggak terlalu manis. Batagor nya kriuk. ' +
      'Porsi cukup buat camilan sore.',
    daysAgo: 2,
    tags: ['taste', 'portion'],
  },
  {
    vendor: 'siomay-pak-asep',
    phone: '+6281200000012',
    rating: 4,
    body: 'Sudah langganan 2 tahun. Konsisten enak. Kadang antre lumayan lama kalau sore hari.',
    daysAgo: 7,
    tags: ['value', 'friendliness'],
  },
  {
    vendor: 'siomay-pak-asep',
    phone: '+6281200000013',
    rating: 5,
    body: 'Pak Asep ramah, pelayanannya cepet. Es jeruknya segar banget.',
    daysAgo: 21,
    tags: ['taste', 'friendliness', 'cleanliness'],
  },
  {
    vendor: 'es-teh-bu-sari',
    phone: '+6281200000014',
    rating: 5,
    body:
      'Es teh manisnya pas, nggak terlalu manis. Cocok buat ngilangin dahaga setelah olahraga ' +
      'di lapangan.',
    daysAgo: 1,
    tags: ['taste', 'value'],
  },
  {
    vendor: 'es-teh-bu-sari',
    phone: '+6281200000015',
    rating: 4,
    body: 'Kopi susunya enak, nggak terlalu pahit. Tempatnya nyaman buat nongkrong sebentar.',
    daysAgo: 5,
    tags: ['taste', 'cleanliness'],
  },
  {
    vendor: 'bakso-mang-ujang',
    phone: '+6281200000016',
    rating: 5,
    body:
      'Bakso nya kenyal banget, kuahnya gurih nggak pakai MSG berlebihan. Mie ayam juga enak.',
    daysAgo: 3,
    tags: ['taste', 'portion'],
  },
  {
    vendor: 'bakso-mang-ujang',
    phone: '+6281200000017',
    rating: 4,
    body: 'Sudah langganan sejak SMA. Porsi masih gede kayak dulu. Mang Ujang ramah.',
    daysAgo: 14,
    tags: ['portion', 'value'],
  },
  {
    vendor: 'bakso-mang-ujang',
    phone: '+6281200000018',
    rating: 5,
    body: 'Bakso campur favoritku. Pangsit gorengnya renyah. Kuah kaldu sapi beneran.',
    daysAgo: 30,
    tags: ['taste', 'portion', 'value'],
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error(
      '\n  DATABASE_URL is not set.\n' +
        '  Copy .env.example to .env.local and paste your Neon connection string.\n',
    );
    process.exit(1);
  }

  const sql = postgres(databaseUrl, { max: 1, prepare: false, connect_timeout: 15 });

  try {
    const passwordHash = await bcrypt.hash(PASSWORD, 12);

    console.log('');

    /* Users ---------------------------------------------------------------- */
    const userIds = new Map<string, string>();

    for (const account of ACCOUNTS) {
      const [row] = await sql<{ id: string }[]>`
        INSERT INTO users (phone, password_hash, name, role, phone_verified_at)
        VALUES (
          ${account.phone},
          ${passwordHash},
          ${account.name},
          ${account.role}::user_role,
          now()
        )
        ON CONFLICT (phone) DO UPDATE SET
          password_hash     = EXCLUDED.password_hash,
          name              = EXCLUDED.name,
          role              = EXCLUDED.role,
          phone_verified_at = now(),
          deleted_at        = NULL,
          updated_at        = now()
        RETURNING id
      `;
      userIds.set(account.phone, row!.id);
      console.log(`  user     ${account.phone}  ${account.role.padEnd(8)} ${account.name}`);
    }

    const customerId = userIds.get('+6281200000001')!;

    /* Categories ----------------------------------------------------------- */
    const categoryIds = new Map<string, string>();

    for (const category of CATEGORIES) {
      const parentId = category.parent ? categoryIds.get(category.parent) ?? null : null;
      const [row] = await sql<{ id: string }[]>`
        INSERT INTO categories (parent_id, slug, name, icon, sort_order)
        VALUES (${parentId}, ${category.slug}, ${category.name}, ${category.icon}, ${category.sortOrder})
        ON CONFLICT (slug) DO UPDATE SET
          parent_id  = EXCLUDED.parent_id,
          name       = EXCLUDED.name,
          icon       = EXCLUDED.icon,
          sort_order = EXCLUDED.sort_order,
          is_active  = true
        RETURNING id
      `;
      categoryIds.set(category.slug, row!.id);
    }

    console.log(`  category ${CATEGORIES.length} seeded`);

    /* Vendors, menus, sessions --------------------------------------------- */
    const vendorIds = new Map<string, string>();
    const sessionIds = new Map<string, string>();
    const todayWib = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    for (const vendor of VENDORS) {
      const userId = userIds.get(vendor.phone);
      const categoryId = categoryIds.get(vendor.category);
      if (!userId || !categoryId) throw new Error(`Missing seed reference for ${vendor.slug}`);

      const [vendorRow] = await sql<{ id: string }[]>`
        INSERT INTO vendor_profiles (
          user_id, slug, name, category_id, bio, about, operating_area, fixed_spot,
          status, approved_at
        )
        VALUES (
          ${userId}, ${vendor.slug}, ${vendor.name}, ${categoryId}, ${vendor.bio},
          ${vendor.about}, 'Cikarang Utara', ${vendor.fixedSpot}, 'approved', now()
        )
        ON CONFLICT (slug) DO UPDATE SET
          user_id        = EXCLUDED.user_id,
          name           = EXCLUDED.name,
          category_id    = EXCLUDED.category_id,
          bio            = EXCLUDED.bio,
          about          = EXCLUDED.about,
          operating_area = EXCLUDED.operating_area,
          fixed_spot     = EXCLUDED.fixed_spot,
          status         = EXCLUDED.status,
          approved_at    = EXCLUDED.approved_at,
          deleted_at     = NULL,
          updated_at     = now()
        RETURNING id
      `;

      const vendorId = vendorRow!.id;
      vendorIds.set(vendor.slug, vendorId);

      // Menu is replaced wholesale so removed items do not linger.
      await sql`DELETE FROM menu_items WHERE vendor_id = ${vendorId}`;
      for (const [index, item] of vendor.menu.entries()) {
        // One demo item is marked unavailable today to exercise the "Habis" UI.
        const isUnavailableDemo = vendor.slug === 'siomay-pak-asep' && index === 2;
        await sql`
          INSERT INTO menu_items (
            vendor_id, name, description, price, is_available_today, availability_date, sort_order
          )
          VALUES (
            ${vendorId},
            ${item.name},
            ${item.description},
            ${item.price.toFixed(2)},
            ${!isUnavailableDemo},
            ${todayWib},
            ${index}
          )
        `;
      }

      // One open session per vendor. Removing the old session also clears its
      // pings; review.session_id is set to NULL by the foreign key.
      await sql`DELETE FROM vendor_sessions WHERE vendor_id = ${vendorId}`;

      const [sessionRow] = await sql<{ id: string }[]>`
        INSERT INTO vendor_sessions (
          vendor_id, position, accuracy_m, area_radius_m, landmark,
          started_at, expected_close_at, last_ping_at, battery_level, visibility
        )
        VALUES (
          ${vendorId},
          ST_SetSRID(ST_MakePoint(${vendor.longitude}, ${vendor.latitude}), 4326)::geography,
          12,
          150,
          ${vendor.fixedSpot},
          now() - interval '1 hour',
          now() + make_interval(hours => ${vendor.closeInHours}),
          now() - make_interval(secs => ${vendor.ageSeconds}),
          82,
          'foreground'
        )
        RETURNING id
      `;

      sessionIds.set(vendor.slug, sessionRow!.id);

      await sql`
        INSERT INTO location_pings (session_id, position, accuracy_m, battery_level, recorded_at)
        SELECT id, position, accuracy_m, battery_level, last_ping_at
        FROM vendor_sessions
        WHERE id = ${sessionRow!.id}
      `;

      console.log(
        `  vendor   ${vendor.slug.padEnd(20)} ${vendor.menu.length} menu · ping ${vendor.ageSeconds}s`,
      );
    }

    /* Sales entries (demo) -------------------------------------------------- */
    const demoSalesVendorId = vendorIds.get('siomay-pak-asep');
    const demoSalesSessionId = sessionIds.get('siomay-pak-asep');
    if (demoSalesVendorId) {
      await sql`DELETE FROM sales_entries WHERE vendor_id = ${demoSalesVendorId}`;

      const yesterdayWib = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(Date.now() - 24 * 60 * 60 * 1000));

      const demoSales = [
        { amount: 10000, quantity: 1, note: 'Siomay campur', at: `${todayWib}T09:10:00+07:00`, session: true },
        { amount: 8000, quantity: 1, note: 'Batagor', at: `${todayWib}T10:05:00+07:00`, session: true },
        { amount: 20000, quantity: 2, note: 'Siomay campur 2 porsi', at: `${todayWib}T11:30:00+07:00`, session: true },
        { amount: 4000, quantity: 1, note: 'Es jeruk', at: `${todayWib}T12:15:00+07:00`, session: true },
        { amount: 18000, quantity: 2, note: 'Batagor + siomay', at: `${todayWib}T13:40:00+07:00`, session: true },
        { amount: 24000, quantity: 3, note: 'Pesanan rame', at: `${todayWib}T15:05:00+07:00`, session: true },
        { amount: 12000, quantity: 1, note: 'Siomay campur', at: `${yesterdayWib}T10:20:00+07:00`, session: false },
        { amount: 16000, quantity: 2, note: 'Batagor 2', at: `${yesterdayWib}T14:45:00+07:00`, session: false },
      ];

      for (const sale of demoSales) {
        await sql`
          INSERT INTO sales_entries (
            vendor_id, session_id, amount, quantity, note, recorded_at, client_uuid
          )
          VALUES (
            ${demoSalesVendorId},
            ${sale.session ? demoSalesSessionId ?? null : null},
            ${sale.amount.toFixed(2)},
            ${sale.quantity},
            ${sale.note},
            ${sale.at}::timestamptz,
            gen_random_uuid()
          )
        `;
      }

      console.log(`  sales    ${demoSales.length} seeded (siomay-pak-asep)`);
    }

    /* Reviews, tags, interactions ----------------------------------------- */
    const tagRows = await sql<{ id: number; slug: string }[]>`SELECT id, slug FROM tags`;
    const tagIds = new Map(tagRows.map((row) => [row.slug, row.id]));

    for (const review of REVIEWS) {
      const vendorId = vendorIds.get(review.vendor);
      const reviewerId = userIds.get(review.phone);
      if (!vendorId || !reviewerId) throw new Error(`Missing review reference ${review.vendor}`);

      const [reviewRow] = await sql<{ id: string }[]>`
        INSERT INTO reviews (
          vendor_id, customer_id, rating, body, status, last_published_at, created_at, updated_at
        )
        VALUES (
          ${vendorId}, ${reviewerId}, ${review.rating}, ${review.body}, 'published',
          now() - make_interval(days => ${review.daysAgo}),
          now() - make_interval(days => ${review.daysAgo}),
          now() - make_interval(days => ${review.daysAgo})
        )
        ON CONFLICT (vendor_id, customer_id) DO UPDATE SET
          rating            = EXCLUDED.rating,
          body              = EXCLUDED.body,
          status            = EXCLUDED.status,
          last_published_at = EXCLUDED.last_published_at,
          created_at        = EXCLUDED.created_at,
          updated_at        = EXCLUDED.updated_at,
          deleted_at        = NULL
        RETURNING id
      `;

      const reviewId = reviewRow!.id;

      await sql`DELETE FROM review_tags WHERE review_id = ${reviewId}`;
      for (const tagSlug of review.tags) {
        const tagId = tagIds.get(tagSlug);
        if (tagId === undefined) continue;
        await sql`
          INSERT INTO review_tags (review_id, tag_id) VALUES (${reviewId}, ${tagId})
          ON CONFLICT DO NOTHING
        `;
      }

      // Make the review eligible (within_radius) for the demo.
      await sql`
        DELETE FROM vendor_interactions
        WHERE customer_id = ${reviewerId} AND vendor_id = ${vendorId}
      `;
      await sql`
        INSERT INTO vendor_interactions (
          customer_id, vendor_id, type, within_radius, distance_bucket, occurred_at
        )
        VALUES (${reviewerId}, ${vendorId}, 'view', true, '<250m', now() - interval '2 hours')
      `;
    }

    console.log(`  review   ${REVIEWS.length} seeded`);

    /* Aggregates ----------------------------------------------------------- */
    for (const vendor of VENDORS) {
      const vendorId = vendorIds.get(vendor.slug)!;

      const [tagCounts] = await sql<{ counts: Record<string, number> }[]>`
        SELECT coalesce(jsonb_object_agg(t.slug, c.count), '{}'::jsonb) AS counts
        FROM (
          SELECT rt.tag_id, count(*)::int AS count
          FROM review_tags rt
          JOIN reviews r ON r.id = rt.review_id
          WHERE r.vendor_id = ${vendorId} AND r.status = 'published'
          GROUP BY rt.tag_id
        ) c
        JOIN tags t ON t.id = c.tag_id
      `;

      // Bayesian score with a neutral prior of 4.2 across 5 reviews.
      const priorMean = 4.2;
      const priorWeight = 5;
      const bayesian =
        (priorWeight * priorMean + vendor.rating * vendor.reviewCount) /
        (priorWeight + vendor.reviewCount);

      await sql`
        INSERT INTO vendor_rating_aggregates (
          vendor_id, review_count, rating_sum, raw_mean, bayesian_score, tag_counts, updated_at
        )
        VALUES (
          ${vendorId},
          ${vendor.reviewCount},
          ${Math.round(vendor.rating * vendor.reviewCount)},
          ${vendor.rating.toFixed(2)},
          ${bayesian.toFixed(3)},
          ${sql.json(tagCounts?.counts ?? {})},
          now()
        )
        ON CONFLICT (vendor_id) DO UPDATE SET
          review_count   = EXCLUDED.review_count,
          rating_sum     = EXCLUDED.rating_sum,
          raw_mean       = EXCLUDED.raw_mean,
          bayesian_score = EXCLUDED.bayesian_score,
          tag_counts     = EXCLUDED.tag_counts,
          updated_at     = now()
      `;
    }

    /* Demo favorites ------------------------------------------------------- */
    const favoriteSlugs = ['siomay-pak-asep', 'es-teh-bu-sari', 'bakso-mang-ujang'];
    const favoriteCustomerPhones = ['+6281200000001', '+6281200000013'];

    for (const phone of favoriteCustomerPhones) {
      const favCustomerId = userIds.get(phone);
      if (!favCustomerId) continue;
      await sql`DELETE FROM follows WHERE customer_id = ${favCustomerId}`;
      for (const slug of favoriteSlugs) {
        const vendorId = vendorIds.get(slug);
        if (!vendorId) continue;
        await sql`
          INSERT INTO follows (customer_id, vendor_id)
          VALUES (${favCustomerId}, ${vendorId})
          ON CONFLICT DO NOTHING
        `;
      }
    }

    console.log(`  favorite ${favoriteCustomerPhones.length} customer · ${favoriteSlugs.length} vendor`);

    /* Demo chat ------------------------------------------------------------ */
    const chatVendorId = vendorIds.get('siomay-pak-asep');
    const chatVendorUserId = userIds.get('+6281200000002');
    if (chatVendorId && chatVendorUserId) {
      const [chatConversation] = await sql<{ id: string }[]>`
        INSERT INTO conversations (customer_id, vendor_id, status, last_message_at, created_at)
        VALUES (${customerId}, ${chatVendorId}, 'open', now() - interval '5 minutes', now() - interval '2 hours')
        ON CONFLICT (customer_id, vendor_id)
        DO UPDATE SET status = 'open', last_message_at = EXCLUDED.last_message_at
        RETURNING id
      `;
      const conversationId = chatConversation!.id;
      await sql`DELETE FROM messages WHERE conversation_id = ${conversationId}`;
      await sql`
        INSERT INTO messages (conversation_id, sender_id, type, body, created_at, read_at)
        VALUES
          (${conversationId}, ${customerId}, 'text', 'Pak, masih ada siomay?', now() - interval '25 minutes', now() - interval '24 minutes'),
          (${conversationId}, ${chatVendorUserId}, 'text', 'Masih ada, Bu. Silakan mampir ya.', now() - interval '20 minutes', now() - interval '19 minutes'),
          (${conversationId}, ${customerId}, 'text', 'Saya tunggu di mana?', now() - interval '10 minutes', now() - interval '9 minutes'),
          (${conversationId}, ${chatVendorUserId}, 'text', 'Saya di depan gerbang perumahan, dekat pos satpam.', now() - interval '5 minutes', null)
      `;
      await sql`
        UPDATE conversations
        SET last_message_at = (SELECT max(created_at) FROM messages WHERE conversation_id = ${conversationId})
        WHERE id = ${conversationId}
      `;
      console.log('  chat     1 conversation seeded (customer <-> siomay-pak-asep)');
    }

    /* Notification preferences for the demo customer ----------------------- */
    await sql`
      INSERT INTO notification_prefs (user_id, radius_m, toggles)
      VALUES (${customerId}, 500, ${sql.json({ vendor_live: true, chat: true })})
      ON CONFLICT (user_id) DO NOTHING
    `;

    console.log('\n  Demo accounts (password: ' + PASSWORD + ')');
    for (const account of ACCOUNTS.slice(0, 5)) {
      console.log(`    ${account.phone}  ${account.role.padEnd(8)} ${account.name}`);
    }
    console.log('  Sign in at http://localhost:3000/masuk\n');
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error('\n  Seeding failed.\n');
  console.error(error);
  process.exit(1);
});
