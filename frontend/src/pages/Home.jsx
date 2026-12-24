import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Download,
  Info,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  WifiOff,
} from 'lucide-react';
import AreaSearch from '../components/AreaSearch.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';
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
const EXAMPLES = ['shappata role', 'pharmacy', 'mobile repair', 'biryani', 'coffee'];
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

  const [data, setData] = useState({ items: [], pagination: null, live: null });
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [liveLoading, setLiveLoading] = useState(false);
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

  // Fetch nearby places whenever location, filters, sort or page change.
  // First paint from TALASH's own database (instant). Then, for keyword searches or
  // sparse areas, ask the API to pull matching real places from OpenStreetMap
  // (live=1, free and cached) without ever blocking the first results.
  useEffect(() => {
    let cancelled = false;
    const params = {
      lat: center.lat,
      lng: center.lng,
      radius,
      search: search || undefined,
      category: category || undefined,
      sort,
      page,
      limit: PAGE_LIMIT,
    };

    placeService
      .nearby(params)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError('');
        setStatus('success');

        const total = result.pagination?.total ?? 0;
        const wantsLive = page === 1 && (Boolean(search) || total < 8);
        if (!wantsLive) {
          setLiveLoading(false);
          return;
        }

        setLiveLoading(true);
        placeService
          .nearby({ ...params, live: 1 })
          .then((liveResult) => {
            if (cancelled) return;
            setData(liveResult);
            setLiveLoading(false);
          })
          .catch(() => {
            if (!cancelled) setLiveLoading(false);
          });
      })
      .catch((err) => {
        if (cancelled) return;
        setLiveLoading(false);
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

  const showSkeletons =
    status === 'loading' || (status === 'success' && liveLoading && items.length === 0);
  const liveInfo = status === 'success' && data.live && data.live.fetched > 0 ? data.live : null;
  const liveError = status === 'success' ? data.live?.error : null;

  return (
    <>
      {/* Hero + search */}
      <section className="relative overflow-hidden border-b-[1.5px] border-ink/15">
        <svg
          className="pointer-events-none absolute -top-28 -right-28 hidden h-[36rem] w-[36rem] text-ink/[0.055] sm:block lg:-top-24 lg:-right-20 lg:h-[40rem] lg:w-[40rem]"
          viewBox="0 0 400 400"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="62" />
          <circle cx="200" cy="200" r="112" />
          <circle cx="200" cy="200" r="158" strokeDasharray="2 7" />
          <circle cx="200" cy="200" r="192" />
          <path d="M200 0v400M0 200h400" strokeDasharray="2 9" />
          <path
            d="M200 164l11 25 25 11-25 11-11 25-11-25-25-11 25-11z"
            fill="currentColor"
            stroke="none"
          />
        </svg>

        <div className="relative mx-auto max-w-7xl px-4 pt-10 pb-9 sm:px-6 sm:pt-14 sm:pb-11 lg:pt-16 lg:pb-12">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-end lg:gap-12">
            <div className="min-w-0">
              <p className="flex items-center gap-2.5 font-mono text-[10px] font-medium tracking-[0.22em] text-vermilion-dark uppercase">
                <span className="h-px w-8 bg-vermilion" aria-hidden="true" />
                Free · OpenStreetMap · No ads
              </p>

              <h1 className="mt-4 font-display text-[2.65rem] leading-[0.98] font-extrabold tracking-tight text-ink sm:text-6xl lg:text-[4.3rem]">
                Where your{' '}
                <span className="relative inline-block pr-1 text-vermilion italic">
                  Talash
                  <svg
                    className="absolute -bottom-2 left-0 h-3 w-full text-vermilion"
                    viewBox="0 0 200 14"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 9.5C42 4 95 2.5 197 7"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                ends.
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
                Shappata role, chai, a late-night pharmacy, a phone repair that won&apos;t
                overcharge — see real places around you on a live map, compare honest ratings and
                go.
              </p>

              {/* Keyword search */}
              <form onSubmit={handleSearchSubmit} role="search" className="mt-6 max-w-xl sm:mt-7">
                <label className="label" htmlFor="place-search">
                  What are you looking for?
                </label>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg border-[1.5px] border-ink bg-cream px-3.5 shadow-[4px_4px_0_0_var(--color-ink)] transition focus-within:shadow-[4px_4px_0_0_var(--color-vermilion)]">
                    <Search size={18} className="shrink-0 text-ink-mute" aria-hidden="true" />
                    <input
                      id="place-search"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="e.g. shappata role, pharmacy, mobile repair"
                      autoComplete="off"
                      enterKeyHint="search"
                      maxLength={100}
                      className="min-w-0 flex-1 bg-transparent py-3.5 font-display text-base text-ink outline-none placeholder:font-sans placeholder:text-sm placeholder:text-ink-mute/80 sm:text-lg"
                    />
                  </div>
                  <button type="submit" className="btn-accent shrink-0 py-3 sm:px-7">
                    Search
                  </button>
                </div>
              </form>

              {/* Try terms */}
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-ink-mute uppercase">
                  Try
                </span>
                {EXAMPLES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => applyExample(term)}
                    className={`cursor-pointer text-[13px] font-medium underline decoration-2 underline-offset-4 transition ${
                      search === term
                        ? 'text-vermilion-dark decoration-vermilion'
                        : 'text-ink-soft decoration-ink/20 hover:text-ink hover:decoration-vermilion'
                    }`}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Location + categories panel */}
            <aside className="relative min-w-0 rounded-xl border-[1.5px] border-ink bg-cream p-4 shadow-[6px_6px_0_0_var(--color-sand)] sm:p-5">
              <div className="flex items-start justify-between gap-4 border-b border-ink/12 pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium tracking-[0.18em] text-ink-mute uppercase">
                    Searching around
                  </p>
                  <p className="mt-1.5 flex items-start gap-2 font-display text-xl leading-tight font-bold text-ink">
                    <MapPin size={18} className="mt-1 shrink-0 text-vermilion" aria-hidden="true" />
                    <span className="min-w-0 break-words">{center.label}</span>
                  </p>
                </div>
                <span className="shrink-0 rounded border border-teal/30 bg-teal/10 px-2 py-1 font-mono text-[9px] font-medium tracking-[0.12em] text-teal uppercase">
                  Live map
                </span>
              </div>

              <div className="mt-4">
                <span className="label">Or jump anywhere</span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="min-w-0 flex-1">
                    <AreaSearch
                      onSelect={handleAreaSelect}
                      placeholder="City, area or landmark…"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={locating}
                    className="btn-ghost shrink-0 justify-center px-3.5 py-2.5 text-[13px]"
                  >
                    {locating ? (
                      <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Crosshair size={15} aria-hidden="true" />
                    )}
                    {locating ? 'Locating…' : 'Use my location'}
                  </button>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                  <Info size={13} className="mt-0.5 shrink-0 text-vermilion" aria-hidden="true" />
                  <span>
                    {usingGps ? 'Using your current location' : 'Showing'} around{' '}
                    <span className="font-semibold text-ink">{center.label}</span> — change the
                    radius or area anytime.
                  </span>
                </p>
              </div>

              <div className="mt-4 border-t border-ink/12 pt-4">
                <span className="label">Browse by category</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectCategory('')}
                    aria-pressed={category === ''}
                    className={`chip ${category === '' ? 'chip-active' : ''}`}
                  >
                    All
                  </button>
                  {PLACE_CATEGORIES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => selectCategory(item.value)}
                      aria-pressed={category === item.value}
                      className={`chip ${category === item.value ? 'chip-active' : ''}`}
                    >
                      <CategoryIcon category={item.value} size={13} />
                      {item.short}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Results: list + live map */}
      <section
        id="nearby"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-8 pb-14 sm:px-6 sm:pt-10 sm:pb-16"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">Nearby index</p>
            <h2 className="mt-1.5 font-display text-2xl leading-tight font-bold tracking-tight break-words text-ink sm:text-3xl">
              {resultsTitle}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <p className="text-sm text-ink-soft" aria-live="polite">
                {resultsSummary}
              </p>
              {status === 'success' && liveLoading && (
                <span className="inline-flex items-center gap-1.5 rounded border border-teal/30 bg-teal/10 px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.1em] text-teal uppercase">
                  <Loader2 size={10} className="animate-spin" aria-hidden="true" />
                  Checking OpenStreetMap…
                </span>
              )}
              {liveInfo && (
                <span className="inline-flex items-center gap-1.5 rounded border border-teal/30 bg-teal/10 px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.1em] text-teal uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal" aria-hidden="true" />
                  OpenStreetMap ·{' '}
                  {liveInfo.imported > 0 ? `+${liveInfo.imported} new` : `${liveInfo.fetched} found`}
                </span>
              )}
            </div>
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
                className="inline-flex items-center gap-1.5 px-1 py-1 font-mono text-[10px] font-medium tracking-[0.1em] text-ink-soft uppercase underline decoration-ink/20 decoration-2 underline-offset-4 transition hover:text-ink hover:decoration-vermilion"
              >
                <Download size={13} aria-hidden="true" /> Log in to import nearby shops
              </Link>
            )}
          </div>
        </div>

        {locationNote && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-teal/25 bg-teal/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-ink-soft sm:text-[13px]">
            <Info size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden="true" />
            <span>{locationNote}</span>
          </p>
        )}

        {importNotice && (
          <p
            role="status"
            className={`mt-4 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
              importNotice.type === 'err'
                ? 'border-vermilion/30 bg-vermilion/10 text-vermilion-dark'
                : 'border-teal/25 bg-teal/[0.07] text-ink-soft'
            }`}
          >
            <span>{importNotice.text}</span>
            <button
              type="button"
              onClick={() => setImportNotice(null)}
              className="shrink-0 cursor-pointer font-mono text-[10px] tracking-wide uppercase underline underline-offset-2 hover:text-ink"
            >
              Dismiss
            </button>
          </p>
        )}

        {/* Mobile list / map switch */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border-[1.5px] border-ink bg-cream p-1 shadow-[2px_2px_0_0_rgb(27_23_18_/_0.18)] lg:hidden">
          <button
            type="button"
            onClick={() => setMobileView('list')}
            aria-pressed={mobileView === 'list'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition ${
              mobileView === 'list' ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-sand hover:text-ink'
            }`}
          >
            <List size={15} aria-hidden="true" /> List
            {pagination ? <span className="text-xs font-medium opacity-70">({total})</span> : null}
          </button>
          <button
            type="button"
            onClick={() => setMobileView('map')}
            aria-pressed={mobileView === 'map'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition ${
              mobileView === 'map' ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-sand hover:text-ink'
            }`}
          >
            <MapIcon size={15} aria-hidden="true" /> Map
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
          {/* List column */}
          <div className={mobileView === 'map' ? 'hidden lg:block' : ''}>
            {showSkeletons && (
              <div className="space-y-3" aria-label="Loading places" aria-busy="true">
                {SKELETONS.map((item) => (
                  <div
                    key={item}
                    className="h-[7.25rem] animate-pulse rounded-xl border-[1.5px] border-ink/10 bg-cream/70 sm:h-32"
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
                  Couldn&apos;t load places
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{error}</p>
                <button type="button" onClick={triggerReload} className="btn-ghost btn-sm mt-1">
                  Try again
                </button>
              </div>
            )}

            {status === 'success' && !liveLoading && items.length === 0 && (
              <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center sm:py-14">
                <span className="grid h-12 w-12 place-items-center rounded-lg border-[1.5px] border-ink/20 bg-paper text-ink-soft">
                  <Compass size={22} aria-hidden="true" />
                </span>
                <h3 className="font-display text-lg font-bold text-ink">Nothing here yet</h3>
                <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
                  {liveError
                    ? 'OpenStreetMap is busy right now, so live results could not be fetched. Please try again in a moment.'
                    : search || category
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
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border-[1.5px] border-ink/15 bg-cream px-3 py-2.5">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => goToPage(pagination.page - 1)}
                      className="btn-ghost btn-sm"
                    >
                      <ChevronLeft size={15} aria-hidden="true" /> Previous
                    </button>
                    <span className="font-mono text-[10px] tracking-[0.12em] text-ink-soft uppercase sm:text-xs">
                      Page <span className="font-semibold text-ink">{pagination.page}</span> of{' '}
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
            {status === 'success' && !showSkeletons && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border-[1.5px] border-dashed border-ink/25 bg-cream/60 px-4 py-3.5">
                <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
                  Know a hidden gem here?{' '}
                  <span className="font-medium text-ink">Put it on the map for everyone.</span>
                </p>
                <Link
                  to="/places/new"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-vermilion-dark transition hover:text-ink sm:text-sm"
                >
                  <Plus size={15} aria-hidden="true" /> Add a place
                </Link>
              </div>
            )}
          </div>

          {/* Map column */}
          <div className={mobileView === 'list' ? 'hidden lg:block' : ''}>
            <div className="relative isolate h-[62vh] min-h-[360px] overflow-hidden rounded-xl border-[1.5px] border-ink bg-sand shadow-[5px_5px_0_0_rgb(27_23_18_/_0.85)] lg:sticky lg:top-[5.5rem] lg:h-[calc(100dvh-7.5rem)] lg:max-h-[780px] lg:min-h-[520px]">
              <MapView
                center={{ lat: center.lat, lng: center.lng }}
                places={items}
                selectedId={selectedId}
                onSelect={(place) => setSelectedId(place._id)}
                me={usingGps ? { lat: center.lat, lng: center.lng } : null}
                radiusKm={usingGps ? radius : null}
                zoom={radius <= 2 ? 15 : radius <= 5 ? 14 : radius <= 10 ? 13 : 11}
              />

              <div className="pointer-events-none absolute bottom-4 left-3 z-[800] rounded-md border-[1.5px] border-ink bg-cream/95 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.08em] text-ink uppercase shadow-[2px_2px_0_0_rgb(27_23_18_/_0.35)]">
                {status === 'success'
                  ? `${items.length} of ${total} shown · ${radius} km`
                  : `Within ${radius} km`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="relative overflow-hidden rounded-xl border-[1.5px] border-ink bg-ink px-5 py-10 text-center text-paper shadow-[6px_6px_0_0_var(--color-vermilion)] sm:px-12 sm:py-12">
          <svg
            className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 text-paper/[0.06]"
            viewBox="0 0 100 100"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M50 2l11 37 37 11-37 11-11 37-11-37L2 50l37-11z" />
          </svg>
          <p className="relative font-mono text-[10px] font-medium tracking-[0.22em] text-vermilion uppercase">
            Open data, open map
          </p>
          <h2 className="relative mt-3 font-display text-2xl font-bold text-cream sm:text-4xl">
            Built for wherever you are.
          </h2>
          <p className="relative mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-paper/70 sm:text-base">
            TALASH runs on free, open data — OpenStreetMap places, Photon &amp; Nominatim area
            search and free map tiles. No paid APIs, no ads, no tracking. Add places, review what
            you try and help your neighbourhood get discovered.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/places/new" className="btn-accent">
              <Plus size={16} aria-hidden="true" /> Add a place — it&apos;s free
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-md border-[1.5px] border-paper/40 px-5 py-2.5 text-sm font-semibold text-paper transition hover:border-paper hover:bg-paper hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-vermilion/60"
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
