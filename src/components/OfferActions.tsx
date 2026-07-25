'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { respondToOffer } from '@/app/actions';

/** Accept / decline buttons the listing owner sees on a pending offer. */
export default function OfferActions({ offerId }: { offerId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const respond = async (response: 'accepted' | 'declined') => {
    if (
      response === 'accepted' &&
      !window.confirm('Accept this offer? The listing will be marked sold to this member.')
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    const result = await respondToOffer(offerId, response);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <div className="offer-actions">
      <button className="btn-accent small" disabled={busy} onClick={() => void respond('accepted')}>
        Accept
      </button>
      <button className="btn-ghost small" disabled={busy} onClick={() => void respond('declined')}>
        Decline
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
