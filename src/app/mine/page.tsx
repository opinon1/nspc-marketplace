import ListingCard from '@/components/ListingCard';
import { getListings } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function MyListingsPage() {
  const session = await requireSession();
  const rows = await getListings(session.user.id, {
    sellerId: session.user.id,
    status: 'all',
  });

  return (
    <div className="page">
      <h1>My listings</h1>
      {rows.length === 0 ? (
        <p className="empty">You haven&apos;t listed anything yet.</p>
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
