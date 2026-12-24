import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Download,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Star,
  Trash2,
  WifiOff,
} from 'lucide-react';
import PlaceCard from '../components/PlaceCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../services/api.js';
import { placeService } from '../services/place.service.js';

const formatAddedDate = (date) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const StatCard = ({ icon, label, value, hint }) => (
  <div className="card flex items-start gap-3 p-4 sm:p-5">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border-[1.5px] border-ink/15 bg-paper text-vermilion">
      {icon}
    </span>
    <div className="min-w-0">
      <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-ink-mute uppercase">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl leading-none font-bold text-ink">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-ink-mute">{hint}</p>}
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [places, setPlaces] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    placeService
      .mine()
      .then((items) => {
        if (cancelled) return;
        setPlaces(items);
        setError('');
        setStatus('success');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiError(err, 'Could not load your places.'));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (place) => {
    if (deletingId) return;
    if (
      !window.confirm(
        `Delete “${place.name}”? This also removes its reviews. This cannot be undone.`,
      )
    ) {
      return;
    }

    setDeletingId(place._id);
    setError('');
    try {
      await placeService.remove(place._id);
      setPlaces((prev) => prev.filter((item) => item._id !== place._id));
    } catch (err) {
      setError(getApiError(err, 'Could not delete the place.'));
    } finally {
      setDeletingId(null);
    }
  };

  const totalReviews = places.reduce((sum, place) => sum + (place.reviewCount ?? 0), 0);
  const rated = places.filter((place) => (place.reviewCount ?? 0) > 0);
  const avgRating = rated.length
    ? (rated.reduce((sum, place) => sum + place.rating, 0) / rated.length).toFixed(1)
    : '—';
  const importedCount = places.filter((place) => place.source === 'osm').length;
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Hey {firstName}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Manage the places you&apos;ve added to TALASH and see how the community is rating them.
          </p>
        </div>
        <Link to="/places/new" className="btn-accent shrink-0 self-start sm:self-auto">
          <Plus size={16} aria-hidden="true" /> Add a place
        </Link>
      </div>

      {status === 'success' && (
        <div className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4">
          <StatCard
            icon={<MapPin size={18} aria-hidden="true" />}
            label="Places added"
            value={places.length}
            hint={
              importedCount > 0
                ? `${importedCount} imported from OpenStreetMap`
                : 'On the TALASH map'
            }
          />
          <StatCard
            icon={<MessageSquare size={18} aria-hidden="true" />}
            label="Reviews on your places"
            value={totalReviews}
            hint={totalReviews === 1 ? '1 community review' : `${totalReviews} community reviews`}
          />
          <StatCard
            icon={<Star size={18} aria-hidden="true" />}
            label="Average rating"
            value={avgRating}
            hint={
              rated.length
                ? `Across ${rated.length} rated place${rated.length === 1 ? '' : 's'}`
                : 'No ratings yet'
            }
          />
        </div>
      )}

      <section className="mt-8 sm:mt-10">
        <div className="mb-4 flex items-center gap-3 border-b border-ink/12 pb-3">
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Places you added
          </h2>
          {status === 'success' && (
            <span className="rounded border border-ink/20 bg-cream px-2 py-0.5 font-mono text-[10px] font-medium text-ink-soft">
              {places.length}
            </span>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-vermilion/30 bg-vermilion/10 px-4 py-3 text-sm text-vermilion-dark"
          >
            {error}
          </div>
        )}

        {status === 'loading' && (
          <div className="grid gap-5 md:grid-cols-2" aria-busy="true" aria-label="Loading your places">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-52 animate-pulse rounded-xl border-[1.5px] border-ink/10 bg-cream/70"
              />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-lg border-[1.5px] border-vermilion/30 bg-vermilion/10 text-vermilion">
              <WifiOff size={22} aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold text-ink">
              Couldn&apos;t load your places
            </h3>
            <p className="max-w-sm text-sm text-ink-soft">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-ghost btn-sm mt-1"
            >
              Refresh
            </button>
          </div>
        )}

        {status === 'success' && places.length === 0 && (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-lg border-[1.5px] border-ink/20 bg-paper text-ink-soft">
              <Compass size={22} aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold text-ink">No places yet</h3>
            <p className="max-w-md text-sm leading-relaxed text-ink-soft">
              Add the first place you know — your favourite chai stall, a trusted clinic, a tailor
              who never misses. Or explore your area and import nearby shops from OpenStreetMap in
              one tap.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Link to="/places/new" className="btn-primary btn-sm">
                <Plus size={14} aria-hidden="true" /> Add a place
              </Link>
              <Link to="/" className="btn-ghost btn-sm">
                <Download size={14} aria-hidden="true" /> Explore &amp; import nearby
              </Link>
            </div>
          </div>
        )}

        {status === 'success' && places.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {places.map((place) => (
              <div key={place._id} className="flex flex-col gap-2">
                <PlaceCard place={place} />
                <div className="flex items-center justify-between gap-3 px-1.5">
                  <span className="truncate text-xs text-ink-mute">
                    {place.source === 'osm'
                      ? `Imported from OpenStreetMap · ${formatAddedDate(place.createdAt)}`
                      : `Added ${formatAddedDate(place.createdAt)}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(place)}
                    disabled={deletingId === place._id}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-vermilion/10 hover:text-vermilion-dark disabled:opacity-50"
                  >
                    {deletingId === place._id ? (
                      <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 size={13} aria-hidden="true" />
                    )}
                    {deletingId === place._id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
