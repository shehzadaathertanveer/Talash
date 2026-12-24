import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Download,
  Info,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import AreaSearch from '../components/AreaSearch.jsx';
import MapView from '../components/MapView.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { getApiError } from '../services/api.js';
import { geoService } from '../services/geo.service.js';
import { placeService } from '../services/place.service.js';
import {
  DEFAULT_CENTER,
  PLACE_CATEGORIES,
  RADIUS_OPTIONS,
  SORT_OPTIONS,
} from '../utils/constants.js';

const PAGE_LIMIT = 12;
const SEARCH_DEBOUNCE_MS = 450;
const EXAMPLES = ['shappata role', 'pharmacy', 'mobile repair', 'coffee', 'chai'];
const SKELETONS = [0, 1, 2, 3, 4, 5];

const Home = () => {
  const { user } = useAuth();
  const geo = useGeolocation();

  const [center, setCenter] = useState({
    lat: DEFAULT_CENTER.lat,
    lng: DEFAULT_CENTER.lng,
    label: DEFAULT_CENTER.label,
  });
  const [usingGps, setUsingGps] = useState(false);
  const [locationNote, setLocationNote] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [radius, setRadius] = useState(5);
  const [sort, setSort] = useState('distance');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [mobileView, setMobileView] = useState('list');

  const [data, setData] = useState({ items: [], pagination: null });
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState(null); // { type: 'ok' | 'err', text }

  const triggerReload = () => {
    setStatus('loading');
    setRefreshKey((key) => key + 1);
  };

  // On first visit, try the browser's free Geolocation API. If denied or unavailable we
  // simply keep the default area — visitors can still search any city / area above.
  useEffect(() => {
    if (!('geolocation' in navigator)) return undefined;

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled) return;
        const { latitude: lat, longitude: lng } = position.coords;

        setUsingGps(true);
        setStatus('loading');
        setSelectedId(null);
        setPage(1);
        setCenter({ lat, lng, label: 'Your location' });

        geoService
          .reverse(lat, lng)
          .then(({ label }) => {
            if (cancelled || !label) return;
            setCenter((prev) =>
              prev.lat === lat && prev.lng === lng ? { ...prev, label } : prev,
            );
          })
          .catch(() => {});
      },
      (geoError) => {
        if (cancelled) return;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setLocationNote(
            'Location is off, so we are showing Lahore. Search your city above or tap “Use my location”.',
          );
        }
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced keyword search — typing updates the results shortly after you stop
  useEffect(() => {
    const next = searchInput.trim();
    const timer = setTimeout(() => {
      if (next === search) return;
      setStatus('loading');
      setSearch(next);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput, search]);

  // Fetch nearby places whenever location, filters, sort or page change
  useEffect(() => {
    let cancelled = false;

    placeService
      .nearby({
        lat: center.lat,
        lng: center.lng,
        radius,
        search: search || undefined,
        category: category || undefined,
        sort,
        page,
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
        setError(getApiError(err, 'Could not load nearby places.'));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [center.lat, center.lng, radius, search, category, sort, page, refreshKey]);

  const moveTo = useCallback((next, { gps = false } = {}) => {
    setLocationNote('');
    setImportNotice(null);
    setUsingGps(gps);
    setStatus('loading');
    setSelectedId(null);
    setPage(1);
    setCenter(next);
  }, []);

  const handleUseMyLocation = async () => {
    setLocationNote('');
    try {
      const coords = await geo.locate();
      moveTo({ lat: coords.lat, lng: coords.lng, label: 'Your location' }, { gps: true });

      geoService
        .reverse(coords.lat, coords.lng)
        .then(({ label }) => {
          if (!label) return;
          setCenter((prev) =>
            prev.lat === coords.lat && prev.lng === coords.lng ? { ...prev, label } : prev,
          );
        })
        .catch(() => {});
    } catch (err) {
      setLocationNote(err.message);
    }
  };

  const handleAreaSelect = (item) => {
    moveTo({ lat: item.lat, lng: item.lng, label: item.name || item.label });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const next = searchInput.trim();
    setStatus('loading');
    setSearch(next);
    setPage(1);
    if (next === search && page === 1) setRefreshKey((key) => key + 1);
    document.getElementById('nearby')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const applyExample = (term) => {
    setSearchInput(term);
    setStatus('loading');
    setSearch(term);
    setPage(1);
    document.getElementById('nearby')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectCategory = (value) => {
    if (value === category) return;
    setStatus('loading');
    setCategory(value);
    setPage(1);
    setSelectedId(null);
  };

  const changeRadius = (event) => {
    setStatus('loading');
    setRadius(Number(event.target.value));
    setPage(1);
  };

  const changeSort = (event) => {
    setStatus('loading');
    setSort(event.target.value);
    setPage(1);
  };

  const goToPage = (next) => {
    setStatus('loading');
    setPage(next);
    document.getElementById('nearby')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShowOnMap = (place) => {
    setSelectedId(place._id);
    setMobileView('map');
    document.getElementById('nearby')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleImport = async () => {
    if (!user || importing) return;
    const importRadius = Math.min(radius, 10);

    setImporting(true);
    setImportNotice(null);
    try {
      const result = await placeService.importOsm({
        lat: center.lat,
        lng: center.lng,
        radiusKm: importRadius,
      });

      let text;
      if (result.imported > 0) {
        text = `Imported ${result.imported} new place${result.imported === 1 ? '' : 's'} from OpenStreetMap${
          result.alreadyKnown ? ` (${result.alreadyKnown} already known)` : ''
        }.`;
      } else if (result.fetched > 0) {
        text = `All ${result.fetched} OpenStreetMap places here are already in TALASH.`;
      } else {
        text = `No OpenStreetMap shops or amenities were found within ${importRadius} km. Try a wider radius or another area.`;
      }

      setImportNotice({ type: 'ok', text });
      if (result.imported > 0) triggerReload();
    } catch (err) {
      setImportNotice({
        type: 'err',
        text: getApiError(err, 'OpenStreetMap is busy right now. Please try again in a moment.'),
      });
    } finally {
      setImporting(false);
    }
  };

  const items = data.items ?? [];
  const pagination = data.pagination;
  const total = pagination?.total ?? 0;
  const locating = geo.status === 'locating';
  const importLabel = importing ? 'Importing…' : 'Import nearby';

  const resultsTitle = search ? `Results for “${search}”` : 'Places around you';
  const resultsSummary =
    status === 'success'
      ? `${total} ${total === 1 ? 'place' : 'places'} within ${radius} km of ${center.label}`
      : status === 'error'
        ? `Could not search around ${center.label}`
        : `Searching around ${center.label}…`;

  return (
    <>
      {/* Hero + search */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
          <div className="absolute top-[-12rem] left-1/2 h-[26rem] w-[42rem] max-w-[140vw] -translate-x-1/2 rounded-full bg-lime-400/20 blur-[120px]" />
          <div className="absolute top-40 right-[-8rem] h-72 w-72 rounded-full bg-emerald-400/10 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pt-10 pb-9 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-1.5 text-[11px] font-medium text-lime-200 sm:text-xs">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-300" />
              100% free · OpenStreetMap powered · No ads
            </span>

            <h1 className="mt-5 font-display text-[2rem] leading-[1.1] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find anything nearby. <span className="text-gradient">Talash it.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              Street food, chai, pharmacy, mobile repair, tailors — see every place around you on
              the map, compare real ratings and pick the best one.
            </p>

            {/* Keyword search */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="mx-auto mt-7 flex max-w-2xl items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 pl-4 shadow-2xl shadow-black/40 backdrop-blur-xl transition focus-within:border-lime-300/40 sm:mt-8"
            >
              <Search size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />
              <label className="sr-only" htmlFor="place-search">
                Search for a dish, product or service
              </label>
              <input
                id="place-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Try “shappata role”, “pharmacy”, “mobile repair”…"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={100}
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 sm:text-[15px]"
              />
              <button type="submit" className="btn-primary shrink-0 px-4 py-2.5 sm:px-6">
                Search
              </button>
            </form>

            {/* Try chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Sparkles size={12} aria-hidden="true" /> Try:
              </span>
              {EXAMPLES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applyExample(term)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition sm:text-xs ${
                    search === term
                      ? 'border-lime-300/50 bg-lime-300/15 text-lime-200'
                      : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-100'
                  }`}
                >
                  {term}
                </button>
              ))}
            </div>

            {/* Location bar */}
            <div className="mx-auto mt-7 max-w-2xl rounded-2xl border border-white/10 bg-white/[0.025] p-3 text-left backdrop-blur-sm sm:p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <span className="label mb-1 text-[10px]">Search around</span>
                  <AreaSearch
                    onSelect={handleAreaSelect}
                    placeholder="Jump to a city, area or landmark anywhere…"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  className="btn-ghost shrink-0 self-end py-2.5 text-[13px] sm:self-auto sm:mt-5"
                >
                  {locating ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Crosshair size={15} aria-hidden="true" />
                  )}
                  {locating ? 'Locating…' : 'Use my location'}
                </button>
              </div>

              <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-zinc-500">
                <MapPin size={13} className="mt-0.5 shrink-0 text-lime-300/80" aria-hidden="true" />
                <span>
                  {usingGps ? 'Using your current location' : 'Showing'} around{' '}
                  <span className="font-medium text-zinc-300">{center.label}</span> — change the
                  radius or area anytime.
                </span>
              </p>
            </div>

            {/* Category pills */}
            <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
              <button
                type="button"
                onClick={() => selectCategory('')}
                aria-pressed={category === ''}
                className={`chip shrink-0 ${category === '' ? 'chip-active' : ''}`}
              >
                All places
              </button>
              {PLACE_CATEGORIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => selectCategory(item.value)}
                  aria-pressed={category === item.value}
                  className={`chip shrink-0 ${category === item.value ? 'chip-active' : ''}`}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  {item.short}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results: list + live map */}
      <section
        id="nearby"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-20"
      >
        <div className="border-t border-white/10 pt-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-lime-300/80 uppercase">
                Nearby
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {resultsTitle}
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400" aria-live="polite">
                {resultsSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="radius-select">
                Search radius
              </label>
              <select
                id="radius-select"
                value={radius}
                onChange={changeRadius}
                className="input input-sm w-auto"
              >
                {RADIUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    Within {option} km
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="sort-select">
                Sort places
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={changeSort}
                className="input input-sm w-auto"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              {user ? (
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={importing}
                  title="Fetch nearby shops from OpenStreetMap (free, cached)"
                  className="btn-ghost btn-sm"
                >
                  {importing ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Download size={14} aria-hidden="true" />
                  )}
                  <span className="sm:hidden">{importLabel}</span>
                  <span className="hidden sm:inline">
                    {importing ? 'Importing…' : 'Import from OpenStreetMap'}
                  </span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 transition hover:text-lime-200"
                >
                  <Download size={13} aria-hidden="true" /> Log in to import nearby shops
                </Link>
              )}
            </div>
          </div>

          {locationNote && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-sky-400/20 bg-sky-400/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-sky-100/90 sm:text-[13px]">
              <Info size={15} className="mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
              <span>{locationNote}</span>
            </p>
          )}

          {importNotice && (
            <p
              role="status"
              className={`mt-4 flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                importNotice.type === 'err'
                  ? 'border-red-400/25 bg-red-400/10 text-red-200'
                  : 'border-lime-300/25 bg-lime-300/10 text-lime-100'
              }`}
            >
              <span>{importNotice.text}</span>
              <button
                type="button"
                onClick={() => setImportNotice(null)}
                className="shrink-0 text-current/70 underline-offset-2 hover:underline"
              >
                Dismiss
              </button>
            </p>
          )}

          {/* Mobile list / map switch */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              aria-pressed={mobileView === 'list'}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mobileView === 'list'
                  ? 'bg-lime-300 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <List size={15} aria-hidden="true" /> List
              {pagination ? (
                <span className="text-xs font-medium opacity-70">({total})</span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              aria-pressed={mobileView === 'map'}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mobileView === 'map'
                  ? 'bg-lime-300 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <MapIcon size={15} aria-hidden="true" /> Map
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
          {/* List column */}
          <div className={mobileView === 'map' ? 'hidden lg:block' : ''}>
            {status === 'loading' && (
              <div className="space-y-3" aria-label="Loading places" aria-busy="true">
                {SKELETONS.map((item) => (
                  <div
                    key={item}
                    className="h-[7.25rem] animate-pulse rounded-2xl border border-white/5 bg-white/[0.03] sm:h-32"
                  />
                ))}
              </div>
            )}

            {status === 'error' && (
              <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
                <span className="text-4xl" aria-hidden="true">
                  📡
                </span>
                <h3 className="font-display text-lg font-semibold text-white">
                  Couldn't load places
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-zinc-400">{error}</p>
                <button type="button" onClick={triggerReload} className="btn-ghost btn-sm mt-1">
                  Try again
                </button>
              </div>
            )}

            {status === 'success' && items.length === 0 && (
              <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center sm:py-14">
                <span className="text-4xl" aria-hidden="true">
                  🧭
                </span>
                <h3 className="font-display text-lg font-semibold text-white">
                  Nothing here yet
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
                  {search || category
                    ? 'No places match these filters in this area. Try a wider radius, another category or clear the search.'
                    : 'Be the first to put this area on the map — add a place you know, or pull nearby shops straight from OpenStreetMap.'}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  {(search || category) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setStatus('loading');
                        setSearch('');
                        setCategory('');
                        setPage(1);
                      }}
                      className="btn-ghost btn-sm"
                    >
                      Clear filters
                    </button>
                  )}
                  {user ? (
                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={importing}
                      className="btn-ghost btn-sm"
                    >
                      {importing ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Download size={14} aria-hidden="true" />
                      )}
                      {importing ? 'Importing…' : 'Import from OpenStreetMap'}
                    </button>
                  ) : (
                    <Link to="/login" state={{ from: '/' }} className="btn-ghost btn-sm">
                      <Download size={14} aria-hidden="true" /> Log in to import nearby
                    </Link>
                  )}
                  <Link to="/places/new" className="btn-primary btn-sm">
                    <Plus size={14} aria-hidden="true" /> Add a place
                  </Link>
                </div>
              </div>
            )}

            {status === 'success' && items.length > 0 && (
              <>
                <div className="space-y-3">
                  {items.map((place) => (
                    <PlaceCard
                      key={place._id}
                      place={place}
                      selected={selectedId === place._id}
                      onSelect={(item) => setSelectedId(item._id)}
                      onShowOnMap={handleShowOnMap}
                    />
                  ))}
                </div>

                {pagination && pagination.pages > 1 && (
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2.5">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => goToPage(pagination.page - 1)}
                      className="btn-ghost btn-sm"
                    >
                      <ChevronLeft size={15} aria-hidden="true" /> Previous
                    </button>
                    <span className="text-xs text-zinc-400 sm:text-sm">
                      Page <span className="font-semibold text-zinc-200">{pagination.page}</span> of{' '}
                      {pagination.pages}
                    </span>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => goToPage(pagination.page + 1)}
                      className="btn-ghost btn-sm"
                    >
                      Next <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Mini CTA at the end of the list */}
            {status === 'success' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3.5">
                <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  Know a hidden gem here?{' '}
                  <span className="text-zinc-300">Put it on the map for everyone.</span>
                </p>
                <Link
                  to="/places/new"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime-300 transition hover:text-lime-200 sm:text-sm"
                >
                  <Plus size={15} aria-hidden="true" /> Add a place
                </Link>
              </div>
            )}
          </div>

          {/* Map column */}
          <div className={mobileView === 'list' ? 'hidden lg:block' : ''}>
            <div className="relative isolate h-[62vh] min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl shadow-black/40 lg:sticky lg:top-20 lg:h-[calc(100dvh-7rem)] lg:max-h-[780px] lg:min-h-[520px]">
              <MapView
                center={{ lat: center.lat, lng: center.lng }}
                places={items}
                selectedId={selectedId}
                onSelect={(place) => setSelectedId(place._id)}
                me={usingGps ? { lat: center.lat, lng: center.lng } : null}
                radiusKm={usingGps ? radius : null}
                zoom={radius <= 2 ? 15 : radius <= 5 ? 14 : radius <= 10 ? 13 : 11}
              />

              <div className="pointer-events-none absolute bottom-4 left-3 z-[800] rounded-full border border-white/10 bg-zinc-950/80 px-3 py-1.5 text-[11px] font-medium text-zinc-200 shadow-lg backdrop-blur-md">
                {status === 'success'
                  ? `${items.length} of ${total} shown · ${radius} km`
                  : `Within ${radius} km`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works / CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-lime-300/20 bg-linear-to-br from-lime-300/15 via-zinc-900 to-zinc-900 px-5 py-10 text-center sm:px-12 sm:py-12">
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-lime-300/20 blur-3xl"
            aria-hidden="true"
          />
          <h2 className="relative font-display text-2xl font-bold text-white sm:text-3xl">
            Built for wherever you are.
          </h2>
          <p className="relative mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            TALASH runs on free, open data — OpenStreetMap places, Photon &amp; Nominatim area
            search and free map tiles. No paid APIs, no ads, no tracking. Add places, review what
            you try and help your neighbourhood get discovered.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/places/new" className="btn-primary">
              <Plus size={16} aria-hidden="true" /> Add a place — it's free
            </Link>
            <Link to="/register" className="btn-ghost">
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
