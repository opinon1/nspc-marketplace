import Link from 'next/link';
import Avatar from '@/components/Avatar';
import OfferActions from '@/components/OfferActions';
import { formatAuec, timeAgo } from '@/lib/format';
import { getReceivedOffers, getSentOffers } from '@/lib/offers';
import { requireSession } from '@/lib/session';

export default async function OffersPage() {
  const session = await requireSession();
  const [received, sent] = await Promise.all([
    getReceivedOffers(session.user.id),
    getSentOffers(session.user.id),
  ]);

  return (
    <div className="page offers-page">
      <h1>Offers</h1>

      <section>
        <h2>Received</h2>
        {received.length === 0 ? (
          <p className="empty small">No pending offers on your listings.</p>
        ) : (
          received.map(({ listing, offers }) => (
            <div key={listing.id} className="card offer-group">
              <p className="offer-group-title">
                <Link href={`/listings/${listing.id}`}>{listing.title}</Link>
                {listing.type === 'buy' && <span className="badge wtb">WTB</span>}
                {listing.priceAuec != null && (
                  <span className="dim num"> · asking {formatAuec(listing.priceAuec)}</span>
                )}
              </p>
              <ul className="offer-list">
                {offers.map((o) => (
                  <li key={o.id} className="offer-item">
                    <Avatar id={o.userId} name={o.userName} />
                    <div className="offer-body">
                      <p className="offer-line">
                        <Link href={`/users/${o.userId}`}>{o.userName}</Link>
                        {' — '}
                        {o.priceAuec != null ? (
                          <strong className="num">{formatAuec(o.priceAuec)}</strong>
                        ) : (
                          <span className="dim">no price</span>
                        )}
                        <span className="dim"> · {timeAgo(o.createdAt)}</span>
                      </p>
                      {o.message && <p className="offer-msg">“{o.message}”</p>}
                    </div>
                    <OfferActions offerId={o.id} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <section>
        <h2>Sent</h2>
        {sent.length === 0 ? (
          <p className="empty small">You haven&apos;t made any offers yet.</p>
        ) : (
          <ul className="offer-list card">
            {sent.map((o) => (
              <li key={o.id} className={`offer-item status-${o.status}`}>
                <div className="offer-body">
                  <p className="offer-line">
                    <Link href={`/listings/${o.listingId}`}>{o.listingTitle}</Link>
                    {' — '}
                    {o.priceAuec != null ? (
                      <strong className="num">{formatAuec(o.priceAuec)}</strong>
                    ) : (
                      <span className="dim">no price</span>
                    )}
                    <span className="dim"> · {timeAgo(o.createdAt)}</span>
                    <span className={`badge offer-${o.status}`}>{o.status}</span>
                  </p>
                  {o.message && <p className="offer-msg">“{o.message}”</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
