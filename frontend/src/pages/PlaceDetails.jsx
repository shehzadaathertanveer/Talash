import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Tag,
  Trash2,
} from 'lucide-react';
import MapView from '../components/MapView.jsx';
import ReviewForm from '../components/ReviewForm.jsx';
import { Stars } from '../components/StarRating.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../services/api.js';
import { placeService } from '../services/place.service.js';
import { getCategory } from '../utils/constants.js';
import {
  formatPriceLevel,
  initials,
  placeCoords,
  timeAgo,
} from '../utils/format.js';

const REVIEWS_LIMIT = 50;
const EMPTY_REVIEWS = { items: [], pagination: null };

const PlaceDetailsView = ({ id }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [place, setPlace] = useState(null);
  const [reviews, setReviews] = useState(EMPTY_REVIEWS);
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [loadingMore, setLoadingMore] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      placeService.getById(id),
      placeService.reviews(id, { limit: REVIEWS_LIMIT }),
    ])
      .then(([placeData, reviewData]) => {
        if (cancelled) return;
        setPlace(placeData);
        setReviews(reviewData);
        setError('');
        setStatus('success');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiError(err, 'Could not load this place.'));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const handleRetry = () => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  };

  const handleReviewSaved = (data) => {
    const saved = data.review;

    setReviews((prev) => {
      const exists = prev.items.some((review) => review._id === saved._id);
      return {
        items: exists
          ? prev.items.map((review) => (review._id === saved._id ? saved : review))
          : [saved, ...prev.items],
        pagination: prev.pagination
          ? {
              ...prev.pagination,
              total: prev.pagination.total + (exists ? 0 : 1),
              pages: Math.max(1, Math.ceil((prev.pagination.total + (exists ? 0 : 1)) / REVIEWS_LIMIT)),
            }
          : prev.pagination,
      };
    });

    setPlace((prev) =>
      prev ? { ...prev, rating: data.place.rating, reviewCount: data.place.reviewCount } : prev,
    );
  };

  const handleReviewDeleted = (data) => {
    setReviews((prev) => ({
      items: prev.items.filter((review) => review._id !== data.id),
      pagination: prev.pagination
        ? {
            ...prev.pagination,
            total: Math.max(0, prev.pagination.total - 1),
            pages: Math.max(1, Math.ceil(Math.max(0, prev.pagination.total - 1) / REVIEWS_LIMIT)),
          }
        : prev.pagination,
    }));

    setPlace((prev) =>
      prev ? { ...prev, rating: data.place.rating, reviewCount: data.place.reviewCount } : prev,
    );
  };

  const loadMoreReviews = async () => {
    const nextPage = (reviews.pagination?.page ?? 1) + 1;
    setLoadingMore(true);
    setReviewsError('');
    try {
      const data = await placeService.reviews(id, { page: nextPage, limit: REVIEWS_LIMIT });
      setReviews((prev) => {
        const seen = new Set(prev.items.map((review) => review._id));
        return {
          items: [...prev.items, ...data.items.filter((review) => !seen.has(review._id))],
          pagination: data.pagination,
        };
      });
    } catch (err) {
      setReviewsError(getApiError(err, 'Could not load more reviews.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDeletePlace = async () => {
    if (!place || deleting) return;
    if (
      !window.confirm(
        `Delete “${place.name}”? This removes the place and all of its reviews. This cannot be undone.`,
      )
    ) {
      return;
    }

    setDeleting(true);
    setActionError('');
    try {
      await placeService.remove(place._id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setActionError(getApiError(err, 'Could not delete this place.'));
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-lime-200"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to explore
      </Link>

      {status === 'loading' && (
        <div className="mt-6 space-y-5" aria-busy="true" aria-label="Loading place">
          <div className="h-44 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div className="h-72 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]" />
            <div className="h-96 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]" />
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="text-4xl" aria-hidden="true">
            🧭
          </span>
          <h1 className="font-display text-xl font-bold text-white">Place not available</h1>
          <p className="max-w-sm text-sm leading-relaxed text-zinc-400">{error}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={handleRetry} className="btn-ghost btn-sm">
              Try again
            </button>
            <Link to="/" className="btn-primary btn-sm">
              Explore nearby
            </Link>
          </div>
        </div>
      )}

      {status === 'success' && place && (() => {
        const category = getCategory(place.category);
        const coords = placeCoords(place);
        const ownerId = place.addedBy?._id ?? place.addedBy;
        const isOwner = Boolean(user && ownerId && ownerId === user.id);
        const myReview = user
          ? reviews.items.find((review) => (review.user?._id ?? review.user) === user.id)
          : null;
        const hasReviews = place.reviewCount > 0;
        const osmUrl = coords
          ? `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=17/${coords.lat}/${coords.lng}`
          : null;
        const directionsUrl = coords
          ? `https://www.openstreetmap.org/directions?to=${coords.lat}%2C${coords.lng}`
          : null;

        return (
          <div className="mt-5 space-y-5 sm:mt-6 sm:space-y-6">
            {/* Header */}
            <header className="card animate-fade-up relative overflow-hidden p-5 sm:p-7">
              <div
                className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-lime-300/10 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border text-2xl sm:h-14 sm:w-14 sm:text-3xl ${category.badge}`}
                    aria-hidden="true"
                  >
                    {category.emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-[0.18em] text-lime-300/80 uppercase">
                      {category.label}
                    </p>
                    <h1 className="mt-1 font-display text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl">
                      {place.name}
                    </h1>
                    {place.address ? (
                      <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-zinc-400">
                        <MapPin size={15} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden="true" />
                        <span>{place.address}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={handleDeletePlace}
                    disabled={deleting}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-red-400/20 bg-red-400/5 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 size={14} aria-hidden="true" />
                    )}
                    {deleting ? 'Deleting…' : 'Delete place'}
                  </button>
                )}
              </div>

              <div className="relative mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-sm">
                {hasReviews ? (
                  <span className="inline-flex items-center gap-2">
                    <Stars value={place.rating} size={17} />
                    <span className="font-display text-lg font-bold text-amber-300">
                      {Number(place.rating).toFixed(1)}
                    </span>
                    <span className="text-zinc-400">
                      ({place.reviewCount} {place.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  </span>
                ) : (
                  <span className="text-zinc-400">No reviews yet — be the first to rate it</span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-zinc-200">
                  {formatPriceLevel(place.priceLevel)}
                </span>
                {place.source === 'osm' && (
                  <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 text-[11px] font-medium text-sky-200">
                    OpenStreetMap data
                  </span>
                )}
              </div>

              {actionError && (
                <p
                  role="alert"
                  className="relative mt-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
                >
                  {actionError}
                </p>
              )}
            </header>

            <div className="grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
              {/* Map / directions */}
              <aside className="order-1 lg:sticky lg:top-20 lg:order-2">
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                  <div className="relative isolate h-64 w-full sm:h-80 lg:h-[340px]">
                    {coords ? (
                      <MapView
                        center={coords}
                        places={[place]}
                        selectedId={place._id}
                        zoom={16}
                        radiusKm={null}
                      />
                    ) : (
                      <div className="grid h-full place-items-center text-sm text-zinc-500">
                        No coordinates available
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/10 p-3">
                    {directionsUrl && (
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary btn-sm"
                      >
                        <Navigation size={14} aria-hidden="true" /> Directions
                      </a>
                    )}
                    {osmUrl && (
                      <a
                        href={osmUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-ghost btn-sm"
                      >
                        <ExternalLink size={14} aria-hidden="true" /> Open in OpenStreetMap
                      </a>
                    )}
                    {coords && (
                      <span className="ml-auto font-mono text-[11px] text-zinc-500">
                        {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                      </span>
                    )}
                  </div>
                </div>
              </aside>

              {/* Details + reviews */}
              <div className="order-2 space-y-5 sm:space-y-6 lg:order-1">
                <section className="card p-5 sm:p-6">
                  <h2 className="font-display text-lg font-semibold text-white">About this place</h2>
                  {place.description ? (
                    <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-zinc-300">
                      {place.description}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-zinc-500">No description has been added yet.</p>
                  )}

                  {(place.tags ?? []).length > 0 && (
                    <div className="mt-5">
                      <h3 className="label flex items-center gap-1.5">
                        <Tag size={12} aria-hidden="true" /> Known for
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {place.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-zinc-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <dl className="mt-5 grid gap-3 border-t border-white/10 pt-5 text-sm sm:grid-cols-2">
                    {place.address && (
                      <div>
                        <dt className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                          Address
                        </dt>
                        <dd className="mt-1 text-zinc-300">{place.address}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                        Phone
                      </dt>
                      <dd className="mt-1">
                        {place.phone ? (
                          <a
                            href={`tel:${place.phone}`}
                            className="inline-flex items-center gap-1.5 font-medium text-lime-300 hover:text-lime-200"
                          >
                            <Phone size={13} aria-hidden="true" /> {place.phone}
                          </a>
                        ) : (
                          <span className="text-zinc-500">Not provided</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                        Added by
                      </dt>
                      <dd className="mt-1 text-zinc-300">
                        {place.addedBy?.name ?? 'TALASH community'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                        Price level
                      </dt>
                      <dd className="mt-1 text-zinc-300">{formatPriceLevel(place.priceLevel)}</dd>
                    </div>
                  </dl>
                </section>

                {/* Write / edit review */}
                {user ? (
                  <section className="card p-5 sm:p-6">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {myReview ? 'Your review' : 'Write a review'}
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      {myReview
                        ? 'Update your rating or comment anytime, or remove it.'
                        : 'Been here? Help others by sharing what you tried.'}
                    </p>
                    <ReviewForm
                      key={myReview?._id ?? 'new'}
                      placeId={place._id}
                      myReview={myReview}
                      onSaved={handleReviewSaved}
                      onDeleted={handleReviewDeleted}
                    />
                  </section>
                ) : (
                  <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-white">
                        Been here? Rate it.
                      </h2>
                      <p className="mt-1 text-sm text-zinc-400">
                        Log in to leave a review and help others discover this place.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to="/login"
                        state={{ from: `/places/${place._id}` }}
                        className="btn-primary btn-sm"
                      >
                        Log in
                      </Link>
                      <Link
                        to="/register"
                        state={{ from: `/places/${place._id}` }}
                        className="btn-ghost btn-sm"
                      >
                        Join free
                      </Link>
                    </div>
                  </section>
                )}

                {/* Reviews list */}
                <section className="card p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Reviews
                      <span className="ml-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                        {place.reviewCount}
                      </span>
                    </h2>
                  </div>

                  {reviews.items.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-zinc-500">
                      No reviews yet. Be the first to share your experience.
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {reviews.items.map((review) => {
                        const authorId = review.user?._id ?? review.user;
                        const isMine = Boolean(user && authorId === user.id);
                        return (
                          <li
                            key={review._id}
                            className={`rounded-xl border p-4 ${
                              isMine
                                ? 'border-lime-300/25 bg-lime-300/[0.04]'
                                : 'border-white/10 bg-white/[0.02]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-xs font-bold text-zinc-200">
                                  {initials(review.user?.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-zinc-100">
                                    {review.user?.name ?? 'TALASH user'}
                                    {isMine && (
                                      <span className="ml-2 rounded-full bg-lime-300/15 px-1.5 py-0.5 text-[10px] font-semibold text-lime-200">
                                        You
                                      </span>
                                    )}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-zinc-500">
                                    {timeAgo(review.createdAt)}
                                    {review.updatedAt !== review.createdAt ? ' · edited' : ''}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <Stars value={review.rating} size={13} />
                                <span className="text-xs font-semibold text-amber-300">
                                  {review.rating}
                                </span>
                              </div>
                            </div>
                            {review.comment ? (
                              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-zinc-300">
                                {review.comment}
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {reviewsError && (
                    <p role="alert" className="mt-3 text-xs text-red-300">
                      {reviewsError}
                    </p>
                  )}

                  {reviews.pagination && reviews.pagination.page < reviews.pagination.pages && (
                    <button
                      type="button"
                      onClick={loadMoreReviews}
                      disabled={loadingMore}
                      className="btn-ghost btn-sm mt-4 w-full"
                    >
                      {loadingMore ? (
                        <>
                          <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Loading…
                        </>
                      ) : (
                        `Load more reviews (${reviews.items.length} of ${reviews.pagination.total})`
                      )}
                    </button>
                  )}
                </section>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

const PlaceDetails = () => {
  const { id } = useParams();
  return <PlaceDetailsView key={id} id={id} />;
};

export default PlaceDetails;
