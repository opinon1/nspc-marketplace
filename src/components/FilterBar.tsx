'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CATEGORIES } from '@/db/schema';

export default function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.replace(`${pathname}${params.size ? `?${params}` : ''}`);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (query !== (searchParams.get('q') ?? '')) {
        setParam('q', query);
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const type = searchParams.get('type') ?? 'sell';

  return (
    <div className="filters">
      <div className="tabs type-tabs">
        <button className={type === 'sell' ? 'active' : ''} onClick={() => setParam('type', '')}>
          For sale
        </button>
        <button className={type === 'buy' ? 'active' : ''} onClick={() => setParam('type', 'buy')}>
          Wanted
        </button>
      </div>
      <div className="tabs">
        <button className={category === '' ? 'active' : ''} onClick={() => setParam('category', '')}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={category === c ? 'active' : ''}
            onClick={() => setParam('category', c)}
          >
            {c}
          </button>
        ))}
      </div>
      <input
        type="search"
        placeholder="Search listings…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </div>
  );
}
