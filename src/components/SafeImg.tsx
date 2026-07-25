'use client';

import { useState, type ImgHTMLAttributes } from 'react';

/** <img> that removes itself (or its wrapper via hidden attr) when the URL is dead. */
export default function SafeImg(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [dead, setDead] = useState(false);
  if (dead) {
    return null;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={props.alt ?? ''} onError={() => setDead(true)} />;
}
