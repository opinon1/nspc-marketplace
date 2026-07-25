import ListingCard from '@/components/ListingCard';
import { getListings } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function FavoritesPage() {
  const session = await requireSession();
  const rows = await getListings(session.user.id, {
    favoritedBy: session.user.id,
    status: 'all',
  });

  return (
    <div className="page">
      <h1>Watchlist</h1>
      {rows.length === 0 ? (
        <p className="empty">Nothing on your watchlist. Tap the heart on a listing to track it.</p>
      ) : (
        <div className="ledger">
          {rows.map((l, i) => (
            <ListingCard key={l.id} listing={l} viewerId={session.user.id} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
