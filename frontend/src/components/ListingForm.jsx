import { useState } from 'react';
import { getApiError } from '../services/api.js';
import { listingService } from '../services/listing.service.js';
import { CATEGORIES } from '../utils/constants.js';

const INITIAL_FORM = {
  title: '',
  category: 'electronics',
  price: '',
  location: '',
  description: '',
};

const ListingForm = ({ onCreated }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const listing = await listingService.create({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        price: Number(form.price) || 0,
      });
      setForm(INITIAL_FORM);
      onCreated?.(listing);
    } catch (err) {
      setError(getApiError(err, 'Could not post the listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <div>
        <label className="label" htmlFor="listing-title">
          Title
        </label>
        <input
          id="listing-title"
          className="input"
          placeholder="e.g. MacBook Air M2 — 256GB"
          maxLength={120}
          value={form.title}
          onChange={update('title')}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="listing-category">
            Category
          </label>
          <select
            id="listing-category"
            className="input"
            value={form.category}
            onChange={update('category')}
          >
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value} className="bg-zinc-900">
                {category.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="listing-price">
            Price (USD)
          </label>
          <input
            id="listing-price"
            className="input"
            type="number"
            min="0"
            step="1"
            placeholder="0 for free"
            value={form.price}
            onChange={update('price')}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="listing-location">
          Location
        </label>
        <input
          id="listing-location"
          className="input"
          placeholder="e.g. Lahore"
          maxLength={100}
          value={form.location}
          onChange={update('location')}
        />
      </div>

      <div>
        <label className="label" htmlFor="listing-description">
          Description
        </label>
        <textarea
          id="listing-description"
          className="input min-h-28 resize-y"
          placeholder="Condition, details, how buyers can reach you..."
          maxLength={2000}
          value={form.description}
          onChange={update('description')}
        />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Posting...' : 'Post listing'}
      </button>
    </form>
  );
};

export default ListingForm;
