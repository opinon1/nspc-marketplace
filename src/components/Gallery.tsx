'use client';

import { useState } from 'react';
import SafeImg from '@/components/SafeImg';

export default function Gallery({ urls, alt }: { urls: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  if (urls.length === 0) {
    return null;
  }
  return (
    <div className="gallery">
      <SafeImg className="gallery-main" src={urls[index]} alt={alt} />
      {urls.length > 1 && (
        <div className="gallery-thumbs">
          {urls.map((u, i) => (
            <button
              key={`${u}-${i}`}
              className={i === index ? 'active' : ''}
              onClick={() => setIndex(i)}
              aria-label={`Image ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
