import { notFound } from 'next/navigation';
import ManagePanel from '@/components/ManagePanel';
import SellerCard from '@/components/SellerCard';
import { formatPrice } from '@/lib/format';
import { getListing } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) {
    notFound();
  }

  const canManage = session.user.id === listing.sellerId || session.user.isAdmin;

  return (
    <div className="page detail">
      <div className="detail-main card">
        <div className="card-top">
          {listing.type === 'buy' && <span className="badge wtb">Looking to buy</span>}
          <span className={`badge cat-${listing.category}`}>{listing.category}</span>
          {listing.status !== 'open' && <span className="badge muted">{listing.status}</span>}
        </div>
        <h1>{listing.title}</h1>
        <p className="price big">{formatPrice(listing)}</p>
        {listing.acceptsBarter && (
          <p className="barter">
            <strong>Accepts:</strong> {listing.acceptsBarter}
          </p>
        )}
        {listing.quantity && (
          <p>
            <strong>Quantity:</strong> {listing.quantity}
          </p>
        )}
        {listing.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="detail-image" src={listing.imageUrl} alt={listing.title} />
        )}
        {listing.description && <p className="description">{listing.description}</p>}
      </div>

      <aside className="detail-side">
        <SellerCard
          sellerId={listing.sellerId}
          sellerName={listing.sellerName}
          sellerAvatar={listing.sellerAvatar}
          listedAt={listing.createdAt.toLocaleString('en-US')}
          type={listing.type}
        />
        {canManage && (
          <ManagePanel id={listing.id} status={listing.status} type={listing.type} />
        )}
      </aside>
    </div>
  );
}
