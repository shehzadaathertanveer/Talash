import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategory } from '../utils/constants.js';
import { formatDistance, formatPriceLevel } from '../utils/format.js';
import CategoryIcon from './CategoryIcon.jsx';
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
      className={`group relative rounded-xl border-[1.5px] p-4 transition duration-200 sm:p-5 ${
        selected
          ? 'border-ink bg-cream shadow-[4px_4px_0_0_var(--color-vermilion)]'
          : 'border-ink/15 bg-cream hover:border-ink/50 hover:shadow-[3px_3px_0_0_rgb(27_23_18_/_0.2)]'
      }`}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={showOnMap}
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg border-[1.5px] transition active:scale-95 sm:h-12 sm:w-12"
          style={{
            color: category.pin,
            borderColor: `${category.pin}55`,
            backgroundColor: `${category.pin}12`,
          }}
          aria-label={`Show ${place.name} on the map`}
          title="Show on map"
        >
          <CategoryIcon category={category.value} size={20} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelect?.(place)}
              className="min-w-0 cursor-pointer text-left"
              title="Highlight on map"
            >
              <h3 className="truncate font-display text-[16px] leading-snug font-bold text-ink transition group-hover:text-vermilion-dark sm:text-[17px]">
                {place.name}
              </h3>
            </button>
            {place.distanceKm != null && (
              <span className="shrink-0 rounded border border-ink/20 bg-paper px-2 py-0.5 font-mono text-[10.5px] font-medium tracking-wide text-ink-soft">
                {formatDistance(place.distanceKm)}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-soft sm:text-xs">
            {hasReviews ? (
              <>
                <Stars value={place.rating} size={13} />
                <span className="font-semibold text-ochre">{Number(place.rating).toFixed(1)}</span>
                <span>
                  ({place.reviewCount} {place.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </>
            ) : (
              <span className="text-ink-mute">No reviews yet — be the first</span>
            )}
            <span className="text-ink/25" aria-hidden="true">
              /
            </span>
            <span>{category.short}</span>
            <span className="text-ink/25" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-ink">{formatPriceLevel(place.priceLevel)}</span>
            {place.source === 'osm' && (
              <>
                <span className="text-ink/25" aria-hidden="true">
                  /
                </span>
                <span className="font-mono text-[9.5px] tracking-[0.12em] text-teal uppercase">
                  OSM
                </span>
              </>
            )}
          </div>

          {place.address ? (
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
              <MapPin size={13} className="mt-0.5 shrink-0 text-ink-mute" aria-hidden="true" />
              <span className="line-clamp-1">{place.address}</span>
            </p>
          ) : null}

          {place.description ? (
            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-soft sm:text-sm">
              {place.description}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(place.tags ?? []).slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-ink/10 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink-mute"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={showOnMap}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-sand hover:text-ink"
              >
                <MapPin size={13} aria-hidden="true" /> Map
              </button>
              <Link
                to={`/places/${place._id}`}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-vermilion-dark transition hover:bg-vermilion/10 hover:text-ink"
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
