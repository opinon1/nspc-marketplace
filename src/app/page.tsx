import { Suspense } from 'react';
import FilterBar from '@/components/FilterBar';
import ListingCard from '@/components/ListingCard';
import { getListings } from '@/lib/listings';
import { requireSession } from '@/lib/session';

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    category?: string;
    q?: string;
    status?: string;
    sort?: string;
    min?: string;
    max?: string;
    ore?: string;
    state?: string;
    sub?: string;
  }>;
}) {
  const session = await requireSession();
  const { type, category, q, status, sort, min, max, ore, state, sub } = await searchParams;
  const parseNum = (s?: string) => {
    const n = Number(s);
    return s && Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
  };
  const rows = await getListings(session.user.id, {
    type: type ?? 'sell',
    category,
    q,
    status,
    sort,
    minPrice: parseNum(min),
    maxPrice: parseNum(max),
    oreType: ore,
    oreState: state,
    subtype: sub,
  });

  return (
    <div className="page">
      <Suspense>
        <FilterBar />
      </Suspense>
      {rows.length === 0 ? (
        <p className="empty">
          {type === 'buy'
            ? 'No buy requests match. Post what you’re looking for.'
            : 'No open listings match. Be the first to sell something.'}
        </p>
      ) : (
        <div className="ledger">
          <div className="ledger-head" aria-hidden>
            <span>no.</span>
            <span>item</span>
            <span>{type === 'buy' ? 'budget / ask' : 'price / bid'}</span>
          </div>
          {rows.map((l, i) => (
            <ListingCard key={l.id} listing={l} viewerId={session.user.id} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
