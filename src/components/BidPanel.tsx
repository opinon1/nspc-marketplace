'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { placeBid } from '@/app/actions';
import { formatAuec } from '@/lib/format';

/**
 * Bid box shown to non-owners on an open auction listing.
 * WTS auction: highest bid wins. WTB reverse auction: lowest ask wins.
 */
export default function BidPanel({
  listingId,
  topBid,
  myTopBid,
  reverse,
}: {
  listingId: string;
  topBid: number | null;
  myTopBid: number | null;
  reverse: boolean;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const leading =
    topBid != null && myTopBid != null && (reverse ? myTopBid <= topBid : myTopBid >= topBid);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const value = Number(amount.replace(/[,\s]/g, ''));
    if (!Number.isInteger(value) || value < 1) {
      setError('Enter a whole aUEC amount.');
      return;
    }
    setBusy(true);
    const result = await placeBid(listingId, value);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setAmount('');
    router.refresh();
  };

  return (
    <form className="card side-card auction" onSubmit={(e) => void submit(e)}>
      <h3>{reverse ? 'Reverse auction' : 'Auction'}</h3>
      <p className="offer-line">
        {topBid != null ? (
          <>
            {reverse ? 'Lowest ask: ' : 'Top bid: '}
            <strong className="num">{formatAuec(topBid)}</strong>
          </>
        ) : (
          <span className="dim">
            {reverse ? 'No asks yet — name your price.' : 'No bids yet — start it off.'}
          </span>
        )}
      </p>
      {leading && (
        <p className="hint ok">{reverse ? 'You have the lowest ask.' : 'You’re the top bidder.'}</p>
      )}
      <label>
        {reverse ? 'Your asking price (aUEC)' : 'Your bid (aUEC)'}
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={
            topBid != null
              ? `${reverse ? 'less' : 'more'} than ${topBid.toLocaleString('en-US')}`
              : 'e.g. 500000'
          }
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn-accent" type="submit" disabled={busy}>
        {busy ? 'Sending…' : reverse ? 'Place ask' : 'Place bid'}
      </button>
      {reverse && (
        <p className="hint">Lowest offer to supply wins — undercut to take the lead.</p>
      )}
    </form>
  );
}
