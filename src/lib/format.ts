export function formatPrice(listing: {
  priceAuec: number | null;
  acceptsBarter: string | null;
}): string {
  const parts: string[] = [];
  if (listing.priceAuec != null) {
    parts.push(`${listing.priceAuec.toLocaleString('en-US')} aUEC`);
  }
  if (listing.acceptsBarter) {
    parts.push(listing.priceAuec != null ? 'or barter' : 'Barter');
  }
  return parts.join(' ') || '—';
}

export function avatarUrl(userId: string, avatar: string | null): string {
  if (!avatar) {
    return `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(userId) >> 22n) % 6}.png`;
  }
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=64`;
}
