import { sql } from 'drizzle-orm';
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

// No ships: ship sales aren't possible in-game (grey market only).
export const CATEGORIES = [
  'ore', // ship-mining ore, raw or refined, SCU amounts
  'gems', // ROC/FPS harvestables: hadanite, janalite, cave organics…
  'commodity', // bulk trade goods: SLAM, WiDoW, RMC, agricultural…
  'weapon', // FPS weapons + attachments
  'armor', // armor pieces & sets, undersuits, backpacks
  'component', // ship components: QDs, shields, coolers, mining heads…
  'consumable', // medpens, ammo, food, mining consumables
  'rare', // rare finds & collectibles: pearls, trophies, oddities
  'service', // escort, hauling, refining, crafting
  'other',
] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  ore: 'Ore',
  gems: 'Gems',
  commodity: 'Commodities',
  weapon: 'Weapons',
  armor: 'Armor',
  component: 'Components',
  consumable: 'Consumables',
  rare: 'Rare finds',
  service: 'Services',
  other: 'Other',
};

// Per-category subtypes — powers the subtype filter and form select.
// Ore has its own richer structure (oreType/refined/amountCscu) instead.
export const SUBTYPES: Partial<Record<(typeof CATEGORIES)[number], readonly string[]>> = {
  gems: [
    'hadanite',
    'aphorite',
    'dolivine',
    'janalite',
    'feynmaline',
    'beradom',
    'glacosite',
    'organic',
    'other',
  ],
  weapon: [
    'pistol',
    'smg',
    'rifle',
    'lmg',
    'shotgun',
    'sniper',
    'launcher',
    'melee',
    'attachment: optic',
    'attachment: barrel',
    'attachment: underbarrel',
    'attachment: magazine',
    'other',
  ],
  armor: [
    'helmet',
    'core',
    'arms',
    'legs',
    'undersuit',
    'backpack',
    'full set',
    'clothing',
    'other',
  ],
  component: [
    'quantum drive',
    'shield generator',
    'power plant',
    'cooler',
    'ship gun',
    'missile & rack',
    'turret',
    'mining head',
    'mining module',
    'salvage module',
    'tractor beam',
    'other',
  ],
  consumable: ['medical', 'ammo', 'food & drink', 'mining consumable', 'fuel', 'other'],
};

// Ship-mining ores as of Alpha 4.x (Stanton + Pyro).
export const ORE_TYPES = [
  'quantanium',
  'stileron',
  'riccite',
  'bexalite',
  'taranite',
  'gold',
  'borase',
  'laranite',
  'agricium',
  'hephaestanite',
  'beryl',
  'diamond',
  'titanium',
  'copper',
  'tungsten',
  'corundum',
  'quartz',
  'aluminum',
  'iron',
  'tin',
  'silicon',
  'ice',
  'other',
] as const;
export type OreType = (typeof ORE_TYPES)[number];
export const STATUSES = ['open', 'sold', 'cancelled'] as const;
// sell = looking to sell (WTS), buy = looking to buy (WTB)
export const LISTING_TYPES = ['sell', 'buy'] as const;
export const OFFER_STATUSES = ['pending', 'accepted', 'declined', 'withdrawn'] as const;

export type Category = (typeof CATEGORIES)[number];
export type ListingStatus = (typeof STATUSES)[number];
export type ListingType = (typeof LISTING_TYPES)[number];
export type OfferStatus = (typeof OFFER_STATUSES)[number];

const uuidPk = (name: string) =>
  text(name)
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`);

export const users = sqliteTable('users', {
  id: uuidPk('id'),
  // Discord user ID (snowflake) — identity comes from Discord OAuth.
  discordId: text('discord_id').notNull().unique(),
  username: text('username').notNull(),
  isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
  createdAt: createdAt(),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const listings = sqliteTable('listings', {
  id: uuidPk('id'),
  sellerId: text('seller_id')
    .notNull()
    .references(() => users.id),
  type: text('type', { enum: LISTING_TYPES }).notNull().default('sell'),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category', { enum: CATEGORIES }).notNull(),
  // One of SUBTYPES[category]; null for categories without subtypes.
  subtype: text('subtype'),
  priceAuec: integer('price_auec'),
  acceptsBarter: text('accepts_barter'),
  quantity: text('quantity'),
  // Ore-only structured fields (null for other categories).
  // Amounts are stored in cSCU (100 cSCU = 1 SCU) so sub-SCU lots are exact.
  oreType: text('ore_type', { enum: ORE_TYPES }),
  refined: integer('refined', { mode: 'boolean' }),
  amountCscu: integer('amount_cscu'),
  status: text('status', { enum: STATUSES }).notNull().default('open'),
  // Sell listings can run as an open auction: public bids, highest wins.
  biddingEnabled: integer('bidding_enabled', { mode: 'boolean' }).notNull().default(false),
  imageUrls: text('image_urls', { mode: 'json' }).$type<string[]>().notNull().default([]),
  // Listings auto-expire from browse; owner can renew. 30 days.
  expiresAt: integer('expires_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch() + 2592000)`),
  // Set when an offer/bid is accepted — enables ratings and trade stats.
  soldToId: text('sold_to_id').references(() => users.id),
  soldPriceAuec: integer('sold_price_auec'),
  soldAt: integer('sold_at', { mode: 'timestamp' }),
  createdAt: createdAt(),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// An offer on a listing. For WTS listings the offerer is a buyer;
// for WTB listings the offerer is someone selling to the poster.
export const offers = sqliteTable('offers', {
  id: uuidPk('id'),
  listingId: text('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  priceAuec: integer('price_auec'),
  message: text('message').notNull().default(''),
  status: text('status', { enum: OFFER_STATUSES }).notNull().default('pending'),
  createdAt: createdAt(),
  respondedAt: integer('responded_at', { mode: 'timestamp' }),
});

// Public auction bids on a listing (visible to all members).
// Owner/admin can remove any bid; a bidder can retract their own.
export const bids = sqliteTable('bids', {
  id: uuidPk('id'),
  listingId: text('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  amountAuec: integer('amount_auec').notNull(),
  createdAt: createdAt(),
});

export const favorites = sqliteTable(
  'favorites',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.listingId] })],
);

// One rating per participant per completed trade; ratee is the other party.
export const ratings = sqliteTable(
  'ratings',
  {
    id: uuidPk('id'),
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    raterId: text('rater_id')
      .notNull()
      .references(() => users.id),
    rateeId: text('ratee_id')
      .notNull()
      .references(() => users.id),
    stars: integer('stars').notNull(),
    comment: text('comment').notNull().default(''),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('ratings_listing_rater_idx').on(t.listingId, t.raterId)],
);

export type User = typeof users.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Rating = typeof ratings.$inferSelect;
export type ListingWithSeller = Listing & {
  sellerName: string;
  favoriteCount: number;
  isFavorite: boolean;
  topBidAuec: number | null;
};
export type OfferWithUser = Offer & { userName: string };
export type Bid = typeof bids.$inferSelect;
export type BidWithUser = Bid & { userName: string };
