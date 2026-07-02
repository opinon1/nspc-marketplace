'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { CATEGORIES, LISTING_TYPES, STATUSES, listings } from '@/db/schema';
import { getSession } from '@/lib/session';

const listingFields = z.object({
  type: z.enum(LISTING_TYPES),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(5000).default(''),
  category: z.enum(CATEGORIES),
  priceAuec: z.number().int().min(0).max(1_000_000_000_000).nullable(),
  acceptsBarter: z.string().trim().max(500).nullable(),
  quantity: z.string().trim().max(100).nullable(),
  imageUrl: z.string().trim().url().max(500).nullable(),
});

export type ListingInput = z.infer<typeof listingFields>;

type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const hasPriceOrBarter = (data: { priceAuec: number | null; acceptsBarter: string | null }) =>
  data.priceAuec != null || !!data.acceptsBarter;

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

async function getOwnedListing(
  id: string,
  user: { id: string; isAdmin: boolean },
): Promise<OwnedResult> {
  if (!UUID_RE.test(id)) {
    return { ok: false, error: 'Listing not found' };
  }
  const [existing] = await db.select().from(listings).where(eq(listings.id, id));
  if (!existing) {
    return { ok: false, error: 'Listing not found' };
  }
  if (existing.sellerId !== user.id && !user.isAdmin) {
    return { ok: false, error: 'Not your listing' };
  }
  return { ok: true, listing: existing };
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
  const owned = await getOwnedListing(id, user);
  if (!owned.ok) {
    return owned;
  }
  await db
    .update(listings)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(listings.id, id));
  revalidatePath('/');
  revalidatePath(`/listings/${id}`);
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
    .set({ status, updatedAt: new Date() })
    .where(eq(listings.id, id));
  revalidatePath('/');
  revalidatePath(`/listings/${id}`);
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
