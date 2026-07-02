import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';

const ERROR_MESSAGES: Record<string, string> = {
  not_in_server: "You're not in the NSPC Discord server.",
  missing_role: "You don't have the required org role in Discord. Ask an officer.",
  oauth_failed: 'Discord login failed. Try again.',
  AccessDenied: 'Access denied. You need the org role in Discord.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user?.id) {
    redirect('/');
  }
  const { error } = await searchParams;

  return (
    <div className="center-screen">
      <div className="card login-card">
        <h1>
          NSPC <span>Marketplace</span>
        </h1>
        <p>Internal grey market for org members. Ships, ore, gear — anything.</p>
        {error && <p className="error">{ERROR_MESSAGES[error] ?? ERROR_MESSAGES.oauth_failed}</p>}
        <form
          action={async () => {
            'use server';
            await signIn('discord', { redirectTo: '/' });
          }}
        >
          <button className="btn-discord" type="submit">
            Sign in with Discord
          </button>
        </form>
      </div>
    </div>
  );
}
