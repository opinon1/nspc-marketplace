import { notFound } from 'next/navigation';
import Avatar from '@/components/Avatar';
import ListingCard from '@/components/ListingCard';
import RatingStars from '@/components/RatingStars';
import { timeAgo } from '@/lib/format';
import { getListings } from '@/lib/listings';
import { getRatingSummary, getRatingsFor } from '@/lib/ratings';
import { requireSession } from '@/lib/session';
import { getTradeCounts, getUser } from '@/lib/users';

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    notFound();
  }
  const user = await getUser(id);
  if (!user) {
    notFound();
  }

  const [summary, reviews, trades, openListings] = await Promise.all([
    getRatingSummary(id),
    getRatingsFor(id),
    getTradeCounts(id),
    getListings(session.user.id, { sellerId: id }),
  ]);

  return (
    <div className="page profile-page">
      <div className="card profile-header">
        <Avatar id={user.id} name={user.username} big />
        <div className="profile-info">
          <h1>
            {user.username}
            {user.isAdmin && <span className="badge admin">admin</span>}
          </h1>
          <RatingStars value={summary.average} count={summary.count} size={15} />
          <p className="dim">
            {trades.sold} sold · {trades.bought} bought · member since{' '}
            {user.createdAt.toLocaleDateString('en-US')}
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <section>
          <h2>Open listings</h2>
          {openListings.length === 0 ? (
            <p className="empty small">No open listings.</p>
          ) : (
            <div className="ledger">
              {openListings.map((l, i) => (
                <ListingCard key={l.id} listing={l} viewerId={session.user.id} index={i} />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2>Ratings</h2>
          {reviews.length === 0 ? (
            <p className="empty small">No ratings yet.</p>
          ) : (
            <ul className="plain-list review-list">
              {reviews.map((r) => (
                <li key={r.id} className="card review">
                  <div className="review-top">
                    <Avatar id={r.raterId} name={r.raterName} />
                    <span>{r.raterName}</span>
                    <RatingStars value={r.stars} />
                    <span className="dim">{timeAgo(r.createdAt)}</span>
                  </div>
                  <p className="dim review-listing">re: {r.listingTitle}</p>
                  {r.comment && <p className="review-comment">“{r.comment}”</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
