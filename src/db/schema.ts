import {
  bigint,
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const listingCategory = pgEnum('listing_category', [
  'ship',
  'ore',
  'commodity',
  'equipment',
  'service',
  'other',
]);

export const listingStatus = pgEnum('listing_status', ['open', 'sold', 'cancelled']);

export const users = pgTable('users', {
  // Discord user ID (snowflake)
  id: text('id').primaryKey(),
  username: text('username').notNull(),
  avatar: text('avatar'),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }).notNull().defaultNow(),
});

export const listings = pgTable('listings', {
  id: uuid('id').primaryKey().defaultRandom(),
  sellerId: text('seller_id')
    .notNull()
    .references(() => users.id),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: listingCategory('category').notNull(),
  priceAuec: bigint('price_auec', { mode: 'number' }),
  acceptsBarter: text('accepts_barter'),
  quantity: text('quantity'),
  status: listingStatus('status').notNull().default('open'),
  imageUrl: text('image_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const CATEGORIES = listingCategory.enumValues;
export const STATUSES = listingStatus.enumValues;
export type Category = (typeof CATEGORIES)[number];
export type ListingStatus = (typeof STATUSES)[number];
export type User = typeof users.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type ListingWithSeller = Listing & { sellerName: string; sellerAvatar: string | null };
