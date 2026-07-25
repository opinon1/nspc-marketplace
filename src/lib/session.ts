import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

export interface Session {
  user: {
    id: string;
    name: string;
    isAdmin: boolean;
  };
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const userId = verifySessionToken(token);
  if (!userId) {
    return null;
  }
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    return null;
  }
  return { user: { id: user.id, name: user.username, isAdmin: user.isAdmin } };
}

/** For pages/actions that need a logged-in org member. Redirects to /login otherwise. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  return session;
}
