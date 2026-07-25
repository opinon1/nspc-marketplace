import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';

const ERROR_MESSAGES: Record<string, string> = {
  not_in_server: "You're not in the NSPC Discord server.",
  missing_role: "You don't have the required org role in Discord. Ask an officer.",
  oauth_failed: 'Discord login failed. Try again.',
  not_configured: 'Discord login is not configured yet — fill the DISCORD_* values in .env.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect('/');
  }
  const { error } = await searchParams;

  return (
    <div className="center-screen">
      <div className="card login-card">
        <h1>
          NSPC <span>Market</span>
        </h1>
        <p>Internal market for org members. Ore, gear, services — anything tradable in-verse.</p>
        <p className="hint">
          Sign in with Discord — you must be a member of the org server. No password, nothing
          stored beyond your Discord name.
        </p>
        {error && <p className="error">{ERROR_MESSAGES[error] ?? ERROR_MESSAGES.oauth_failed}</p>}
        {/* Plain <a>, not <Link>: the route 307s to discord.com, which client-side
            navigation can't follow (cross-origin fetch). */}
        <a className="btn-discord" href="/auth/discord">
          Sign in with Discord
        </a>
      </div>
    </div>
  );
}
