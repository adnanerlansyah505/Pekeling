/**
 * Pekeling — database schema (Drizzle ORM).
 *
 * This file is the typed, application-facing view of the database. The SQL
 * files in `db/migrations` remain the source of truth for constraints, PostGIS
 * indexes and views; keep the two in sync when changing a table.
 *
 * Conventions
 * - Timestamps are `timestamptz`.
 * - Money is `numeric(12, 2)` (Rupiah with sen). Formatting happens in the UI.
 * - Positions are `geography(Point, 4326)` so radius queries return metres.
 * - Rows that can be soft-deleted carry `deleted_at`.
 */
import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  smallserial,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

/* -------------------------------------------------------------------------- */
/* Custom types                                                               */
/* -------------------------------------------------------------------------- */

/**
 * PostGIS geography point. Drizzle has no first-class PostGIS type, so we map
 * it to a string (EWKT/WKB). Spatial reads and writes go through `sql`
 * expressions in the repository layer.
 */
const geographyPoint = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'geography(Point,4326)';
  },
});

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const userRoleEnum = pgEnum('user_role', ['customer', 'vendor', 'admin']);
export const otpPurposeEnum = pgEnum('otp_purpose', ['register', 'login', 'reset']);
export const vendorProfileStatusEnum = pgEnum('vendor_profile_status', [
  'pending',
  'approved',
  'suspended',
]);
export const sessionEndReasonEnum = pgEnum('session_end_reason', [
  'manual',
  'auto_close',
  'cap_12h',
  'system',
]);
export const interactionTypeEnum = pgEnum('interaction_type', ['view', 'chat', 'directions']);
export const reviewStatusEnum = pgEnum('review_status', [
  'published',
  'held',
  'hidden',
  'removed',
]);
export const reportStatusEnum = pgEnum('report_status', [
  'open',
  'reviewing',
  'resolved',
  'dismissed',
]);
export const messageTypeEnum = pgEnum('message_type', ['text', 'template', 'location', 'system']);
export const conversationStatusEnum = pgEnum('conversation_status', [
  'open',
  'blocked',
  'archived',
]);

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** E.164, e.g. +628123456789. Normalised in the service layer. */
    phone: text('phone').notNull(),
    phoneVerifiedAt: timestamp('phone_verified_at', { withTimezone: true }),
    /** NULL for accounts that only sign in with OTP. */
    passwordHash: text('password_hash'),
    name: text('name').notNull(),
    role: userRoleEnum('role').notNull().default('customer'),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('users_phone_key').on(table.phone),
    index('users_role_idx').on(table.role),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** SHA-256 of the opaque refresh token. The raw token never touches the database. */
    refreshTokenHash: text('refresh_token_hash').notNull(),
    userAgent: text('user_agent'),
    ip: text('ip'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sessions_refresh_token_hash_key').on(table.refreshTokenHash),
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
);

/**
 * Phone OTP codes. Only the hash is stored; the plaintext code lives just long
 * enough to be delivered. The latest non-consumed row for a phone+purpose wins.
 */
