import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { geoService } from '../services/geo.service.js';

// Debounced area / city autocomplete backed by free geocoders (Photon → Nominatim)
const AreaSearch = ({ onSelect, placeholder = 'Search an area, city or landmark…' }) => {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const blurTimer = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const query = term.trim();
    let cancelled = false;

    const timer = setTimeout(() => {
      if (query.length < 2) {
        setResults([]);
        setOpen(false);
        setLoading(false);
        setError('');
        return;
      }

      setLoading(true);
      setError('');
      geoService
        .search(query)
        .then((items) => {
          if (cancelled) return;
          setResults(items);
          setOpen(true);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setError('Area search is taking a break — try again in a moment.');
          setOpen(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 380);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  const pick = (item) => {
    onSelect({ lat: item.lat, lng: item.lng, label: item.label, name: item.name });
    setTerm('');
    setResults([]);
    setOpen(false);
    inputRef.current?.blur();
  };

  const showDropdown = open && term.trim().length >= 2;

  return (
    <div className="relative">
      <Search
        size={16}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="text"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => {
          clearTimeout(blurTimer.current);
          if (results.length > 0) setOpen(true);
        }}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        placeholder={placeholder}
        aria-label="Search for an area, city or landmark"
        autoComplete="off"
        className="input py-2.5 pl-10"
      />
      {loading && (
        <Loader2
          size={16}
          className="absolute top-1/2 right-3.5 -translate-y-1/2 animate-spin text-lime-300"
          aria-hidden="true"
        />
      )}

      {showDropdown && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
          {results.length > 0 ? (
            <ul className="max-h-72 overflow-y-auto py-1.5">
              {results.map((item, index) => (
                <li key={`${item.lat}-${item.lng}-${index}`}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(item)}
                    className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-white/5"
                  >
                    <MapPin size={15} className="mt-0.5 shrink-0 text-lime-300" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-zinc-100">
                        {item.name}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-zinc-400">
                        {item.label}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-xs text-zinc-400">
              {loading ? 'Searching…' : error || 'No matching places found. Try a city or area name.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default AreaSearch;
