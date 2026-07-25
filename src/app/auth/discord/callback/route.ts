import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from '@/lib/auth';
import { exchangeCode, fetchIdentity, fetchOwnMembership, publicOrigin } from '@/lib/discord';

export async function GET(req: NextRequest) {
  const jar = await cookies();
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const expectedState = jar.get(OAUTH_STATE_COOKIE)?.value;
  jar.delete(OAUTH_STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    redirect('/login?error=oauth_failed');
  }

  const redirectUri = `${publicOrigin(req.headers, req.nextUrl.origin)}/auth/discord/callback`;
  const accessToken = await exchangeCode(code, redirectUri);
  if (!accessToken) {
    redirect('/login?error=oauth_failed');
  }

  const identity = await fetchIdentity(accessToken);
  if (!identity) {
    redirect('/login?error=oauth_failed');
  }

  const membership = await fetchOwnMembership(accessToken);
  if (!membership.ok) {
    redirect(`/login?error=${membership.reason === 'not_in_server' ? 'not_in_server' : 'oauth_failed'}`);
  }

  // Optional role gate + role-based admin, if the env vars are set.
  const memberRole = process.env.DISCORD_MEMBER_ROLE_ID;
  if (memberRole && !membership.roles.includes(memberRole)) {
    redirect('/login?error=missing_role');
  }
  const adminRole = process.env.DISCORD_ADMIN_ROLE_ID;
  const roleAdmin = adminRole ? membership.roles.includes(adminRole) : null;

  // First member ever to sign in gets admin (unless roles decide it).
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(users);
  const [user] = await db
    .insert(users)
    .values({
      discordId: identity.id,
      username: identity.username,
      isAdmin: roleAdmin ?? count === 0,
    })
    .onConflictDoUpdate({
      target: users.discordId,
      set: {
        username: identity.username,
        lastLoginAt: new Date(),
        ...(roleAdmin != null ? { isAdmin: roleAdmin } : {}),
      },
    })
    .returning();

  jar.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions);
  redirect('/');
}
