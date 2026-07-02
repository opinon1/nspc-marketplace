const DISCORD_API = 'https://discord.com/api/v10';

export type GuildMemberResult =
  | { ok: true; roles: string[] }
  | { ok: false; reason: 'not_in_server' | 'error' };

/** Look up a user in the org's guild using the bot token. Source of truth for membership. */
export async function fetchGuildMember(discordUserId: string): Promise<GuildMemberResult> {
  const res = await fetch(
    `${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${discordUserId}`,
    { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` } },
  );
  if (res.status === 404) {
    return { ok: false, reason: 'not_in_server' };
  }
  if (!res.ok) {
    console.error('Guild member lookup failed:', res.status, await res.text());
    return { ok: false, reason: 'error' };
  }
  const member = (await res.json()) as { roles: string[] };
  return { ok: true, roles: member.roles };
}
