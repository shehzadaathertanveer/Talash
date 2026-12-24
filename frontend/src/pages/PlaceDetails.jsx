import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Tag,
  Trash2,
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon.jsx';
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

const MetaLabel = ({ children }) => (
  <dt className="font-mono text-[10px] font-medium tracking-[0.14em] text-ink-mute uppercase">
    {children}
  </dt>
);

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
        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-ink-soft uppercase underline decoration-ink/20 decoration-2 underline-offset-4 transition hover:text-ink hover:decoration-vermilion"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to explore
      </Link>

      {status === 'loading' && (
        <div className="mt-6 space-y-5" aria-busy="true" aria-label="Loading place">
          <div className="h-44 animate-pulse rounded-xl border-[1.5px] border-ink/10 bg-cream/70" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div className="h-72 animate-pulse rounded-xl border-[1.5px] border-ink/10 bg-cream/70" />
            <div className="h-96 animate-pulse rounded-xl border-[1.5px] border-ink/10 bg-cream/70" />
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-lg border-[1.5px] border-ink/20 bg-paper text-ink-soft">
            <Compass size={22} aria-hidden="true" />
          </span>
          <h1 className="font-display text-xl font-bold text-ink">Place not available</h1>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{error}</p>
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
                className="pointer-events-none absolute top-0 right-0 h-1.5 w-28 bg-vermilion"
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                  <span
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border-[1.5px] sm:h-14 sm:w-14"
                    style={{
                      color: category.pin,
                      borderColor: `${category.pin}55`,
                      backgroundColor: `${category.pin}12`,
                    }}
                    aria-hidden="true"
                  >
                    <CategoryIcon category={category.value} size={24} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-medium tracking-[0.18em] text-ink-mute uppercase">
                      {category.label}
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl leading-tight font-bold tracking-tight break-words text-ink sm:text-4xl">
                      {place.name}
                    </h1>
                    {place.address ? (
                      <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-ink-soft">
                        <MapPin size={15} className="mt-0.5 shrink-0 text-ink-mute" aria-hidden="true" />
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
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-md border-[1.5px] border-vermilion/30 bg-cream px-3.5 py-2 text-xs font-semibold text-vermilion-dark transition hover:bg-vermilion/10 disabled:opacity-50"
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

              <div className="relative mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink/12 pt-4 text-sm">
                {hasReviews ? (
                  <span className="inline-flex items-center gap-2">
                    <Stars value={place.rating} size={17} />
                    <span className="font-display text-lg font-bold text-ochre">
                      {Number(place.rating).toFixed(1)}
                    </span>
                    <span className="text-ink-soft">
                      ({place.reviewCount} {place.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  </span>
                ) : (
                  <span className="text-ink-soft">No reviews yet — be the first to rate it</span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
                  {formatPriceLevel(place.priceLevel)}
                </span>
                {place.source === 'osm' && (
                  <span className="rounded border border-teal/30 bg-teal/10 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.08em] text-teal uppercase">
                    OpenStreetMap data
                  </span>
                )}
              </div>

              {actionError && (
                <p
                  role="alert"
                  className="relative mt-4 rounded-lg border border-vermilion/30 bg-vermilion/10 px-4 py-3 text-sm text-vermilion-dark"
                >
                  {actionError}
                </p>
              )}
            </header>

            <div className="grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
              {/* Map / directions */}
              <aside className="order-1 lg:sticky lg:top-[5.5rem] lg:order-2">
                <div className="overflow-hidden rounded-xl border-[1.5px] border-ink bg-cream shadow-[4px_4px_0_0_rgb(27_23_18_/_0.2)]">
                  <div className="relative isolate h-64 w-full border-b-[1.5px] border-ink/15 sm:h-80 lg:h-[340px]">
                    {coords ? (
                      <MapView
                        center={coords}
                        places={[place]}
                        selectedId={place._id}
                        zoom={16}
                        radiusKm={null}
                      />
                    ) : (
                      <div className="grid h-full place-items-center text-sm text-ink-mute">
                        No coordinates available
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 p-3">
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
                      <span className="ml-auto font-mono text-[10.5px] text-ink-mute">
                        {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                      </span>
                    )}
                  </div>
                </div>
              </aside>

              {/* Details + reviews */}
              <div className="order-2 space-y-5 sm:space-y-6 lg:order-1">
                <section className="card p-5 sm:p-6">
                  <h2 className="font-display text-xl font-bold text-ink">About this place</h2>
                  {place.description ? (
                    <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-ink-soft">
                      {place.description}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-ink-mute">No description has been added yet.</p>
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
                            className="rounded border border-ink/10 bg-paper px-2 py-1 font-mono text-[11px] text-ink-soft"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <dl className="mt-5 grid gap-4 border-t border-ink/12 pt-5 text-sm sm:grid-cols-2">
                    {place.address && (
                      <div>
                        <MetaLabel>Address</MetaLabel>
                        <dd className="mt-1 text-ink">{place.address}</dd>
                      </div>
                    )}
                    <div>
                      <MetaLabel>Phone</MetaLabel>
                      <dd className="mt-1">
                        {place.phone ? (
                          <a
                            href={`tel:${place.phone}`}
                            className="inline-flex items-center gap-1.5 font-medium text-vermilion-dark hover:underline"
                          >
                            <Phone size={13} aria-hidden="true" /> {place.phone}
                          </a>
                        ) : (
                          <span className="text-ink-mute">Not provided</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <MetaLabel>Added by</MetaLabel>
                      <dd className="mt-1 text-ink">
                        {place.addedBy?.name ?? 'TALASH community'}
                      </dd>
                    </div>
                    <div>
                      <MetaLabel>Price level</MetaLabel>
                      <dd className="mt-1 text-ink">{formatPriceLevel(place.priceLevel)}</dd>
                    </div>
                  </dl>
                </section>

                {/* Write / edit review */}
                {user ? (
                  <section className="card p-5 sm:p-6">
                    <h2 className="font-display text-xl font-bold text-ink">
                      {myReview ? 'Your review' : 'Write a review'}
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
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
                      <h2 className="font-display text-xl font-bold text-ink">
                        Been here? Rate it.
                      </h2>
                      <p className="mt-1 text-sm text-ink-soft">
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
                    <h2 className="font-display text-xl font-bold text-ink">
                      Reviews
                      <span className="ml-2 rounded border border-ink/15 bg-paper px-2 py-0.5 font-mono text-xs font-medium text-ink-soft">
                        {place.reviewCount}
                      </span>
                    </h2>
                  </div>

                  {reviews.items.length === 0 ? (
                    <p className="mt-4 rounded-lg border border-dashed border-ink/20 px-4 py-8 text-center text-sm text-ink-mute">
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
                            className={`rounded-lg border p-4 ${
                              isMine
                                ? 'border-vermilion/30 bg-vermilion/[0.04]'
                                : 'border-ink/12 bg-paper/60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-ink font-mono text-[11px] font-semibold text-cream">
                                  {initials(review.user?.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {review.user?.name ?? 'TALASH user'}
                                    {isMine && (
                                      <span className="ml-2 rounded bg-vermilion px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wide text-cream uppercase">
                                        You
                                      </span>
                                    )}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-ink-mute">
                                    {timeAgo(review.createdAt)}
                                    {review.updatedAt !== review.createdAt ? ' · edited' : ''}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <Stars value={review.rating} size={13} />
                                <span className="text-xs font-semibold text-ochre">
                                  {review.rating}
                                </span>
                              </div>
                            </div>
                            {review.comment ? (
                              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-ink-soft">
                                {review.comment}
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {reviewsError && (
                    <p role="alert" className="mt-3 text-xs text-vermilion-dark">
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
