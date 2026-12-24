import { getCategory } from '../utils/constants.js';
import { formatPrice, initials, timeAgo } from '../utils/format.js';
import { PinIcon } from './Icons.jsx';

const ListingCard = ({ listing, showOwner = true }) => {
  const category = getCategory(listing.category);
  const ownerName = listing.owner?.name ?? 'TALASH user';

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-lime-300/30 hover:bg-white/[0.05] hover:shadow-2xl hover:shadow-lime-300/5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${category.badge}`}
        >
          <span aria-hidden="true">{category.emoji}</span>
          {category.label}
        </span>
        <span className="font-display text-lg font-bold whitespace-nowrap text-lime-200">
          {formatPrice(listing.price)}
        </span>
      </div>

      <h3 className="font-display text-base leading-snug font-semibold text-zinc-50 transition group-hover:text-lime-200">
        {listing.title}
      </h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-zinc-400">
        {listing.description}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/5 pt-4 text-xs text-zinc-500">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <PinIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{listing.location || 'Location not specified'}</span>
        </span>
        <span className="shrink-0">{timeAgo(listing.createdAt)}</span>
      </div>

      {showOwner && (
        <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-lime-300/15 text-[10px] font-bold text-lime-200">
            {initials(ownerName)}
          </span>
          {ownerName}
        </div>
      )}
    </article>
  );
};

export default ListingCard;
