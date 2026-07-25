export function formatAuec(n: number): string {
  return `${n.toLocaleString('en-US')} aUEC`;
}

export function formatPrice(listing: {
  priceAuec: number | null;
  acceptsBarter: string | null;
  type?: 'sell' | 'buy';
}): string {
  const buying = listing.type === 'buy';
  if (listing.priceAuec != null) {
    const price = formatAuec(listing.priceAuec);
    const barter = listing.acceptsBarter ? ' or barter' : '';
    return buying ? `Paying ${price}${barter}` : `${price}${barter}`;
  }
  if (listing.acceptsBarter) {
    return buying ? 'Offering barter' : 'Barter';
  }
  return '—';
}

/** 1250000 → "1.25M", 32000 → "32K" — for dense stat rows. */
export function compactAuec(n: number): string {
  if (n >= 1_000_000_000) return `${trimZeros((n / 1_000_000_000).toFixed(2))}B`;
  if (n >= 1_000_000) return `${trimZeros((n / 1_000_000).toFixed(2))}M`;
  if (n >= 1_000) return `${trimZeros((n / 1_000).toFixed(1))}K`;
  return String(n);
}

function trimZeros(s: string): string {
  return s.replace(/\.?0+$/, '');
}

/** 3250 cSCU → "32.5 SCU"; 50 → "0.5 SCU". */
export function formatScu(cscu: number): string {
  const scu = cscu / 100;
  return `${Number.isInteger(scu) ? scu : scu.toFixed(2).replace(/0$/, '')} SCU`;
}

/** aUEC per SCU for an ore lot, or null if not computable. */
export function unitPrice(priceAuec: number | null, amountCscu: number | null): number | null {
  if (priceAuec == null || !amountCscu) {
    return null;
  }
  return Math.round((priceAuec * 100) / amountCscu);
}

export function timeLeft(expiresAt: Date): string {
  const ms = expiresAt.getTime() - Date.now();
  if (ms <= 0) return 'expired';
  const days = Math.floor(ms / 86_400_000);
  if (days >= 2) return `${days}d left`;
  const hours = Math.floor(ms / 3_600_000);
  if (hours >= 1) return `${hours}h left`;
  return 'ending soon';
}

export function timeAgo(date: Date): string {
  const ms = Date.now() - date.getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString('en-US');
}
