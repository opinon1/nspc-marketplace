'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CATEGORIES, CATEGORY_LABELS, ORE_TYPES, SUBTYPES } from '@/db/schema';

const SORT_OPTIONS = [
  { value: '', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low → high' },
  { value: 'price_desc', label: 'Price: high → low' },
  { value: 'unit_price', label: 'aUEC/SCU: low → high' },
  { value: 'ending', label: 'Ending soon' },
] as const;

export default function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? '';
  const oreType = searchParams.get('ore') ?? '';
  const oreState = searchParams.get('state') ?? '';
  const subtype = searchParams.get('sub') ?? '';
  const subtypes = SUBTYPES[category as keyof typeof SUBTYPES];
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('min') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max') ?? '');

  const setParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    router.replace(`${pathname}${params.size ? `?${params}` : ''}`);
  };

  // Debounce free-text inputs into the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      const updates: Record<string, string> = {};
      if (query !== (searchParams.get('q') ?? '')) updates.q = query;
      if (minPrice !== (searchParams.get('min') ?? '')) updates.min = minPrice;
      if (maxPrice !== (searchParams.get('max') ?? '')) updates.max = maxPrice;
      if (Object.keys(updates).length) setParams(updates);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, minPrice, maxPrice]);

  const type = searchParams.get('type') ?? 'sell';

  return (
    <div className="filters">
      <div className="filters-row">
        <div className="tabs type-tabs">
          <button className={type === 'sell' ? 'active' : ''} onClick={() => setParams({ type: '' })}>
            For sale
          </button>
          <button className={type === 'buy' ? 'active' : ''} onClick={() => setParams({ type: 'buy' })}>
            Wanted
          </button>
        </div>
        <input
          type="search"
          placeholder="Search listings…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="sort-select"
          value={sort}
          onChange={(e) => setParams({ sort: e.target.value })}
          aria-label="Sort"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="filters-row">
        <div className="tabs">
          <button
            className={category === '' ? 'active' : ''}
            onClick={() => setParams({ category: '', ore: '', state: '', sub: '' })}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={category === c ? 'active' : ''}
              onClick={() =>
                setParams(
                  c === 'ore' ? { category: c, sub: '' } : { category: c, ore: '', state: '', sub: '' },
                )
              }
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        <div className="price-range">
          <input
            inputMode="numeric"
            placeholder="Min aUEC"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/[^\d]/g, ''))}
          />
          <span className="dim">–</span>
          <input
            inputMode="numeric"
            placeholder="Max aUEC"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </div>
      {subtypes && (
        <div className="filters-row ore-filters">
          <span className="field-label">type</span>
          <select
            value={subtype}
            onChange={(e) => setParams({ sub: e.target.value })}
            aria-label="Subtype"
          >
            <option value="">any type</option>
            {subtypes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
      {category === 'ore' && (
        <div className="filters-row ore-filters">
          <span className="field-label">ore</span>
          <select
            value={oreType}
            onChange={(e) => setParams({ ore: e.target.value })}
            aria-label="Ore type"
          >
            <option value="">any ore</option>
            {ORE_TYPES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <div className="tabs">
            {(['', 'raw', 'refined'] as const).map((s) => (
              <button
                key={s || 'any'}
                className={oreState === s ? 'active' : ''}
                onClick={() => setParams({ state: s })}
              >
                {s === '' ? 'any state' : s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
