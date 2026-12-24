import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategory } from '../utils/constants.js';
import { formatDistance, formatPriceLevel } from '../utils/format.js';
import { Stars } from './StarRating.jsx';

const PlaceCard = ({ place, selected = false, onSelect, onShowOnMap }) => {
  const category = getCategory(place.category);
  const hasReviews = place.reviewCount > 0;

  const showOnMap = (event) => {
    event.stopPropagation();
    (onShowOnMap ?? onSelect)?.(place);
  };

  return (
    <article
      className={`group relative rounded-2xl border p-4 transition duration-200 sm:p-5 ${
        selected
          ? 'border-lime-300/60 bg-lime-300/[0.06] ring-1 ring-lime-300/30'
          : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]'
      }`}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={showOnMap}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border text-xl transition active:scale-95 sm:h-12 sm:w-12 sm:text-2xl ${category.badge}`}
          aria-label={`Show ${place.name} on the map`}
          title="Show on map"
        >
          <span aria-hidden="true">{category.emoji}</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelect?.(place)}
              className="min-w-0 text-left"
              title="Highlight on map"
            >
              <h3 className="truncate font-display text-[15px] font-semibold text-zinc-50 transition group-hover:text-lime-200 sm:text-base">
                {place.name}
              </h3>
            </button>
            {place.distanceKm != null && (
              <span className="shrink-0 rounded-full border border-lime-300/20 bg-lime-300/10 px-2.5 py-1 text-[11px] font-semibold text-lime-200 sm:text-xs">
                {formatDistance(place.distanceKm)}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-400 sm:text-xs">
            {hasReviews ? (
              <>
                <Stars value={place.rating} size={13} />
                <span className="font-semibold text-amber-300">{Number(place.rating).toFixed(1)}</span>
                <span>
                  ({place.reviewCount} {place.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </>
            ) : (
              <span className="text-zinc-500">No reviews yet — be the first</span>
            )}
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span>{category.short}</span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-zinc-300">{formatPriceLevel(place.priceLevel)}</span>
          </div>

          {place.address ? (
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-zinc-400">
              <MapPin size={13} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden="true" />
              <span className="line-clamp-1">{place.address}</span>
            </p>
          ) : null}

          {place.description ? (
            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-zinc-400 sm:text-sm">
              {place.description}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(place.tags ?? []).slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/5 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-400 sm:text-[11px]"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={showOnMap}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                <MapPin size={13} aria-hidden="true" /> Map
              </button>
              <Link
                to={`/places/${place._id}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-lime-300 transition hover:bg-lime-300/10 hover:text-lime-200"
              >
                Details <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export default PlaceCard;
