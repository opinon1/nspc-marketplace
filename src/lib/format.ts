export function formatPrice(listing: {
  priceAuec: number | null;
  acceptsBarter: string | null;
  type?: 'sell' | 'buy';
}): string {
  const buying = listing.type === 'buy';
  if (listing.priceAuec != null) {
    const price = `${listing.priceAuec.toLocaleString('en-US')} aUEC`;
    const barter = listing.acceptsBarter ? ' or barter' : '';
    return buying ? `Paying ${price}${barter}` : `${price}${barter}`;
  }
  if (listing.acceptsBarter) {
    return buying ? 'Offering barter' : 'Barter';
  }
  return '—';
}

export function avatarUrl(userId: string, avatar: string | null): string {
  if (!avatar) {
    return `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(userId) >> 22n) % 6}.png`;
  }
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=64`;
}
