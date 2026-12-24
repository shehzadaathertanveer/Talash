import { useEffect, useState } from 'react';
import ListingCard from '../components/ListingCard.jsx';
import ListingForm from '../components/ListingForm.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../services/api.js';
import { listingService } from '../services/listing.service.js';

const Dashboard = () => {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    listingService
      .mine()
      .then((items) => {
        if (cancelled) return;
        setListings(items);
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiError(err, 'Could not load your listings.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreated = (listing) => {
    setListings((prev) => [listing, ...prev]);
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await listingService.remove(id);
      setListings((prev) => prev.filter((listing) => listing._id !== id));
    } catch (err) {
      setError(getApiError(err, 'Could not delete the listing.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-lime-300/80 uppercase">Dashboard</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
        Hey {user?.name?.split(' ')[0]} 👋
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Post something new or manage the listings you already have.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section className="card h-fit p-6 sm:p-7">
          <h2 className="font-display text-lg font-semibold text-white">Post a new listing</h2>
          <p className="mt-1 text-sm text-zinc-400">It takes less than a minute.</p>
          <div className="mt-6">
            <ListingForm onCreated={handleCreated} />
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-center gap-3">
            <h2 className="font-display text-lg font-semibold text-white">My listings</h2>
            {!loading && (
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-300">
                {listings.length}
              </span>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="text-4xl" aria-hidden="true">
                📦
              </span>
              <h3 className="font-display font-semibold text-white">No listings yet</h3>
              <p className="max-w-xs text-sm text-zinc-400">
                Use the form to post your first listing. It will show up here and on the home feed.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {listings.map((listing) => (
                <div key={listing._id} className="flex flex-col gap-2.5">
                  <ListingCard listing={listing} showOwner={false} />
                  <div className="flex items-center justify-between px-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        listing.status === 'open'
                          ? 'bg-lime-300/10 text-lime-200'
                          : 'bg-zinc-400/10 text-zinc-400'
                      }`}
                    >
                      {listing.status === 'open' ? 'Open' : 'Closed'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(listing._id)}
                      disabled={deletingId === listing._id}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:bg-red-400/10 hover:text-red-200 disabled:opacity-50"
                    >
                      {deletingId === listing._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
