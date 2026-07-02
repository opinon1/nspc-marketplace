import { and, desc, eq, getTableColumns, ilike, or, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import {
  CATEGORIES,
  STATUSES,
  listings,
  users,
  type Category,
  type ListingStatus,
  type ListingWithSeller,
} from '@/db/schema';

const listingWithSeller = {
  ...getTableColumns(listings),
  sellerName: users.username,
  sellerAvatar: users.avatar,
};

export interface ListingFilters {
  category?: string;
  status?: string;
  q?: string;
  sellerId?: string;
}

export async function getListings(filters: ListingFilters = {}): Promise<ListingWithSeller[]> {
  const conditions: SQL[] = [];

  if (filters.category && (CATEGORIES as readonly string[]).includes(filters.category)) {
    conditions.push(eq(listings.category, filters.category as Category));
  }
  // Default to open listings; status=all shows everything.
  if (filters.status !== 'all') {
    const status =
      filters.status && (STATUSES as readonly string[]).includes(filters.status)
        ? (filters.status as ListingStatus)
        : 'open';
    conditions.push(eq(listings.status, status));
  }
  if (filters.sellerId) {
    conditions.push(eq(listings.sellerId, filters.sellerId));
  }
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(or(ilike(listings.title, pattern), ilike(listings.description, pattern))!);
  }

  return db
    .select(listingWithSeller)
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(listings.createdAt));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getListing(id: string): Promise<ListingWithSeller | null> {
  if (!UUID_RE.test(id)) {
    return null;
  }
  const [row] = await db
    .select(listingWithSeller)
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(eq(listings.id, id));
  return row ?? null;
}
