import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gt,
  gte,
  like,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from '@/db';
import {
  CATEGORIES,
  LISTING_TYPES,
  ORE_TYPES,
  STATUSES,
  SUBTYPES,
  favorites,
  listings,
  users,
  type Category,
  type ListingStatus,
  type ListingType,
  type ListingWithSeller,
  type OreType,
} from '@/db/schema';

export const SORTS = ['new', 'price_asc', 'price_desc', 'ending', 'unit_price'] as const;
export type Sort = (typeof SORTS)[number];

function listingSelection(viewerId: string) {
  return {
    ...getTableColumns(listings),
    sellerName: users.username,
    favoriteCount: sql<number>`(select count(*) from ${favorites} f where f.listing_id = ${listings.id})`,
    isFavorite: sql<boolean>`exists (select 1 from ${favorites} f where f.listing_id = ${listings.id} and f.user_id = ${viewerId})`,
    // Best bid: highest for WTS auctions, lowest ask for WTB reverse auctions.
    topBidAuec: sql<number | null>`(select case when ${listings.type} = 'buy' then min(b.amount_auec) else max(b.amount_auec) end from bids b where b.listing_id = ${listings.id})`,
  };
}

export interface ListingFilters {
  type?: string;
  category?: string;
  status?: string;
  q?: string;
  sellerId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  favoritedBy?: string;
  includeExpired?: boolean;
  oreType?: string;
  oreState?: string; // 'raw' | 'refined'
  subtype?: string;
}

export function isExpired(l: { status: ListingStatus; expiresAt: Date }): boolean {
  return l.status === 'open' && l.expiresAt.getTime() < Date.now();
}

export async function getListings(
  viewerId: string,
  filters: ListingFilters = {},
): Promise<ListingWithSeller[]> {
  const conditions: SQL[] = [];

  if (filters.type && (LISTING_TYPES as readonly string[]).includes(filters.type)) {
    conditions.push(eq(listings.type, filters.type as ListingType));
  }
  if (filters.category && (CATEGORIES as readonly string[]).includes(filters.category)) {
    conditions.push(eq(listings.category, filters.category as Category));
  }
  // Default to open (non-expired) listings; status=all shows everything.
  if (filters.status !== 'all') {
    const status =
      filters.status && (STATUSES as readonly string[]).includes(filters.status)
        ? (filters.status as ListingStatus)
        : 'open';
    conditions.push(eq(listings.status, status));
    if (status === 'open' && !filters.includeExpired) {
      conditions.push(gt(listings.expiresAt, new Date()));
    }
  }
  if (filters.sellerId) {
    conditions.push(eq(listings.sellerId, filters.sellerId));
  }
  if (filters.minPrice != null) {
    conditions.push(gte(listings.priceAuec, filters.minPrice));
  }
  if (filters.maxPrice != null) {
    conditions.push(lte(listings.priceAuec, filters.maxPrice));
  }
  if (filters.favoritedBy) {
    conditions.push(
      sql`exists (select 1 from ${favorites} f where f.listing_id = ${listings.id} and f.user_id = ${filters.favoritedBy})`,
    );
  }
  if (filters.subtype) {
    const subtypes = SUBTYPES[filters.category as keyof typeof SUBTYPES];
    if (subtypes?.includes(filters.subtype)) {
      conditions.push(eq(listings.subtype, filters.subtype));
    }
  }
  if (filters.oreType && (ORE_TYPES as readonly string[]).includes(filters.oreType)) {
    conditions.push(eq(listings.oreType, filters.oreType as OreType));
  }
  if (filters.oreState === 'raw' || filters.oreState === 'refined') {
    conditions.push(eq(listings.refined, filters.oreState === 'refined'));
  }
  if (filters.q?.trim()) {
    // SQLite LIKE is case-insensitive for ASCII.
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(or(like(listings.title, pattern), like(listings.description, pattern))!);
  }

  const sort: Sort = (SORTS as readonly string[]).includes(filters.sort ?? '')
    ? (filters.sort as Sort)
    : 'new';
  const orderBy =
    sort === 'price_asc'
      ? [sql`${listings.priceAuec} asc nulls last`, desc(listings.createdAt)]
      : sort === 'price_desc'
        ? [sql`${listings.priceAuec} desc nulls last`, desc(listings.createdAt)]
        : sort === 'ending'
          ? [asc(listings.expiresAt)]
          : sort === 'unit_price'
            ? [
                sql`(${listings.priceAuec} * 100.0 / nullif(${listings.amountCscu}, 0)) asc nulls last`,
                desc(listings.createdAt),
              ]
            : [desc(listings.createdAt)];

  return db
    .select(listingSelection(viewerId))
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(...orderBy);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getListing(
  id: string,
  viewerId: string,
): Promise<ListingWithSeller | null> {
  if (!UUID_RE.test(id)) {
    return null;
  }
  const [row] = await db
    .select(listingSelection(viewerId))
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(eq(listings.id, id));
  return row ?? null;
}
