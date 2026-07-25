'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { rateTrade } from '@/app/actions';
import type { Rating } from '@/db/schema';

/** Post-trade rating box for the buyer/seller of a sold listing. */
export default function RateForm({
  listingId,
  counterpartyName,
  existing,
}: {
  listingId: string;
  counterpartyName: string;
  existing: Rating | null;
}) {
  const router = useRouter();
  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setError('Pick a star rating.');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await rateTrade(listingId, { stars, comment: comment.trim() });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  };

  return (
    <form className="card side-card" onSubmit={(e) => void submit(e)}>
      <h3>Rate this trade</h3>
      <p className="hint">How did the trade with {counterpartyName} go?</p>
      <div className="star-input" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i} star${i === 1 ? '' : 's'}`}
            className={i <= (hover || stars) ? 'lit' : ''}
            onMouseEnter={() => setHover(i)}
            onClick={() => setStars(i)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
              <path
                d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"
                fill={i <= (hover || stars) ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        maxLength={1000}
        placeholder="Optional comment…"
      />
      {error && <p className="error">{error}</p>}
      <button className="btn-accent" type="submit" disabled={busy}>
        {busy ? 'Saving…' : saved || existing ? 'Update rating' : 'Submit rating'}
      </button>
      {(saved || existing) && !error && <p className="hint">Rating saved.</p>}
    </form>
  );
}
