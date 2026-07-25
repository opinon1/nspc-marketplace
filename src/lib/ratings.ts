import { desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { db } from '@/db';
import { listings, ratings, users, type Rating } from '@/db/schema';

export type RatingSummary = { average: number | null; count: number };

export async function getRatingSummary(userId: string): Promise<RatingSummary> {
  const [row] = await db
    .select({
      average: sql<number | null>`round(avg(${ratings.stars}), 1)`,
      count: sql<number>`count(*)`,
    })
    .from(ratings)
    .where(eq(ratings.rateeId, userId));
  return { average: row?.average ?? null, count: row?.count ?? 0 };
}

export type RatingWithContext = Rating & {
  raterName: string;
  listingTitle: string;
};

export async function getRatingsFor(userId: string): Promise<RatingWithContext[]> {
  return db
    .select({
      ...getTableColumns(ratings),
      raterName: users.username,
      listingTitle: listings.title,
    })
    .from(ratings)
    .innerJoin(users, eq(ratings.raterId, users.id))
    .innerJoin(listings, eq(ratings.listingId, listings.id))
    .where(eq(ratings.rateeId, userId))
    .orderBy(desc(ratings.createdAt));
}

/** The rating the given rater left on a listing, if any. */
export async function getOwnRating(listingId: string, raterId: string): Promise<Rating | null> {
  const [row] = await db
    .select()
    .from(ratings)
    .where(sql`${ratings.listingId} = ${listingId} and ${ratings.raterId} = ${raterId}`);
  return row ?? null;
}
