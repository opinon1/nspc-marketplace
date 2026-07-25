'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  CATEGORIES,
  LISTING_TYPES,
  ORE_TYPES,
  STATUSES,
  SUBTYPES,
  bids,
  favorites,
  listings,
  offers,
  ratings,
} from '@/db/schema';
import { getSession } from '@/lib/session';

const listingFields = z.object({
  type: z.enum(LISTING_TYPES),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(5000).default(''),
  category: z.enum(CATEGORIES),
  priceAuec: z.number().int().min(0).max(1_000_000_000_000).nullable(),
  acceptsBarter: z.string().trim().max(500).nullable(),
  quantity: z.string().trim().max(100).nullable(),
  imageUrls: z.array(z.string().trim().url().max(500)).max(6).default([]),
  biddingEnabled: z.boolean().default(false),
  subtype: z.string().trim().max(40).nullable().default(null),
  // Ore-only; amount in cSCU (100 = 1 SCU) so sub-SCU lots are exact.
  oreType: z.enum(ORE_TYPES).nullable().default(null),
  refined: z.boolean().nullable().default(null),
  amountCscu: z.number().int().min(1).max(100_000_000).nullable().default(null),
});

export type ListingInput = z.infer<typeof listingFields>;

type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const hasPriceOrBarter = (data: { priceAuec: number | null; acceptsBarter: string | null }) =>
  data.priceAuec != null || !!data.acceptsBarter;

type CategoryFields = {
  subtype: string | null;
  oreType: unknown;
  refined: boolean | null;
  amountCscu: number | null;
};

/** Category-specific fields only make sense on their category; ore must name the ore. */
function checkCategoryFields(data: { category: string } & CategoryFields): string | null {
  const subtypes = SUBTYPES[data.category as keyof typeof SUBTYPES];
  if (!subtypes) {
    data.subtype = null;
  } else if (data.subtype && !subtypes.includes(data.subtype)) {
    return 'Invalid subtype for this category';
  }
  if (data.category !== 'ore') {
    data.oreType = null;
    data.refined = null;
    data.amountCscu = null;
    return null;
  }
  if (!data.oreType) {
    return 'Pick which ore it is';
  }
  if (data.refined == null) {
    data.refined = false;
  }
  return null;
}

async function requireUser() {
  const session = await getSession();
  if (!session?.user?.id) {
    throw new Error('Not authenticated');
  }
  return session.user;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type OwnedResult =
  | { ok: true; listing: typeof listings.$inferSelect }
  | { ok: false; error: string };

async function getListingById(id: string) {
  if (!UUID_RE.test(id)) {
    return null;
  }
  const [row] = await db.select().from(listings).where(eq(listings.id, id));
  return row ?? null;
}

async function getOwnedListing(
  id: string,
  user: { id: string; isAdmin: boolean },
): Promise<OwnedResult> {
  const existing = await getListingById(id);
  if (!existing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (existing.sellerId !== user.id && !user.isAdmin) {
    return { ok: false, error: 'Not your listing' };
  }
  return { ok: true, listing: existing };
}

function revalidateListing(id: string) {
  revalidatePath('/');
  revalidatePath(`/listings/${id}`);
  revalidatePath('/offers');
  revalidatePath('/trends');
}

export async function createListing(input: ListingInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = listingFields.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid listing' };
  }
  if (!hasPriceOrBarter(parsed.data)) {
    return { ok: false, error: 'Set an aUEC price, barter terms, or both' };
  }
  const oreError = checkCategoryFields(parsed.data);
  if (oreError) {
    return { ok: false, error: oreError };
  }
  const [created] = await db
    .insert(listings)
    .values({ ...parsed.data, sellerId: user.id })
    .returning();
  revalidatePath('/');
  return { ok: true, id: created.id };
}

export async function updateListing(id: string, input: ListingInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = listingFields.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid listing' };
  }
  if (!hasPriceOrBarter(parsed.data)) {
    return { ok: false, error: 'Set an aUEC price, barter terms, or both' };
  }
  const oreError = checkCategoryFields(parsed.data);
  if (oreError) {
    return { ok: false, error: oreError };
  }
  const owned = await getOwnedListing(id, user);
  if (!owned.ok) {
    return owned;
  }
  await db
    .update(listings)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(listings.id, id));
  revalidateListing(id);
  return { ok: true, id };
}

export async function setListingStatus(
  id: string,
  status: (typeof STATUSES)[number],
): Promise<ActionResult> {
  const user = await requireUser();
  if (!STATUSES.includes(status)) {
    return { ok: false, error: 'Invalid status' };
  }
  const owned = await getOwnedListing(id, user);
  if (!owned.ok) {
    return owned;
  }
  await db
    .update(listings)
    .set({
      status,
      updatedAt: new Date(),
      // Reopening clears the sale record and gives the listing fresh time.
      ...(status === 'open'
        ? {
            soldToId: null,
            soldPriceAuec: null,
            soldAt: null,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          }
        : {}),
      ...(status === 'sold' ? { soldAt: new Date() } : {}),
    })
    .where(eq(listings.id, id));
  revalidateListing(id);
  return { ok: true, id };
}

