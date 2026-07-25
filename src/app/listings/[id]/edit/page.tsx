import { notFound, redirect } from 'next/navigation';
import ListingForm from '@/components/ListingForm';
import { getListing } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const listing = await getListing(id, session.user.id);
  if (!listing) {
    notFound();
  }
  if (listing.sellerId !== session.user.id && !session.user.isAdmin) {
    redirect(`/listings/${id}`);
  }

  return (
    <div className="page narrow">
      <h1>Edit listing</h1>
      <ListingForm initial={listing} />
    </div>
  );
}
