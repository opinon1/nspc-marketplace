import ListingForm from '@/components/ListingForm';
import { requireSession } from '@/lib/session';

export default async function NewListingPage() {
  await requireSession();
  return (
    <div className="page narrow">
      <h1>New listing</h1>
      <ListingForm />
    </div>
  );
}
