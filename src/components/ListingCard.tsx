import Link from 'next/link';
import type { ListingWithSeller } from '@/db/schema';
import { formatPrice } from '@/lib/format';

export default function ListingCard({ listing }: { listing: ListingWithSeller }) {
  return (
    <Link href={`/listings/${listing.id}`} className={`card listing-card status-${listing.status}`}>
      {listing.imageUrl && (
        <div className="card-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={listing.imageUrl} alt="" loading="lazy" />
        </div>
      )}
      <div className="card-body">
        <div className="card-top">
          {listing.type === 'buy' && <span className="badge wtb">WTB</span>}
          <span className={`badge cat-${listing.category}`}>{listing.category}</span>
          {listing.status !== 'open' && <span className="badge muted">{listing.status}</span>}
        </div>
        <h3>{listing.title}</h3>
        <p className="price">{formatPrice(listing)}</p>
        {listing.quantity && <p className="quantity">Qty: {listing.quantity}</p>}
        <p className="seller">
          {listing.sellerName} · {listing.createdAt.toLocaleDateString('en-US')}
        </p>
      </div>
    </Link>
  );
}
