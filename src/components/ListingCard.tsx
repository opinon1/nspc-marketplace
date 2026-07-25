import Link from 'next/link';
import FavoriteButton from '@/components/FavoriteButton';
import SafeImg from '@/components/SafeImg';
import type { ListingWithSeller } from '@/db/schema';
import { formatPrice, formatScu, timeAgo, timeLeft, unitPrice } from '@/lib/format';
import { isExpired } from '@/lib/listings';

/** One ledger row in a listings index. */
export default function ListingCard({
  listing,
  viewerId,
  index,
}: {
  listing: ListingWithSeller;
  viewerId: string;
  index: number;
}) {
  const expired = isExpired(listing);
  const cover = listing.imageUrls[0];
  const ownListing = listing.sellerId === viewerId;
  const dead = expired || listing.status !== 'open';

  const price =
    listing.biddingEnabled && listing.topBidAuec != null
      ? `${listing.topBidAuec.toLocaleString('en-US')} aUEC`
      : formatPrice(listing);
  const perScu = unitPrice(
    listing.biddingEnabled && listing.topBidAuec != null ? listing.topBidAuec : listing.priceAuec,
    listing.amountCscu,
  );
  const priceLabel = perScu
    ? `${perScu.toLocaleString('en-US')} /SCU`
    : listing.biddingEnabled && listing.topBidAuec != null
      ? listing.type === 'buy'
        ? 'lowest ask'
        : 'top bid'
      : listing.type === 'buy'
        ? 'budget'
        : 'asking';

  return (
    <Link href={`/listings/${listing.id}`} className={`row ${dead ? 'row-dead' : ''}`}>
      <span className="row-idx">{String(index + 1).padStart(3, '0')}</span>
      <span className="row-thumb">
        {cover ? <SafeImg src={cover} alt="" loading="lazy" /> : <span aria-hidden>▦</span>}
      </span>
      <span className="row-main">
        <span className="row-title">{listing.title}</span>
        <span className="row-meta">
          <b className={`tag cat-${listing.category}`}>[{listing.category}]</b>
          {listing.subtype && <b className="tag subtype">[{listing.subtype}]</b>}
          {listing.oreType && (
            <b className="tag ore-spec">
              [{listing.refined ? 'refined' : 'raw'} {listing.oreType}]
            </b>
          )}
          {listing.type === 'buy' && <b className="tag wtb">[wtb]</b>}
          {listing.biddingEnabled && (
            <b className="tag auction">[{listing.type === 'buy' ? 'rev-auction' : 'auction'}]</b>
          )}
          {expired ? (
            <b className="tag dead">[expired]</b>
          ) : (
            listing.status !== 'open' && <b className="tag dead">[{listing.status}]</b>
          )}
          <span>{listing.sellerName}</span>
          {listing.amountCscu != null && <span>· {formatScu(listing.amountCscu)}</span>}
          {listing.quantity && <span>· {listing.quantity}</span>}
          <span>· {timeAgo(listing.createdAt)}</span>
          {listing.status === 'open' && !expired && <span>· {timeLeft(listing.expiresAt)}</span>}
        </span>
      </span>
      <span className="row-side">
        <span className="row-price">{price}</span>
        <span className="row-price-label">{priceLabel}</span>
      </span>
      {!ownListing && (
        <span className="row-fav">
          <FavoriteButton
            listingId={listing.id}
            isFavorite={listing.isFavorite}
            count={listing.favoriteCount}
            compact
          />
        </span>
      )}
    </Link>
  );
}
