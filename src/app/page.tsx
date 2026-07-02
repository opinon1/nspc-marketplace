import { Suspense } from 'react';
import FilterBar from '@/components/FilterBar';
import ListingCard from '@/components/ListingCard';
import { getListings } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; status?: string }>;
}) {
  await requireSession();
  const { category, q, status } = await searchParams;
  const rows = await getListings({ category, q, status });

  return (
    <div className="page">
      <Suspense>
        <FilterBar />
      </Suspense>
      {rows.length === 0 ? (
        <p className="empty">No open listings. Be the first to sell something.</p>
      ) : (
        <div className="grid">
          {rows.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
