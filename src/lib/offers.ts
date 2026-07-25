import { and, desc, eq, getTableColumns, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { listings, offers, users, type Listing, type OfferWithUser } from '@/db/schema';

const offerWithUser = {
  ...getTableColumns(offers),
  userName: users.username,
};

/** All offers on one listing, newest first. */
export async function getOffersForListing(listingId: string): Promise<OfferWithUser[]> {
  return db
    .select(offerWithUser)
    .from(offers)
    .innerJoin(users, eq(offers.userId, users.id))
    .where(eq(offers.listingId, listingId))
    .orderBy(desc(offers.createdAt));
}

export type ReceivedOffers = { listing: Listing; offers: OfferWithUser[] };

/** Pending offers on the user's open listings, grouped per listing. */
export async function getReceivedOffers(sellerId: string): Promise<ReceivedOffers[]> {
  const own = await db
    .select()
    .from(listings)
    .where(and(eq(listings.sellerId, sellerId), eq(listings.status, 'open')))
    .orderBy(desc(listings.createdAt));
  if (own.length === 0) {
    return [];
  }
  const rows = await db
    .select(offerWithUser)
    .from(offers)
    .innerJoin(users, eq(offers.userId, users.id))
    .where(
      and(
        inArray(
          offers.listingId,
          own.map((l) => l.id),
        ),
        eq(offers.status, 'pending'),
      ),
    )
    .orderBy(desc(offers.createdAt));
  return own
    .map((listing) => ({ listing, offers: rows.filter((o) => o.listingId === listing.id) }))
    .filter((g) => g.offers.length > 0);
}

export type SentOffer = OfferWithUser & {
  listingTitle: string;
  listingStatus: Listing['status'];
  listingType: Listing['type'];
};

/** Offers the user has made, newest first. */
export async function getSentOffers(userId: string): Promise<SentOffer[]> {
  return db
    .select({
      ...offerWithUser,
      listingTitle: listings.title,
      listingStatus: listings.status,
      listingType: listings.type,
    })
    .from(offers)
    .innerJoin(users, eq(offers.userId, users.id))
    .innerJoin(listings, eq(offers.listingId, listings.id))
    .where(eq(offers.userId, userId))
    .orderBy(desc(offers.createdAt));
}

/** Count of pending offers awaiting the user's response (topbar badge). */
export async function countPendingReceived(sellerId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(offers)
    .innerJoin(listings, eq(offers.listingId, listings.id))
    .where(
      and(
        eq(listings.sellerId, sellerId),
        eq(listings.status, 'open'),
        eq(offers.status, 'pending'),
      ),
    );
  return row?.count ?? 0;
}
