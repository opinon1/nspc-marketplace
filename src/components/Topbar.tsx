import Link from 'next/link';
import { signOut } from '@/auth';
import { avatarUrl } from '@/lib/format';
import { getSession } from '@/lib/session';

export default async function Topbar() {
  const session = await getSession();
  if (!session?.user?.id) {
    return null;
  }
  const { user } = session;

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        NSPC <span>Marketplace</span>
      </Link>
      <nav>
        <Link href="/">Browse</Link>
        <Link href="/mine">My Listings</Link>
        <Link href="/new" className="btn-accent">
          + Sell
        </Link>
      </nav>
      <div className="user-menu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarUrl(user.id, user.avatar)} alt="" className="avatar" />
        <span className="username">
          {user.name}
          {user.isAdmin && <span className="badge admin">admin</span>}
        </span>
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/login' });
          }}
        >
          <button className="btn-ghost" type="submit">
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
