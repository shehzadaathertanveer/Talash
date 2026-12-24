import { useState } from 'react';
import { Star } from 'lucide-react';

const STARS = [0, 1, 2, 3, 4];

// Read-only fractional star display (e.g. 4.5)
export const Stars = ({ value = 0, size = 14, className = '' }) => {
  const percent = Math.max(0, Math.min(100, (Number(value) / 5) * 100));

  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      role="img"
      aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}
    >
      <span className="flex gap-0.5 text-ink/15">
        {STARS.map((star) => (
          <Star key={star} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />
        ))}
      </span>
      <span
        className="absolute inset-0 flex gap-0.5 overflow-hidden text-ochre"
        style={{ width: `${percent}%` }}
        aria-hidden="true"
      >
        {STARS.map((star) => (
          <Star key={star} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />
        ))}
      </span>
    </span>
  );
};

// Interactive 1–5 star picker used in the review form
export const StarPicker = ({ value = 0, onChange, size = 28 }) => {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;

  return (
    <div
      className="flex items-center gap-1"
      role="radiogroup"
      aria-label="Your rating"
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onFocus={() => setHovered(star)}
          onBlur={() => setHovered(0)}
          className={`cursor-pointer rounded-md p-0.5 transition ${
            star <= active ? 'scale-105 text-ochre' : 'text-ink/20 hover:text-ink/40'
          }`}
        >
          <Star size={size} fill={star <= active ? 'currentColor' : 'none'} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  );
};
