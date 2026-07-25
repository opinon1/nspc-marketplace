'use client';

import Link from 'next/link';
import { useState } from 'react';
import Avatar from '@/components/Avatar';
import RatingStars from '@/components/RatingStars';

export default function SellerCard({
  sellerId,
  sellerName,
  listedAt,
  type,
  ratingAverage,
  ratingCount,
}: {
  sellerId: string;
  sellerName: string;
  listedAt: string;
  type: 'sell' | 'buy';
  ratingAverage: number | null;
  ratingCount: number;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(sellerName);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="card side-card">
      <h3>{type === 'buy' ? 'Buyer' : 'Seller'}</h3>
      <Link href={`/users/${sellerId}`} className="seller-row">
        <Avatar id={sellerId} name={sellerName} />
        <span className="seller-name">
          {sellerName}
          <RatingStars value={ratingAverage} count={ratingCount} />
        </span>
      </Link>
      <button className="btn-ghost" onClick={() => void copy()}>
        {copied ? 'Copied!' : 'Copy member name'}
      </button>
      <p className="hint">Make an offer here, then settle in-game or on Discord.</p>
      <p className="hint">Listed {listedAt}</p>
    </div>
  );
}
