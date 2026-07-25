import Link from 'next/link';
import { logout } from '@/app/auth-actions';
import Avatar from '@/components/Avatar';
import { countPendingReceived } from '@/lib/offers';
import { getSession } from '@/lib/session';

export default async function Topbar() {
  const session = await getSession();
  if (!session) {
    return null;
  }
  const { user } = session;
  const pendingOffers = await countPendingReceived(user.id);

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        NSPC<span>/</span>market
      </Link>
      <nav>
        <Link href="/">Browse</Link>
        <Link href="/trends">Trends</Link>
        <Link href="/offers" className="nav-offers">
          Offers
          {pendingOffers > 0 && <span className="pill">{pendingOffers}</span>}
        </Link>
        <Link href="/favorites">Watchlist</Link>
        <Link href="/mine">My listings</Link>
        <Link href="/new" className="btn-accent">
          + Post
        </Link>
      </nav>
      <div className="user-menu">
        <Link href={`/users/${user.id}`} className="user-link">
          <Avatar id={user.id} name={user.name} />
          <span className="username">
            {user.name}
            {user.isAdmin && <span className="badge admin">admin</span>}
          </span>
        </Link>
        <form action={logout}>
          <button className="btn-ghost" type="submit">
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
