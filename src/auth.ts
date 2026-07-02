import NextAuth from 'next-auth';
import Discord from 'next-auth/providers/discord';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { fetchGuildMember } from '@/lib/discord';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Discord({
      // We only need identity; membership and roles come from the bot lookup.
      authorization: { params: { scope: 'identify' } },
    }),
  ],
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  // Required when self-hosting behind a reverse proxy (Caddy terminates TLS).
  trustHost: true,
  callbacks: {
    async signIn({ profile }) {
      if (!profile || typeof profile.id !== 'string') {
        return '/login?error=oauth_failed';
      }
      const discordId = profile.id;

      const member = await fetchGuildMember(discordId);
      if (!member.ok) {
        return `/login?error=${member.reason === 'not_in_server' ? 'not_in_server' : 'oauth_failed'}`;
      }
      if (!member.roles.includes(process.env.DISCORD_MEMBER_ROLE_ID!)) {
        return '/login?error=missing_role';
      }
      const isAdmin = member.roles.includes(process.env.DISCORD_ADMIN_ROLE_ID!);

      const username =
        (profile.global_name as string | null) ?? (profile.username as string) ?? 'Unknown';
      const avatar = (profile.avatar as string | null) ?? null;

      await db
        .insert(users)
        .values({ id: discordId, username, avatar, isAdmin })
        .onConflictDoUpdate({
          target: users.id,
          set: { username, avatar, isAdmin, lastLoginAt: new Date() },
        });

      return true;
    },

    async jwt({ token, profile }) {
      // profile is only present on initial sign-in; the user row was just upserted.
      if (typeof profile?.id === 'string') {
        const [user] = await db.select().from(users).where(eq(users.id, profile.id));
        token.discordId = profile.id;
        token.isAdmin = user?.isAdmin ?? false;
        token.username = user?.username ?? 'Unknown';
        token.avatar = user?.avatar ?? null;
      }
      return token;
    },

    async session({ session, token }) {
      session.user.id = token.discordId as string;
      session.user.isAdmin = (token.isAdmin as boolean | undefined) ?? false;
      session.user.name = (token.username as string | undefined) ?? session.user.name;
      session.user.avatar = (token.avatar as string | null | undefined) ?? null;
      return session;
    },
  },
});
