'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { makeOffer, withdrawOffer } from '@/app/actions';
import type { OfferWithUser } from '@/db/schema';
import { formatAuec, timeAgo } from '@/lib/format';

/** Offer box shown to non-owners on an open listing. */
export default function OfferPanel({
  listingId,
  listingType,
  myPendingOffer,
}: {
  listingId: string;
  listingType: 'sell' | 'buy';
  myPendingOffer: OfferWithUser | null;
}) {
  const router = useRouter();
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const priceAuec = price.trim() === '' ? null : Number(price.replace(/[,\s]/g, ''));
    if (priceAuec != null && (!Number.isInteger(priceAuec) || priceAuec < 0)) {
      setError('Price must be a whole non-negative number.');
      return;
    }
    setBusy(true);
    const result = await makeOffer(listingId, { priceAuec, message: message.trim() });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPrice('');
    setMessage('');
    router.refresh();
  };

  const withdraw = async () => {
    if (!myPendingOffer) return;
    setBusy(true);
    const result = await withdrawOffer(myPendingOffer.id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  if (myPendingOffer) {
    return (
      <div className="card side-card">
        <h3>Your offer</h3>
        <p className="offer-line">
          {myPendingOffer.priceAuec != null ? (
            <strong className="num">{formatAuec(myPendingOffer.priceAuec)}</strong>
          ) : (
            <strong>No price given</strong>
          )}
          <span className="dim"> · sent {timeAgo(new Date(myPendingOffer.createdAt))}</span>
        </p>
        {myPendingOffer.message && <p className="offer-msg">“{myPendingOffer.message}”</p>}
        <p className="hint">Waiting for a response.</p>
        <button className="btn-ghost" disabled={busy} onClick={() => void withdraw()}>
          Withdraw offer
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  return (
    <form className="card side-card" onSubmit={(e) => void submit(e)}>
      <h3>{listingType === 'buy' ? 'Offer to sell' : 'Make an offer'}</h3>
      <label>
        {listingType === 'buy' ? 'Your asking price (aUEC)' : 'Your bid (aUEC)'}
        <input
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="optional if you write a message"
        />
      </label>
      <label>
        Message
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Barter terms, meetup point, timing…"
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn-accent" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send offer'}
      </button>
    </form>
  );
}
