import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon } from '../components/Icons.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { getApiError } from '../services/api.js';
import { listingService } from '../services/listing.service.js';
import { CATEGORIES } from '../utils/constants.js';

const PAGE_LIMIT = 9;

const pillClass = (active) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
    active
      ? 'border-lime-300/50 bg-lime-300/15 text-lime-200'
      : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-100'
  }`;

const Home = () => {
  const [searchInput, setSearchInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [query, setQuery] = useState({ search: '', category: '', page: 1 });

  const [data, setData] = useState({ items: [], pagination: null });
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [error, setError] = useState('');

  const fetchListings = useCallback(async () => {
    try {
      const result = await listingService.list({
        search: query.search || undefined,
        category: query.category || undefined,
        page: query.page,
        limit: PAGE_LIMIT,
      });
      setData(result);
      setError('');
      setStatus('success');
    } catch (err) {
      setError(getApiError(err, 'Could not load listings.'));
      setStatus('error');
    }
  }, [query]);

  const reload = () => {
    setStatus('loading');
    fetchListings();
  };

  useEffect(() => {
    let cancelled = false;

    listingService
      .list({
        search: query.search || undefined,
        category: query.category || undefined,
        page: query.page,
        limit: PAGE_LIMIT,
      })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError('');
        setStatus('success');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiError(err, 'Could not load listings.'));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleSearch = (event) => {
    event.preventDefault();
    setStatus('loading');
    setQuery({ search: searchInput.trim(), category: categoryInput, page: 1 });
  };

  const selectCategory = (value) => {
    setCategoryInput(value);
    setStatus('loading');
    setQuery((prev) => ({ ...prev, category: value, page: 1 }));
  };

  const goToPage = (page) => {
    setStatus('loading');
    setQuery((prev) => ({ ...prev, page }));
    document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pagination = data.pagination;

  return (
    <>
      {/* Hero + search */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
          <div className="absolute top-[-12rem] left-1/2 h-[28rem] w-[44rem] max-w-[140vw] -translate-x-1/2 rounded-full bg-lime-400/20 blur-[120px]" />
          <div className="absolute top-48 right-[-8rem] h-72 w-72 rounded-full bg-emerald-400/10 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-10 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-1.5 text-xs font-medium text-lime-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-300" />
              Your local discovery engine
            </span>

            <h1 className="mt-6 font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-6xl">
              Talash it. <span className="text-gradient">Find it.</span> Done.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Buy, sell, rent or discover anything around you — from laptops and cars to jobs and
              apartments. Search once, find it fast.
            </p>

            <form
              onSubmit={handleSearch}
              className="mx-auto mt-9 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 shadow-2xl shadow-black/40 backdrop-blur-xl sm:flex-row"
            >
              <label className="sr-only" htmlFor="search">
                Search listings
              </label>
              <div className="flex flex-1 items-center gap-2 px-3">
                <SearchIcon className="h-5 w-5 shrink-0 text-zinc-500" />
                <input
                  id="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search laptops, apartments, cars..."
                  className="w-full bg-transparent py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
                />
              </div>

              <label className="sr-only" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value)}
                className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-3 text-sm text-zinc-200 outline-none focus:border-lime-300/50"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>

              <button type="submit" className="btn-primary shrink-0">
                Search
              </button>
            </form>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => selectCategory('')} className={pillClass(categoryInput === '')}>
              All
            </button>
            {CATEGORIES.map((category) => (
              <button
                key={category.value}
                type="button"
                onClick={() => selectCategory(category.value)}
                className={pillClass(categoryInput === category.value)}
              >
                <span aria-hidden="true">{category.emoji}</span>
                {category.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Listings */}
      <section id="listings" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-lime-300/80 uppercase">Explore</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {query.search ? `Results for “${query.search}”` : 'Fresh finds'}
            </h2>
          </div>
          {status === 'success' && pagination && (
            <p className="text-sm text-zinc-500">
              {pagination.total} {pagination.total === 1 ? 'listing' : 'listings'} found
            </p>
          )}
        </div>

        {status === 'loading' && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-60 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]"
              />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
            <span className="text-4xl" aria-hidden="true">
              ⚠️
            </span>
            <p className="max-w-md text-sm text-zinc-400">
              {error} Make sure the backend is running on port 5050 and try again.
            </p>
            <button type="button" onClick={reload} className="btn-ghost">
              Try again
            </button>
          </div>
        )}

        {status === 'success' && data.items.length === 0 && (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="text-4xl" aria-hidden="true">
              🔎
            </span>
            <h3 className="font-display text-lg font-semibold text-white">Nothing found</h3>
            <p className="max-w-md text-sm text-zinc-400">
              Try a different keyword or category — or be the first to post it.
            </p>
            <Link to="/dashboard" className="btn-primary mt-2">
              Post a listing
            </Link>
          </div>
        )}

        {status === 'success' && data.items.length > 0 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((listing) => (
                <ListingCard key={listing._id} listing={listing} />
              ))}
            </div>

            {pagination && pagination.pages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => goToPage(pagination.page - 1)}
                  className="btn-ghost"
                >
                  ← Previous
                </button>
                <span className="text-sm text-zinc-400">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => goToPage(pagination.page + 1)}
                  className="btn-ghost"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-lime-300/20 bg-linear-to-br from-lime-300/15 via-zinc-900 to-zinc-900 px-6 py-12 text-center sm:px-12">
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-lime-300/20 blur-3xl"
            aria-hidden="true"
          />
          <h2 className="relative font-display text-2xl font-bold text-white sm:text-3xl">
            Got something to sell or share?
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-300 sm:text-base">
            Post it on TALASH in under a minute. It's free, local and takes no commission.
          </p>
          <Link to="/dashboard" className="btn-primary relative mt-7">
            Post a listing — it's free
          </Link>
        </div>
      </section>
    </>
  );
};

export default Home;
