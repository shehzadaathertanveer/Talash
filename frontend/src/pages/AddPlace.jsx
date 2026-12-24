import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Crosshair, Loader2, MapPin } from 'lucide-react';
import LocationPicker from '../components/LocationPicker.jsx';
import PlaceForm from '../components/PlaceForm.jsx';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { geoService } from '../services/geo.service.js';
import { DEFAULT_CENTER } from '../utils/constants.js';

const AddPlace = () => {
  const navigate = useNavigate();
  const geo = useGeolocation();

  const [coords, setCoords] = useState(null);
  const [areaLabel, setAreaLabel] = useState('');
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const areaRequest = useRef(0);

  const describe = (next) => {
    const requestId = ++areaRequest.current;
    geoService
      .reverse(next.lat, next.lng)
      .then(({ label }) => {
        if (label && requestId === areaRequest.current) setAreaLabel(label);
      })
      .catch(() => {});
  };

  const handlePick = (next) => {
    areaRequest.current += 1;
    setCoords(next);
    setAreaLabel('');
    setGeoError('');
  };

  const handleUseMyLocation = async () => {
    setLocating(true);
    setGeoError('');
    try {
      const next = await geo.locate();
      setCoords(next);
      setAreaLabel('');
      describe(next);
    } catch (err) {
      setGeoError(err.message);
    } finally {
      setLocating(false);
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

      <div className="mt-5">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-lime-300/80 uppercase">
          Add a place
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Put a place on the map
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
          Know a great stall, shop or clinic that should be here? Drop a pin, add a few details and
          help people nearby find it.
        </p>
      </div>

      <div className="mt-7 grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
        {/* Map picker */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] lg:sticky lg:top-20">
          <div className="relative isolate h-72 w-full sm:h-96 lg:h-[430px]">
            <LocationPicker
              value={coords}
              onChange={handlePick}
              center={{ lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng }}
            />
          </div>

          <div className="space-y-3 border-t border-white/10 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating || geo.status === 'locating'}
                className="btn-ghost btn-sm"
              >
                {locating || geo.status === 'locating' ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Crosshair size={14} aria-hidden="true" />
                )}
                {locating || geo.status === 'locating' ? 'Locating…' : 'Use my location'}
              </button>

              {coords && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-300/25 bg-lime-300/10 px-2.5 py-1 font-mono text-[11px] text-lime-200">
                  <MapPin size={12} aria-hidden="true" />
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </span>
              )}
            </div>

            {areaLabel && (
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-zinc-300">
                <MapPin size={13} className="mt-0.5 shrink-0 text-lime-300" aria-hidden="true" />
                <span>
                  Near <span className="font-medium text-zinc-100">{areaLabel}</span>
                </span>
              </p>
            )}

            {geoError && (
              <p role="alert" className="text-xs leading-relaxed text-red-300">
                {geoError}
              </p>
            )}

            <p className="text-xs leading-relaxed text-zinc-500">
              <span className="font-medium text-zinc-400">Tap the map</span> to drop the pin, or{' '}
              <span className="font-medium text-zinc-400">drag the pin</span> to fine-tune the exact
              spot. Zoom in for precision.
            </p>
          </div>
        </section>

        {/* Form */}
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-white">Place details</h2>
          <p className="mt-1 text-sm text-zinc-400">
            You can add a place without a pin yet — just pick its location on the map first.
          </p>
          <div className="mt-5">
            <PlaceForm
              coords={coords}
              onCreated={(place) => navigate(`/places/${place._id}`, { replace: true })}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default AddPlace;
