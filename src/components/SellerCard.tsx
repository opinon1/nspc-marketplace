'use client';

import { useState } from 'react';
import { avatarUrl } from '@/lib/format';

export default function SellerCard({
  sellerId,
  sellerName,
  sellerAvatar,
  listedAt,
  type,
}: {
  sellerId: string;
  sellerName: string;
  sellerAvatar: string | null;
  listedAt: string;
  type: 'sell' | 'buy';
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(sellerName);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="card seller-card">
      <h3>{type === 'buy' ? 'Buyer' : 'Seller'}</h3>
      <div className="seller-row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarUrl(sellerId, sellerAvatar)} alt="" className="avatar" />
        <span>{sellerName}</span>
      </div>
      <button className="btn-accent" onClick={() => void copy()}>
        {copied ? 'Copied!' : 'Copy Discord name'}
      </button>
      <p className="hint">DM them on Discord or meet in-game to trade.</p>
      <p className="hint">Listed {listedAt}</p>
    </div>
  );
}
