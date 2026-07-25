import Link from 'next/link';
import { notFound } from 'next/navigation';
import Avatar from '@/components/Avatar';
import BidActions from '@/components/BidActions';
import BidPanel from '@/components/BidPanel';
import Gallery from '@/components/Gallery';
import ManagePanel from '@/components/ManagePanel';
import OfferActions from '@/components/OfferActions';
import OfferPanel from '@/components/OfferPanel';
import RateForm from '@/components/RateForm';
import SellerCard from '@/components/SellerCard';
import { formatAuec, formatPrice, formatScu, timeAgo, timeLeft, unitPrice } from '@/lib/format';
import { getBidsForListing } from '@/lib/bids';
import { getListing, isExpired } from '@/lib/listings';
import { getOffersForListing } from '@/lib/offers';
import { getOwnRating, getRatingSummary } from '@/lib/ratings';
import { requireSession } from '@/lib/session';
import { getUser } from '@/lib/users';

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const viewerId = session.user.id;
  const listing = await getListing(id, viewerId);
  if (!listing) {
    notFound();
  }

  const isOwner = viewerId === listing.sellerId;
  const canManage = isOwner || session.user.isAdmin;
  const expired = isExpired(listing);

  // WTB auctions run in reverse: lowest ask leads.
  const reverseAuction = listing.biddingEnabled && listing.type === 'buy';
  const [allOffers, sellerRating, allBids] = await Promise.all([
    getOffersForListing(listing.id),
    getRatingSummary(listing.sellerId),
    listing.biddingEnabled ? getBidsForListing(listing.id, reverseAuction) : Promise.resolve([]),
  ]);
  const topBid = allBids[0] ?? null;
  const myTopBid = allBids.find((b) => b.userId === viewerId) ?? null;
  const pendingOffers = allOffers.filter((o) => o.status === 'pending');
  const myPendingOffer = pendingOffers.find((o) => o.userId === viewerId) ?? null;

  const isBuyer = listing.soldToId === viewerId;
  const isTradeParty = listing.status === 'sold' && (isOwner || isBuyer);
  const [soldTo, ownRating] = await Promise.all([
    listing.soldToId ? getUser(listing.soldToId) : null,
    isTradeParty ? getOwnRating(listing.id, viewerId) : null,
  ]);

  return (
    <div className="page detail">
      <div className="detail-main card">
        <div className="card-top">
          {listing.type === 'buy' && <span className="badge wtb">Looking to buy</span>}
          {listing.biddingEnabled && (
            <span className="badge auction">{reverseAuction ? 'reverse auction' : 'auction'}</span>
          )}
          <span className={`badge cat-${listing.category}`}>{listing.category}</span>
          {listing.subtype && <span className="badge">{listing.subtype}</span>}
          {expired ? (
            <span className="badge muted">expired</span>
          ) : (
            listing.status !== 'open' && <span className="badge muted">{listing.status}</span>
          )}
          {listing.status === 'open' && !expired && (
            <span className="badge time">{timeLeft(listing.expiresAt)}</span>
          )}
        </div>
        <h1>{listing.title}</h1>
        <p className="price big num">{formatPrice(listing)}</p>
        {listing.acceptsBarter && (
          <p className="barter">
            <strong>Accepts:</strong> {listing.acceptsBarter}
          </p>
        )}
        {listing.oreType && (
          <p>
            <strong>Ore:</strong> {listing.refined ? 'refined' : 'raw'} {listing.oreType}
            {listing.amountCscu != null && <> · {formatScu(listing.amountCscu)}</>}
            {unitPrice(listing.priceAuec, listing.amountCscu) != null && (
              <span className="dim num">
                {' '}
                · ≈{unitPrice(listing.priceAuec, listing.amountCscu)!.toLocaleString('en-US')} aUEC/SCU
              </span>
            )}
          </p>
        )}
        {listing.quantity && (
          <p>
            <strong>Quantity:</strong> {listing.quantity}
          </p>
        )}
        {listing.status === 'sold' && soldTo && (
          <p className="sold-banner">
            {listing.type === 'buy' ? 'Fulfilled by ' : 'Sold to '}
            <Link href={`/users/${soldTo.id}`}>{soldTo.username}</Link>
            {listing.soldPriceAuec != null && (
              <>
                {' '}
                for <span className="num">{formatAuec(listing.soldPriceAuec)}</span>
              </>
            )}
            {listing.soldAt && ` · ${timeAgo(listing.soldAt)}`}
          </p>
        )}
        <Gallery urls={listing.imageUrls} alt={listing.title} />
        {listing.description && <p className="description">{listing.description}</p>}

        {listing.biddingEnabled && (
          <section className="offers-section">
            <h2>
              {reverseAuction ? 'Asks' : 'Bids'}{' '}
              {topBid && (
                <span className="dim num">
                  ({reverseAuction ? 'lowest' : 'top'}: {formatAuec(topBid.amountAuec)})
                </span>
              )}
            </h2>
            {allBids.length === 0 ? (
              <p className="empty small">{reverseAuction ? 'No asks yet.' : 'No bids yet.'}</p>
            ) : (
              <ul className="offer-list">
                {allBids.map((b, i) => (
                  <li key={b.id} className="offer-item">
                    <Avatar id={b.userId} name={b.userName} />
                    <div className="offer-body">
                      <p className="offer-line">
                        <Link href={`/users/${b.userId}`}>{b.userName}</Link>
                        {' — '}
                        <strong className="num">{formatAuec(b.amountAuec)}</strong>
                        <span className="dim"> · {timeAgo(b.createdAt)}</span>
                        {i === 0 && (
                          <span className="badge offer-pending">
                            {reverseAuction ? 'lowest ask' : 'top bid'}
                          </span>
                        )}
                      </p>
                    </div>
                    {listing.status === 'open' && (isOwner || session.user.isAdmin || b.userId === viewerId) && (
                      <BidActions
                        bidId={b.id}
                        canAccept={isOwner || session.user.isAdmin}
                        canRemove
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {isOwner && allOffers.length > 0 && (
          <section className="offers-section">
            <h2>
              Offers <span className="dim">({pendingOffers.length} pending)</span>
            </h2>
            <ul className="offer-list">
              {allOffers.map((o) => (
                <li key={o.id} className={`offer-item status-${o.status}`}>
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
                      {o.status !== 'pending' && <span className={`badge muted`}>{o.status}</span>}
                    </p>
                    {o.message && <p className="offer-msg">“{o.message}”</p>}
                  </div>
                  {o.status === 'pending' && listing.status === 'open' && (
                    <OfferActions offerId={o.id} />
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="detail-side">
        <SellerCard
          sellerId={listing.sellerId}
          sellerName={listing.sellerName}
          listedAt={listing.createdAt.toLocaleString('en-US')}
          type={listing.type}
          ratingAverage={sellerRating.average}
          ratingCount={sellerRating.count}
        />
        {!isOwner && listing.status === 'open' && !expired && listing.biddingEnabled && (
          <BidPanel
            listingId={listing.id}
            topBid={topBid?.amountAuec ?? null}
            myTopBid={myTopBid?.amountAuec ?? null}
            reverse={reverseAuction}
          />
        )}
        {!isOwner && listing.status === 'open' && !expired && !listing.biddingEnabled && (
          <OfferPanel
            listingId={listing.id}
            listingType={listing.type}
            myPendingOffer={myPendingOffer}
          />
        )}
        {isTradeParty && soldTo && (
          <RateForm
            listingId={listing.id}
            counterpartyName={isOwner ? soldTo.username : listing.sellerName}
            existing={ownRating}
          />
        )}
        {canManage && (
          <ManagePanel
            id={listing.id}
            status={listing.status}
            type={listing.type}
            expired={expired}
          />
        )}
      </aside>
    </div>
  );
}
