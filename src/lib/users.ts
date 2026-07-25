import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { listings, users, type User } from '@/db/schema';

export async function getUser(id: string): Promise<User | null> {
  const [row] = await db.select().from(users).where(eq(users.id, id));
  return row ?? null;
}

export interface TradeCounts {
  sold: number;
  bought: number;
}

export async function getTradeCounts(userId: string): Promise<TradeCounts> {
  const [row] = await db
    .select({
      sold: sql<number>`count(*) filter (where ${listings.sellerId} = ${userId})`,
      bought: sql<number>`count(*) filter (where ${listings.soldToId} = ${userId})`,
    })
    .from(listings)
    .where(
      and(
        eq(listings.status, 'sold'),
        sql`(${listings.sellerId} = ${userId} or ${listings.soldToId} = ${userId})`,
      ),
    );
  return { sold: row?.sold ?? 0, bought: row?.bought ?? 0 };
}
