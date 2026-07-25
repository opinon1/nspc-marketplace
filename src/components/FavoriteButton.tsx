'use client';

import { useRouter } from 'next/navigation';
import { useState, type MouseEvent } from 'react';
import { toggleFavorite } from '@/app/actions';

export default function FavoriteButton({
  listingId,
  isFavorite,
  count,
  compact = false,
}: {
  listingId: string;
  isFavorite: boolean;
  count: number;
  compact?: boolean;
}) {
  const router = useRouter();
  // Optimistic local state; server truth comes back on refresh.
  const [fav, setFav] = useState(isFavorite);
  const [n, setN] = useState(count);

  const toggle = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !fav;
    setFav(next);
    setN((v) => v + (next ? 1 : -1));
    const result = await toggleFavorite(listingId);
    if (!result.ok) {
      setFav(!next);
      setN((v) => v + (next ? -1 : 1));
      return;
    }
    router.refresh();
  };

  return (
    <button
      className={`fav-btn ${fav ? 'active' : ''} ${compact ? 'compact' : ''}`}
      onClick={(e) => void toggle(e)}
      aria-label={fav ? 'Remove from watchlist' : 'Add to watchlist'}
      title={fav ? 'Remove from watchlist' : 'Add to watchlist'}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
        <path
          d="M12 21s-7.5-4.7-10-9.3C.4 8.6 2.2 4.9 5.7 4.2c2-.4 4 .4 5.2 2 .3.4.8.4 1.1 0 1.2-1.6 3.3-2.4 5.3-2 3.5.7 5.3 4.4 3.7 7.5C18.5 16.3 12 21 12 21z"
          fill={fav ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
      {!compact && <span>{n}</span>}
    </button>
  );
}
