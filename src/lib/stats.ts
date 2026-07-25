import { and, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { favorites, listings, users, type Category, type ListingType } from '@/db/schema';

const DAYS_30 = 30 * 24 * 60 * 60 * 1000;

export interface MarketTotals {
  openListings: number;
  openWtb: number;
  soldLast30d: number;
  volumeLast30d: number;
}

export async function getMarketTotals(): Promise<MarketTotals> {
  const since = Math.floor((Date.now() - DAYS_30) / 1000);
  const [row] = await db
    .select({
      openListings: sql<number>`count(*) filter (where ${listings.status} = 'open' and ${listings.type} = 'sell' and ${listings.expiresAt} > unixepoch())`,
      openWtb: sql<number>`count(*) filter (where ${listings.status} = 'open' and ${listings.type} = 'buy' and ${listings.expiresAt} > unixepoch())`,
      soldLast30d: sql<number>`count(*) filter (where ${listings.status} = 'sold' and ${listings.soldAt} >= ${since})`,
      volumeLast30d: sql<number>`coalesce(sum(${listings.soldPriceAuec}) filter (where ${listings.status} = 'sold' and ${listings.soldAt} >= ${since}), 0)`,
    })
    .from(listings);
  return {
    openListings: row?.openListings ?? 0,
    openWtb: row?.openWtb ?? 0,
    soldLast30d: row?.soldLast30d ?? 0,
    volumeLast30d: Number(row?.volumeLast30d ?? 0),
  };
}

export interface CategoryStat {
  category: Category;
  open: number;
  sold: number;
  avgSoldPrice: number | null;
}

export async function getCategoryStats(): Promise<CategoryStat[]> {
  const rows = await db
    .select({
      category: listings.category,
      open: sql<number>`count(*) filter (where ${listings.status} = 'open' and ${listings.expiresAt} > unixepoch())`,
      sold: sql<number>`count(*) filter (where ${listings.status} = 'sold')`,
      avgSoldPrice: sql<number | null>`round(avg(${listings.soldPriceAuec}) filter (where ${listings.status} = 'sold'))`,
    })
    .from(listings)
    .groupBy(listings.category)
    .orderBy(desc(sql`count(*)`));
  return rows;
}

export interface RecentSale {
  id: string;
  title: string;
  category: Category;
  type: ListingType;
  soldPriceAuec: number | null;
  soldAt: Date | null;
  sellerName: string;
  buyerName: string | null;
}

export async function getRecentSales(limit = 15): Promise<RecentSale[]> {
  const buyer = sql<string | null>`(select u.username from users u where u.id = listings.sold_to_id)`;
  return db
    .select({
      id: listings.id,
      title: listings.title,
      category: listings.category,
      type: listings.type,
      soldPriceAuec: listings.soldPriceAuec,
      soldAt: listings.soldAt,
      sellerName: users.username,
      buyerName: buyer,
    })
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(and(eq(listings.status, 'sold'), isNotNull(listings.soldAt)))
    .orderBy(desc(listings.soldAt))
    .limit(limit);
}

export interface TopTrader {
  id: string;
  username: string;
  trades: number;
}

export async function getTopTraders(limit = 8): Promise<TopTrader[]> {
  const trades = sql<number>`(
    (select count(*) from listings l where l.seller_id = users.id and l.status = 'sold')
    + (select count(*) from listings l where l.sold_to_id = users.id and l.status = 'sold')
  )`;
  const rows = await db
    .select({ id: users.id, username: users.username, trades })
    .from(users)
    .orderBy(desc(trades))
    .limit(limit);
  return rows.filter((r) => r.trades > 0);
}

export interface OreIndexRow {
  oreType: string;
  refined: boolean;
  lots: number;
  avgUnitPrice: number;
}

/** Average realized aUEC/SCU per ore+state across completed sales. */
export async function getOreIndex(): Promise<OreIndexRow[]> {
  return db
    .select({
      oreType: sql<string>`${listings.oreType}`,
      refined: listings.refined,
      lots: sql<number>`count(*)`,
      avgUnitPrice: sql<number>`round(avg(${listings.soldPriceAuec} * 100.0 / ${listings.amountCscu}))`,
    })
    .from(listings)
    .where(
      and(
        eq(listings.status, 'sold'),
        eq(listings.category, 'ore'),
        isNotNull(listings.oreType),
        isNotNull(listings.soldPriceAuec),
        sql`${listings.amountCscu} > 0`,
      ),
    )
    .groupBy(listings.oreType, listings.refined)
    .orderBy(desc(sql`avg(${listings.soldPriceAuec} * 100.0 / ${listings.amountCscu})`)) as Promise<
    OreIndexRow[]
  >;
}

export interface HotListing {
  id: string;
  title: string;
  category: Category;
  priceAuec: number | null;
  favoriteCount: number;
}

export async function getMostFavorited(limit = 8): Promise<HotListing[]> {
  const favoriteCount = sql<number>`count(${favorites.userId})`;
  return db
    .select({
      id: listings.id,
      title: listings.title,
      category: listings.category,
      priceAuec: listings.priceAuec,
      favoriteCount,
    })
    .from(listings)
    .innerJoin(favorites, eq(favorites.listingId, listings.id))
    .where(and(eq(listings.status, 'open'), gte(listings.expiresAt, new Date())))
    .groupBy(listings.id)
    .orderBy(desc(favoriteCount))
    .limit(limit);
}
