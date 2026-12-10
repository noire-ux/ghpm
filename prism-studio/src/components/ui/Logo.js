'use client';

import { useId } from 'react';

/** Lambang prisma: cahaya putih masuk, terurai menjadi spektrum. */
export function PrismMark({ size = 30, dark = false }) {
  const id = useId().replace(/:/g, '');
  const stroke = dark ? '#101012' : '#f4f4f5';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8ad8" />
          <stop offset="0.35" stopColor="#8f8cff" />
          <stop offset="0.65" stopColor="#59d8ff" />
          <stop offset="1" stopColor="#80ffc0" />
        </linearGradient>
      </defs>
      <path d="M20 5 35 33H5z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <path d="M2 24 13 21" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <path d="M26 21l12-5" stroke="#ff8ad8" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 24l11 0" stroke="#8f8cff" strokeWidth="2" strokeLinecap="round" />
      <path d="M26.5 27l11 5" stroke="#59d8ff" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 14 26 27H14z" fill={`url(#g${id})`} opacity="0.35" />
    </svg>
  );
}

export default function Logo({ size = 30, tagline = 'GITHUB STUDIO' }) {
  return (
    <span className="logo">
      <PrismMark size={size} />
      <span className="word">
        PRISM STUDIO
        {tagline && <small>{tagline}</small>}
      </span>
    </span>
  );
}
