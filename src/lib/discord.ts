// Hand-rolled Discord OAuth — no bot, no server permissions needed.
// Scope `guilds.members.read` lets the app read the signing-in user's OWN
// membership (incl. roles) in one guild, authorized by that user.

const API = 'https://discord.com/api/v10';

/**
 * Public origin of the app. Behind a reverse proxy `nextUrl.origin` reports
 * the internal address, so trust APP_URL, then forwarded headers.
 */
export function publicOrigin(headers: Headers, fallbackOrigin: string): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  if (host && !host.startsWith('localhost:') && host !== 'localhost') {
    const proto = headers.get('x-forwarded-proto') ?? 'https';
    return `${proto}://${host}`;
  }
  return fallbackOrigin;
}

function env(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`${name} is not set`);
  }
  return v;
}

export function authorizeUrl(redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: env('DISCORD_CLIENT_ID'),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'identify guilds.members.read',
    state,
    prompt: 'none',
  });
  return `https://discord.com/oauth2/authorize?${params}`;
}

export async function exchangeCode(code: string, redirectUri: string): Promise<string | null> {
  const res = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('DISCORD_CLIENT_ID'),
      client_secret: env('DISCORD_CLIENT_SECRET'),
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }),
  });
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { access_token?: string };
  return data.access_token ?? null;
}

export interface DiscordIdentity {
  id: string;
  username: string;
}

export async function fetchIdentity(accessToken: string): Promise<DiscordIdentity | null> {
  const res = await fetch(`${API}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    return null;
  }
  const me = (await res.json()) as { id: string; username: string; global_name: string | null };
  return { id: me.id, username: me.global_name ?? me.username };
}

export type MembershipResult =
  | { ok: true; roles: string[] }
  | { ok: false; reason: 'not_in_server' | 'error' };

/** The user's own membership in the org guild — 404 means not a member. */
export async function fetchOwnMembership(accessToken: string): Promise<MembershipResult> {
  const res = await fetch(`${API}/users/@me/guilds/${env('DISCORD_GUILD_ID')}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 404) {
    return { ok: false, reason: 'not_in_server' };
  }
  if (!res.ok) {
    return { ok: false, reason: 'error' };
  }
  const member = (await res.json()) as { roles?: string[] };
  return { ok: true, roles: member.roles ?? [] };
}
