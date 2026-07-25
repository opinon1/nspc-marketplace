import { asc, desc, eq, getTableColumns } from 'drizzle-orm';
import { db } from '@/db';
import { bids, users, type BidWithUser } from '@/db/schema';

/**
 * All bids on a listing, best first: highest for a WTS auction,
 * lowest for a WTB reverse auction (lowestFirst).
 */
export async function getBidsForListing(
  listingId: string,
  lowestFirst = false,
): Promise<BidWithUser[]> {
  return db
    .select({
      ...getTableColumns(bids),
      userName: users.username,
    })
    .from(bids)
    .innerJoin(users, eq(bids.userId, users.id))
    .where(eq(bids.listingId, listingId))
    .orderBy(lowestFirst ? asc(bids.amountAuec) : desc(bids.amountAuec), desc(bids.createdAt));
}