export const otpCodes = pgTable(
  'otp_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phone: text('phone').notNull(),
    purpose: otpPurposeEnum('purpose').notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: smallint('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('otp_codes_phone_purpose_idx').on(table.phone, table.purpose, table.createdAt),
    index('otp_codes_expires_at_idx').on(table.expiresAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Catalog                                                                    */
/* -------------------------------------------------------------------------- */

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Two-level taxonomy: group (Makanan) → leaf (Siomay & batagor). */
    parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, {
      onDelete: 'set null',
    }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    /** Lucide icon name rendered by the map and category chips. */
    icon: text('icon'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('categories_slug_key').on(table.slug),
    index('categories_parent_id_idx').on(table.parentId),
  ],
);

export const vendorProfiles = pgTable(
  'vendor_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Stable public URL segment: /pedagang/[slug]. */
    slug: text('slug').notNull(),
    /** Generic name so a vendor account can become a regular user easily. */
    name: text('name').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    photoUrl: text('photo_url'),
    /** Short hero description. */
    bio: text('bio'),
    /** Longer "about" section. */
    about: text('about'),
    operatingArea: text('operating_area'),
    fixedSpot: text('fixed_spot'),
    status: vendorProfileStatusEnum('status').notNull().default('pending'),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    approvedBy: uuid('approved_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('vendor_profiles_user_id_key').on(table.userId),
    uniqueIndex('vendor_profiles_slug_key').on(table.slug),
    index('vendor_profiles_status_category_idx').on(table.status, table.categoryId),
  ],
);

export const menuItems = pgTable(
  'menu_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    price: numeric('price', { precision: 12, scale: 2 }).notNull(),
    isAvailableToday: boolean('is_available_today').notNull().default(true),
    /** Local day (Asia/Jakarta) the availability choice was last made. */
    availabilityDate: date('availability_date'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('menu_items_vendor_id_idx').on(table.vendorId)],
);

/* -------------------------------------------------------------------------- */
/* Live tracking                                                              */
/* -------------------------------------------------------------------------- */

export const vendorSessions = pgTable(
  'vendor_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    position: geographyPoint('position').notNull(),
    accuracyM: real('accuracy_m'),
    areaRadiusM: integer('area_radius_m'),
    /** Human landmark for the session, e.g. "Di depan gerbang perumahan". */
    landmark: text('landmark'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    expectedCloseAt: timestamp('expected_close_at', { withTimezone: true }),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    endReason: sessionEndReasonEnum('end_reason'),
    lastPingAt: timestamp('last_ping_at', { withTimezone: true }).notNull().defaultNow(),
    batteryLevel: smallint('battery_level'),
    visibility: text('visibility'),
    /** auto = public pin follows GPS pings; manual = locked by vendor via "Pindah lokasi". */
    positionMode: text('position_mode', { enum: ['auto', 'manual'] }).notNull().default('auto'),
    /** Customer-facing movement indicator derived from ping speed/distance. */
    movement: text('movement', { enum: ['moving', 'stopped', 'unknown'] })
      .notNull()
      .default('unknown'),
    speedMps: real('speed_mps'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // BR10: a vendor has at most one open session.
    uniqueIndex('vendor_sessions_one_active_key')
      .on(table.vendorId)
      .where(sql`${table.endedAt} is null`),
    index('vendor_sessions_vendor_ended_idx').on(table.vendorId, table.endedAt),
    index('vendor_sessions_last_ping_idx').on(table.lastPingAt),
  ],
);

/**
 * Raw position trail. High volume and short-lived (72 h retention, PRD BR7);
 * the current position lives on `vendor_sessions` so the map stays cheap.
 */
export const locationPings = pgTable(
  'location_pings',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => vendorSessions.id, { onDelete: 'cascade' }),
    position: geographyPoint('position').notNull(),
    accuracyM: real('accuracy_m'),
    batteryLevel: smallint('battery_level'),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('location_pings_session_recorded_idx').on(table.sessionId, table.recordedAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Engagement & notifications                                                 */
/* -------------------------------------------------------------------------- */

export const follows = pgTable(
  'follows',
  {
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.customerId, table.vendorId] }),
    index('follows_vendor_id_idx').on(table.vendorId),
  ],
);

export const notificationPrefs = pgTable('notification_prefs', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  radiusM: integer('radius_m').notNull().default(500),
  quietStart: time('quiet_start').notNull().default('21:00:00'),
  quietEnd: time('quiet_end').notNull().default('06:00:00'),
  digestMode: boolean('digest_mode').notNull().default(false),
  /** Per-type booleans; flexible enough to add a new notification type without DDL. */
  toggles: jsonb('toggles').$type<Record<string, boolean>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    vendorId: uuid('vendor_id').references(() => vendorProfiles.id, { onDelete: 'set null' }),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('notifications_user_created_idx').on(table.userId, table.createdAt),
    index('notifications_unread_idx')
      .on(table.userId)
      .where(sql`${table.readAt} is null`),
  ],
);

export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('push_subscriptions_endpoint_key').on(table.endpoint),
    index('push_subscriptions_user_id_idx').on(table.userId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Chat                                                                       */
/* -------------------------------------------------------------------------- */

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    status: conversationStatusEnum('status').notNull().default('open'),
    /** Denormalised for inbox ordering; updated in the same transaction. */
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('conversations_customer_vendor_key').on(table.customerId, table.vendorId),
    index('conversations_vendor_last_idx').on(table.vendorId, table.lastMessageAt),
  ],
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: messageTypeEnum('type').notNull().default('text'),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp('read_at', { withTimezone: true }),
  },
  (table) => [index('messages_conversation_created_idx').on(table.conversationId, table.createdAt)],
);

/* -------------------------------------------------------------------------- */
/* Sales                                                                      */
/* -------------------------------------------------------------------------- */

