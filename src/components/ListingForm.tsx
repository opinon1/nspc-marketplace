'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { createListing, updateListing, type ListingInput } from '@/app/actions';
import { CATEGORIES, type Category, type Listing } from '@/db/schema';

export default function ListingForm({ initial }: { initial?: Listing }) {
  const router = useRouter();
  const isEdit = !!initial;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'ship');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(initial?.priceAuec != null ? String(initial.priceAuec) : '');
  const [barter, setBarter] = useState(initial?.acceptsBarter ?? '');
  const [quantity, setQuantity] = useState(initial?.quantity ?? '');
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

    const input: ListingInput = {
      title: title.trim(),
      description: description.trim(),
      category,
      priceAuec,
      acceptsBarter: barter.trim() || null,
      quantity: quantity.trim() || null,
      imageUrl: imageUrl.trim() || null,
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

  return (
    <form className="card form" onSubmit={(e) => void submit(e)}>
      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g. Mercury Star Runner (grey market)"
        />
      </label>

      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <div className="form-row">
        <label>
          Price (aUEC) — optional
          <input
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 1250000"
          />
        </label>
        <label>
          Quantity — optional
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            maxLength={100}
            placeholder="e.g. 32 SCU"
          />
        </label>
      </div>

      <label>
        Accepts barter — optional
        <input
          value={barter}
          onChange={(e) => setBarter(e.target.value)}
          maxLength={500}
          placeholder="e.g. quantanium, ship trades, laranite"
        />
      </label>

      <label>
        Image URL — optional
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          maxLength={500}
          placeholder="https://…"
        />
      </label>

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
    </form>
  );
}
