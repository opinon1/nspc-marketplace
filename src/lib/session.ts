import { redirect } from 'next/navigation';
import type { Session } from 'next-auth';
import { auth } from '@/auth';

// DEV_FAKE_USER=1 skips Discord login entirely (local demo only, ignored in production).
const DEV_FAKE =
  process.env.DEV_FAKE_USER === '1' && process.env.NODE_ENV !== 'production';

const FAKE_SESSION = {
  user: {
    id: '000000000000000000',
    name: 'DevTester',
    email: null,
    image: null,
    isAdmin: true,
    avatar: null,
  },
  expires: '2099-01-01T00:00:00.000Z',
} as Session;

export async function getSession(): Promise<Session | null> {
  if (DEV_FAKE) {
    return FAKE_SESSION;
  }
  return auth();
}

/** For pages/actions that need a logged-in org member. Redirects to /login otherwise. */
export async function requireSession() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect('/login');
  }
  return session;
}
