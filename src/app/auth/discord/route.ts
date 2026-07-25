import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { OAUTH_STATE_COOKIE, stateCookieOptions } from '@/lib/auth';
import { authorizeUrl, publicOrigin } from '@/lib/discord';

export async function GET(req: NextRequest) {
  if (!process.env.DISCORD_CLIENT_ID || !process.env.DISCORD_CLIENT_SECRET || !process.env.DISCORD_GUILD_ID) {
    redirect('/login?error=not_configured');
  }
  const state = randomBytes(16).toString('hex');
  (await cookies()).set(OAUTH_STATE_COOKIE, state, stateCookieOptions);
  const origin = publicOrigin(req.headers, req.nextUrl.origin);
  redirect(authorizeUrl(`${origin}/auth/discord/callback`, state));
}