/** Push the expiry 30 days out from now (own open listing). */
export async function renewListing(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const owned = await getOwnedListing(id, user);
  if (!owned.ok) {
    return owned;
  }
  if (owned.listing.status !== 'open') {
    return { ok: false, error: 'Only open listings can be renewed' };
  }
  await db
    .update(listings)
    .set({ expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), updatedAt: new Date() })
    .where(eq(listings.id, id));
  revalidateListing(id);
  return { ok: true, id };
}

export async function deleteListing(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const owned = await getOwnedListing(id, user);
  if (!owned.ok) {
    return owned;
  }
  await db.delete(listings).where(eq(listings.id, id));
  revalidatePath('/');
  return { ok: true, id };
}

/* ---------- Offers ---------- */

const offerFields = z.object({
  priceAuec: z.number().int().min(0).max(1_000_000_000_000).nullable(),
  message: z.string().trim().max(1000).default(''),
});

export type OfferInput = z.infer<typeof offerFields>;

export async function makeOffer(listingId: string, input: OfferInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = offerFields.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid offer' };
  }
  if (parsed.data.priceAuec == null && !parsed.data.message) {
    return { ok: false, error: 'Offer a price, a message, or both' };
  }
  const listing = await getListingById(listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (listing.sellerId === user.id) {
    return { ok: false, error: 'This is your own listing' };
  }
  if (listing.status !== 'open') {
    return { ok: false, error: 'Listing is no longer open' };
  }
  if (listing.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: 'Listing has expired' };
  }
  const [existing] = await db
    .select({ id: offers.id })
    .from(offers)
    .where(
      and(eq(offers.listingId, listingId), eq(offers.userId, user.id), eq(offers.status, 'pending')),
    );
  if (existing) {
    return { ok: false, error: 'You already have a pending offer — withdraw it first' };
  }
  await db.insert(offers).values({ listingId, userId: user.id, ...parsed.data });
  revalidateListing(listingId);
  return { ok: true, id: listingId };
}

export async function withdrawOffer(offerId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!UUID_RE.test(offerId)) {
    return { ok: false, error: 'Offer not found' };
  }
  const [offer] = await db.select().from(offers).where(eq(offers.id, offerId));
  if (!offer || offer.userId !== user.id) {
    return { ok: false, error: 'Offer not found' };
  }
  if (offer.status !== 'pending') {
    return { ok: false, error: 'Offer already resolved' };
  }
  await db
    .update(offers)
    .set({ status: 'withdrawn', respondedAt: new Date() })
    .where(eq(offers.id, offerId));
  revalidateListing(offer.listingId);
  return { ok: true, id: offer.listingId };
}

