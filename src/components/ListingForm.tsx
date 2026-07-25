'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { createListing, updateListing, type ListingInput } from '@/app/actions';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  ORE_TYPES,
  SUBTYPES,
  type Category,
  type Listing,
  type ListingType,
  type OreType,
} from '@/db/schema';

const MAX_IMAGES = 6;

export default function ListingForm({ initial }: { initial?: Listing }) {
  const router = useRouter();
  const isEdit = !!initial;

  const [type, setType] = useState<ListingType>(initial?.type ?? 'sell');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'commodity');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(initial?.priceAuec != null ? String(initial.priceAuec) : '');
  const [barter, setBarter] = useState(initial?.acceptsBarter ?? '');
  const [quantity, setQuantity] = useState(initial?.quantity ?? '');
  const [imageUrls, setImageUrls] = useState<string[]>(
    initial?.imageUrls.length ? initial.imageUrls : [''],
  );
  const [biddingEnabled, setBiddingEnabled] = useState(initial?.biddingEnabled ?? false);
  const [subtype, setSubtype] = useState(initial?.subtype ?? '');
  const [oreType, setOreType] = useState<OreType | ''>(initial?.oreType ?? '');
  const [refined, setRefined] = useState(initial?.refined ?? false);
  const [amountScu, setAmountScu] = useState(
    initial?.amountCscu != null ? String(initial.amountCscu / 100) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setImage = (i: number, value: string) => {
    setImageUrls((urls) => urls.map((u, j) => (j === i ? value : u)));
  };
  const removeImage = (i: number) => {
    setImageUrls((urls) => (urls.length === 1 ? [''] : urls.filter((_, j) => j !== i)));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const priceAuec = price.trim() === '' ? null : Number(price.replace(/[,\s]/g, ''));
    if (priceAuec != null && (!Number.isInteger(priceAuec) || priceAuec < 0)) {
      setError('Price must be a whole non-negative number.');
      return;
    }
    if (priceAuec == null && barter.trim() === '') {
      setError('Set an aUEC price, barter terms, or both.');
      return;
    }

    const isOre = category === 'ore';
    if (isOre && !oreType) {
      setError('Pick which ore it is.');
      return;
    }
    let amountCscu: number | null = null;
    if (isOre && amountScu.trim() !== '') {
      const scu = Number(amountScu.replace(/[,\s]/g, ''));
      amountCscu = Math.round(scu * 100);
      if (!Number.isFinite(scu) || amountCscu < 1) {
        setError('Amount must be a positive number of SCU (0.01 minimum).');
        return;
      }
    }

    const input: ListingInput = {
      type,
      title: title.trim(),
      description: description.trim(),
      category,
      priceAuec,
      acceptsBarter: barter.trim() || null,
      quantity: quantity.trim() || null,
      imageUrls: imageUrls.map((u) => u.trim()).filter(Boolean),
      biddingEnabled,
      subtype: SUBTYPES[category] && subtype ? subtype : null,
      oreType: isOre && oreType ? oreType : null,
      refined: isOre ? refined : null,
      amountCscu,
    };

    setSaving(true);
    const result = isEdit ? await updateListing(initial.id, input) : await createListing(input);
    if (!result.ok) {
      setError(result.error);
      setSaving(false);
      return;
    }
    router.push(`/listings/${result.id}`);
    router.refresh();
  };

  const buying = type === 'buy';

  return (
    <form className="card form" onSubmit={(e) => void submit(e)}>
      <div className="tabs type-tabs">
        <button
          type="button"
          className={!buying ? 'active' : ''}
          onClick={() => setType('sell')}
        >
          Looking to sell
        </button>
        <button
          type="button"
          className={buying ? 'active' : ''}
          onClick={() => setType('buy')}
        >
          Looking to buy
        </button>
      </div>

      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g. Refined quantanium, 32 SCU"
        />
      </label>

      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>

      {SUBTYPES[category] && (
        <label>
          Type
          <select value={subtype} onChange={(e) => setSubtype(e.target.value)}>
            <option value="">pick one… (optional)</option>
            {SUBTYPES[category]!.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}

      {category === 'ore' && (
        <div className="form-row ore-fields">
          <label>
            Ore
            <select value={oreType} onChange={(e) => setOreType(e.target.value as OreType | '')}>
              <option value="">pick one…</option>
              {ORE_TYPES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
          <label>
            State
            <select
              value={refined ? 'refined' : 'raw'}
              onChange={(e) => setRefined(e.target.value === 'refined')}
            >
              <option value="raw">raw</option>
              <option value="refined">refined</option>
            </select>
          </label>
        </div>
      )}

      <div className="form-row">
        <label>
          {buying ? 'Budget (aUEC) — optional' : 'Price (aUEC) — optional'}
          <input
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 1250000"
          />
        </label>
        {category === 'ore' ? (
          <label>
            Amount (SCU) — sub-SCU OK
            <input
              inputMode="decimal"
              value={amountScu}
              onChange={(e) => setAmountScu(e.target.value)}
              placeholder="e.g. 12.75"
            />
          </label>
        ) : (
          <label>
            Quantity — optional
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={100}
              placeholder="e.g. 4 units"
            />
          </label>
        )}
      </div>

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={biddingEnabled}
          onChange={(e) => setBiddingEnabled(e.target.checked)}
        />
        <span>
          {buying
            ? 'Run as reverse auction — members publicly offer to supply, lowest ask wins. You can remove asks and accept whenever you like.'
            : 'Run as auction — members bid publicly, highest bid wins. You can remove bids and accept whenever you like.'}
        </span>
      </label>

      <label>
        {buying ? 'Can offer barter — optional' : 'Accepts barter — optional'}
        <input
          value={barter}
          onChange={(e) => setBarter(e.target.value)}
          maxLength={500}
          placeholder="e.g. quantanium, laranite, gear"
        />
      </label>

      <div className="image-list">
        <span className="field-label">Images — optional, up to {MAX_IMAGES} URLs</span>
        {imageUrls.map((url, i) => (
          <div key={i} className="image-row">
            <input
              type="url"
              value={url}
              onChange={(e) => setImage(i, e.target.value)}
              maxLength={500}
              placeholder="https://…"
            />
            <button
              type="button"
              className="btn-ghost small"
              onClick={() => removeImage(i)}
              aria-label="Remove image"
            >
              ✕
            </button>
          </div>
        ))}
        {imageUrls.length < MAX_IMAGES && (
          <button
            type="button"
            className="btn-ghost small self-start"
            onClick={() => setImageUrls((urls) => [...urls, ''])}
          >
            + Add image
          </button>
        )}
      </div>

      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={5000}
          rows={6}
          placeholder="Condition, location, how you want to trade…"
        />
      </label>

      {error && <p className="error">{error}</p>}

      <button className="btn-accent" type="submit" disabled={saving}>
        {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Post listing'}
      </button>
      {!isEdit && <p className="hint">Listings stay up for 30 days — you can renew anytime.</p>}
    </form>
  );
}
