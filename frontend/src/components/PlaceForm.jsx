import { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { getApiError } from '../services/api.js';
import { placeService } from '../services/place.service.js';
import { PLACE_CATEGORIES, PRICE_LABELS } from '../utils/constants.js';

const INITIAL_FORM = {
  name: '',
  category: 'food',
  priceLevel: 1,
  address: '',
  tags: '',
  phone: '',
  description: '',
};

const PlaceForm = ({ coords, onCreated }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter a place name (at least 2 characters).');
      return;
    }
    if (!coords) {
      setError('Please drop a pin on the map or tap “Use my location” first.');
      return;
    }

    setSubmitting(true);
    try {
      const place = await placeService.create({
        name: form.name.trim(),
        category: form.category,
        priceLevel: Number(form.priceLevel),
        description: form.description.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        lat: coords.lat,
        lng: coords.lng,
      });
      onCreated?.(place);
    } catch (err) {
      setError(getApiError(err, 'Could not add this place.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <div>
        <label className="label" htmlFor="place-name">
          Place name
        </label>
        <input
          id="place-name"
          className="input"
          placeholder="e.g. Bhatti Shappata Role"
          maxLength={120}
          value={form.name}
          onChange={update('name')}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="place-category">
            Category
          </label>
          <select
            id="place-category"
            className="input"
            value={form.category}
            onChange={update('category')}
          >
            {PLACE_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value} className="bg-zinc-900">
                {category.emoji} {category.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="place-address">
            Address <span className="font-normal text-zinc-500 normal-case">(optional)</span>
          </label>
          <input
            id="place-address"
            className="input"
            placeholder="e.g. Main Boulevard, Gulberg"
            maxLength={200}
            value={form.address}
            onChange={update('address')}
          />
        </div>
      </div>

      <div>
        <span className="label">Price level</span>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Price level">
          {[1, 2, 3, 4].map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={Number(form.priceLevel) === level}
              onClick={() => setForm((prev) => ({ ...prev, priceLevel: level }))}
              className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition ${
                Number(form.priceLevel) === level
                  ? 'border-lime-300/60 bg-lime-300/15 text-lime-200'
                  : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
              }`}
            >
              {'$'.repeat(level)}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          {PRICE_LABELS[Number(form.priceLevel)] ?? PRICE_LABELS[1]} — $ is a street stall, $$$$ is a
          luxury spot.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="place-tags">
          Search keywords <span className="font-normal text-zinc-500 normal-case">(optional)</span>
        </label>
        <input
          id="place-tags"
          className="input"
          placeholder="shappata, role, street food, chai"
          value={form.tags}
          onChange={update('tags')}
        />
        <p className="mt-1.5 text-xs text-zinc-500">
          Comma-separated. These help people find this place — add the dishes or services it is
          famous for.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="place-phone">
            Phone <span className="font-normal text-zinc-500 normal-case">(optional)</span>
          </label>
          <input
            id="place-phone"
            className="input"
            placeholder="e.g. 0300 1234567"
            maxLength={30}
            value={form.phone}
            onChange={update('phone')}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="place-description">
          Description <span className="font-normal text-zinc-500 normal-case">(optional)</span>
        </label>
        <textarea
          id="place-description"
          className="input min-h-28 resize-y"
          placeholder="What do they sell? When are they open? What should people order?"
          maxLength={2000}
          value={form.description}
          onChange={update('description')}
        />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto sm:min-w-44">
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Adding place…
          </>
        ) : (
          <>
            <Plus size={16} aria-hidden="true" /> Add place
          </>
        )}
      </button>
    </form>
  );
};

export default PlaceForm;