export async function respondToOffer(
  offerId: string,
  response: 'accepted' | 'declined',
): Promise<ActionResult> {
  const user = await requireUser();
  if (!UUID_RE.test(offerId)) {
    return { ok: false, error: 'Offer not found' };
  }
  const [offer] = await db.select().from(offers).where(eq(offers.id, offerId));
  if (!offer) {
    return { ok: false, error: 'Offer not found' };
  }
  const listing = await getListingById(offer.listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (listing.sellerId !== user.id && !user.isAdmin) {
    return { ok: false, error: 'Not your listing' };
  }
  if (offer.status !== 'pending') {
    return { ok: false, error: 'Offer already resolved' };
  }
  if (response === 'declined') {
    await db
      .update(offers)
      .set({ status: 'declined', respondedAt: new Date() })
      .where(eq(offers.id, offerId));
  } else {
    if (listing.status !== 'open') {
      return { ok: false, error: 'Listing is no longer open' };
    }
    // better-sqlite3 transactions are synchronous.
    db.transaction((tx) => {
      const now = new Date();
      tx.update(offers)
        .set({ status: 'accepted', respondedAt: now })
        .where(eq(offers.id, offerId))
        .run();
      tx.update(offers)
        .set({ status: 'declined', respondedAt: now })
        .where(
          and(
            eq(offers.listingId, listing.id),
            eq(offers.status, 'pending'),
            ne(offers.id, offerId),
          ),
        )
        .run();
      tx.update(listings)
        .set({
          status: 'sold',
          soldToId: offer.userId,
          soldPriceAuec: offer.priceAuec ?? listing.priceAuec,
          soldAt: now,
          updatedAt: now,
        })
        .where(eq(listings.id, listing.id))
        .run();
    });
  }
  revalidateListing(offer.listingId);
  return { ok: true, id: offer.listingId };
}

/* ---------- Bids ---------- */

export async function placeBid(listingId: string, amountAuec: number): Promise<ActionResult> {
  const user = await requireUser();
  if (!Number.isInteger(amountAuec) || amountAuec < 1 || amountAuec > 1_000_000_000_000) {
    return { ok: false, error: 'Invalid bid amount' };
  }
  const listing = await getListingById(listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (!listing.biddingEnabled) {
    return { ok: false, error: 'Bidding is not enabled on this listing' };
  }
  if (listing.sellerId === user.id) {
    return { ok: false, error: 'This is your own listing' };
  }
  if (listing.status !== 'open') {
    return { ok: false, error: 'Listing is no longer open' };
  }
  if (listing.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: 'Listing has expired' };
  }
  // WTS auction: highest bid wins, new bids must go up.
  // WTB reverse auction: lowest ask wins, new bids must go down.
  const reverse = listing.type === 'buy';
  const [best] = await db
    .select({
      value: reverse
        ? sql<number | null>`min(${bids.amountAuec})`
        : sql<number | null>`max(${bids.amountAuec})`,
    })
    .from(bids)
    .where(eq(bids.listingId, listingId));
  const bestAmount = best?.value ?? null;
  if (bestAmount != null && (reverse ? amountAuec >= bestAmount : amountAuec <= bestAmount)) {
    return {
      ok: false,
      error: reverse
        ? `Ask must undercut the current lowest (${bestAmount.toLocaleString('en-US')} aUEC)`
        : `Bid must beat the current top bid (${bestAmount.toLocaleString('en-US')} aUEC)`,
    };
  }
  await db.insert(bids).values({ listingId, userId: user.id, amountAuec });
  revalidateListing(listingId);
  return { ok: true, id: listingId };
}

/** Listing owner/admin can remove any bid; a bidder can retract their own. */
export async function removeBid(bidId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!UUID_RE.test(bidId)) {
    return { ok: false, error: 'Bid not found' };
  }
  const [bid] = await db.select().from(bids).where(eq(bids.id, bidId));
  if (!bid) {
    return { ok: false, error: 'Bid not found' };
  }
  const listing = await getListingById(bid.listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  const allowed = bid.userId === user.id || listing.sellerId === user.id || user.isAdmin;
  if (!allowed) {
    return { ok: false, error: 'Not allowed' };
  }
  await db.delete(bids).where(eq(bids.id, bidId));
  revalidateListing(bid.listingId);
  return { ok: true, id: bid.listingId };
}

/** Owner accepts a bid: listing sold to the bidder at the bid amount. */
export async function acceptBid(bidId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!UUID_RE.test(bidId)) {
    return { ok: false, error: 'Bid not found' };
  }
  const [bid] = await db.select().from(bids).where(eq(bids.id, bidId));
  if (!bid) {
    return { ok: false, error: 'Bid not found' };
  }
  const listing = await getListingById(bid.listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (listing.sellerId !== user.id && !user.isAdmin) {
    return { ok: false, error: 'Not your listing' };
  }
  if (listing.status !== 'open') {
    return { ok: false, error: 'Listing is no longer open' };
  }
  // better-sqlite3 transactions are synchronous.
  db.transaction((tx) => {
    const now = new Date();
    tx.update(listings)
      .set({
        status: 'sold',
        soldToId: bid.userId,
        soldPriceAuec: bid.amountAuec,
        soldAt: now,
        updatedAt: now,
      })
      .where(eq(listings.id, listing.id))
      .run();
    // Any pending private offers lose to the auction.
    tx.update(offers)
      .set({ status: 'declined', respondedAt: now })
      .where(and(eq(offers.listingId, listing.id), eq(offers.status, 'pending')))
      .run();
  });
  revalidateListing(bid.listingId);
  return { ok: true, id: bid.listingId };
}

/* ---------- Favorites ---------- */

export async function toggleFavorite(listingId: string): Promise<ActionResult> {
  const user = await requireUser();
  const listing = await getListingById(listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  const deleted = await db
    .delete(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.listingId, listingId)))
    .returning();
  if (deleted.length === 0) {
    await db.insert(favorites).values({ userId: user.id, listingId });
  }
  revalidatePath('/');
  revalidatePath(`/listings/${listingId}`);
  revalidatePath('/favorites');
  return { ok: true, id: listingId };
}

/* ---------- Ratings ---------- */

const ratingFields = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(''),
});

export type RatingInput = z.infer<typeof ratingFields>;

export async function rateTrade(listingId: string, input: RatingInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = ratingFields.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid rating' };
  }
  const listing = await getListingById(listingId);
  if (!listing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (listing.status !== 'sold' || !listing.soldToId) {
    return { ok: false, error: 'Trade not completed yet' };
  }
  const isSeller = listing.sellerId === user.id;
  const isBuyer = listing.soldToId === user.id;
  if (!isSeller && !isBuyer) {
    return { ok: false, error: 'You were not part of this trade' };
  }
  const rateeId = isSeller ? listing.soldToId : listing.sellerId;
  await db
    .insert(ratings)
    .values({ listingId, raterId: user.id, rateeId, ...parsed.data })
    .onConflictDoUpdate({
      target: [ratings.listingId, ratings.raterId],
      set: { stars: parsed.data.stars, comment: parsed.data.comment },
    });
  revalidatePath(`/listings/${listingId}`);
  revalidatePath(`/users/${rateeId}`);
  return { ok: true, id: listingId };
}