export const salesEntries = pgTable(
  'sales_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => vendorSessions.id, { onDelete: 'set null' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull().default(0),
    note: text('note'),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    /** Generated on the client so offline retries are idempotent. */
    clientUuid: uuid('client_uuid').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sales_entries_vendor_client_key').on(table.vendorId, table.clientUuid),
    index('sales_entries_vendor_recorded_idx').on(table.vendorId, table.recordedAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Reviews                                                                    */
/* -------------------------------------------------------------------------- */

export const tags = pgTable(
  'tags',
  {
    id: smallserial('id').primaryKey(),
    slug: text('slug').notNull(),
    label: text('label').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [uniqueIndex('tags_slug_key').on(table.slug)],
);

export const vendorInteractions = pgTable(
  'vendor_interactions',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => vendorSessions.id, { onDelete: 'set null' }),
    type: interactionTypeEnum('type').notNull(),
    /** BR11: only in-radius interactions grant review eligibility. */
    withinRadius: boolean('within_radius').notNull().default(false),
    distanceBucket: text('distance_bucket'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('vendor_interactions_customer_vendor_idx').on(
      table.customerId,
      table.vendorId,
      table.occurredAt,
    ),
    index('vendor_interactions_vendor_idx').on(table.vendorId, table.occurredAt),
  ],
);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vendorId: uuid('vendor_id')
      .notNull()
      .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => vendorSessions.id, { onDelete: 'set null' }),
    rating: smallint('rating').notNull(),
    body: text('body'),
    status: reviewStatusEnum('status').notNull().default('published'),
    /** Used to enforce "one published review per 30 days" on resubmission. */
    lastPublishedAt: timestamp('last_published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    // Resubmission updates the same row, so the pair is unique.
    uniqueIndex('reviews_vendor_customer_key').on(table.vendorId, table.customerId),
    index('reviews_vendor_status_created_idx').on(
      table.vendorId,
      table.status,
      table.createdAt,
    ),
    index('reviews_customer_idx').on(table.customerId),
  ],
);

export const reviewTags = pgTable(
  'review_tags',
  {
    reviewId: uuid('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    tagId: smallint('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.reviewId, table.tagId] })],
);

export const reviewReplies = pgTable(
  'review_replies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('review_replies_review_id_key').on(table.reviewId)],
);

export const vendorRatingAggregates = pgTable('vendor_rating_aggregates', {
  vendorId: uuid('vendor_id')
    .primaryKey()
    .references(() => vendorProfiles.id, { onDelete: 'cascade' }),
  reviewCount: integer('review_count').notNull().default(0),
  ratingSum: integer('rating_sum').notNull().default(0),
  rawMean: numeric('raw_mean', { precision: 3, scale: 2 }),
  bayesianScore: numeric('bayesian_score', { precision: 4, scale: 3 }),
  tagCounts: jsonb('tag_counts').$type<Record<string, number>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/* -------------------------------------------------------------------------- */
/* Moderation                                                                 */
/* -------------------------------------------------------------------------- */

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Polymorphic target: review | message | vendor | user. */
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    reason: text('reason').notNull(),
    note: text('note'),
    status: reportStatusEnum('status').notNull().default('open'),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('reports_reporter_target_key').on(
      table.reporterId,
      table.targetType,
      table.targetId,
    ),
    index('reports_status_created_idx').on(table.status, table.createdAt),
  ],
);

export const adminAuditLog = pgTable(
  'admin_audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    targetType: text('target_type'),
    targetId: text('target_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('admin_audit_log_admin_created_idx').on(table.adminId, table.createdAt)],
);

/* -------------------------------------------------------------------------- */
/* Inferred row types                                                         */
/* -------------------------------------------------------------------------- */

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type SessionRow = typeof sessions.$inferSelect;
export type OtpCodeRow = typeof otpCodes.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type VendorProfileRow = typeof vendorProfiles.$inferSelect;
export type MenuItemRow = typeof menuItems.$inferSelect;
export type VendorSessionRow = typeof vendorSessions.$inferSelect;
export type LocationPingRow = typeof locationPings.$inferSelect;
export type FollowRow = typeof follows.$inferSelect;
export type NotificationPrefRow = typeof notificationPrefs.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
export type ConversationRow = typeof conversations.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type SalesEntryRow = typeof salesEntries.$inferSelect;
export type TagRow = typeof tags.$inferSelect;
export type VendorInteractionRow = typeof vendorInteractions.$inferSelect;
export type ReviewRow = typeof reviews.$inferSelect;
export type ReviewReplyRow = typeof reviewReplies.$inferSelect;
export type VendorRatingAggregateRow = typeof vendorRatingAggregates.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type AdminAuditLogRow = typeof adminAuditLog.$inferSelect;
