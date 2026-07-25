'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { acceptBid, removeBid } from '@/app/actions';

/** Row buttons on a bid: owner can accept/remove, bidder can retract. */
export default function BidActions({
  bidId,
  canAccept,
  canRemove,
}: {
  bidId: string;
  canAccept: boolean;
  canRemove: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setError(null);
    const result = await fn();
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Something went wrong');
      return;
    }
    router.refresh();
  };

  const accept = () => {
    if (!window.confirm('Accept this bid? The listing will be marked sold to this bidder.')) {
      return;
    }
    void run(() => acceptBid(bidId));
  };

  return (
    <div className="offer-actions">
      {canAccept && (
        <button className="btn-accent small" disabled={busy} onClick={accept}>
          Accept
        </button>
      )}
      {canRemove && (
        <button className="btn-ghost small" disabled={busy} onClick={() => void run(() => removeBid(bidId))}>
          Remove
        </button>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
