'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteListing, renewListing, setListingStatus } from '@/app/actions';
import type { ListingStatus, ListingType } from '@/db/schema';

export default function ManagePanel({
  id,
  status,
  type,
  expired,
}: {
  id: string;
  status: ListingStatus;
  type: ListingType;
  expired: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setError(null);
    const result = await fn();
    if (!result.ok) {
      setError(result.error ?? 'Something went wrong');
      setBusy(false);
      return false;
    }
    setBusy(false);
    return true;
  };

  const changeStatus = async (next: ListingStatus) => {
    if (await run(() => setListingStatus(id, next))) {
      router.refresh();
    }
  };

  const renew = async () => {
    if (await run(() => renewListing(id))) {
      router.refresh();
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this listing permanently?')) return;
    if (await run(() => deleteListing(id))) {
      router.push('/');
    }
  };

  return (
    <div className="card manage-card">
      <h3>Manage</h3>
      {status === 'open' && expired && (
        <button disabled={busy} onClick={() => void renew()}>
          Renew for 30 days
        </button>
      )}
      {status === 'open' ? (
        <>
          {!expired && (
            <button disabled={busy} onClick={() => void renew()}>
              Extend 30 days
            </button>
          )}
          <button disabled={busy} onClick={() => void changeStatus('sold')}>
            {type === 'buy' ? 'Mark fulfilled' : 'Mark sold'}
          </button>
          <button disabled={busy} onClick={() => void changeStatus('cancelled')}>
            Cancel
          </button>
        </>
      ) : (
        <button disabled={busy} onClick={() => void changeStatus('open')}>
          Reopen
        </button>
      )}
      <Link href={`/listings/${id}/edit`}>Edit</Link>
      <button className="btn-danger" disabled={busy} onClick={() => void remove()}>
        Delete
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
