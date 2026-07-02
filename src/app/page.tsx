import { Suspense } from 'react';
import FilterBar from '@/components/FilterBar';
import ListingCard from '@/components/ListingCard';
import { getListings } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; category?: string; q?: string; status?: string }>;
}) {
  await requireSession();
  const { type, category, q, status } = await searchParams;
  const rows = await getListings({ type: type ?? 'sell', category, q, status });

  return (
    <div className="page">
      <Suspense>
        <FilterBar />
      </Suspense>
      {rows.length === 0 ? (
        <p className="empty">
          {type === 'buy'
            ? 'No buy requests yet. Post what you’re looking for.'
            : 'No open listings. Be the first to sell something.'}
        </p>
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
