import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { getCategory } from '../utils/constants.js';
import { formatDistance, formatPriceLevel, placeCoords } from '../utils/format.js';
import { glyphSvg } from '../utils/glyphs.js';
import BaseTileLayer from './BaseTileLayer.jsx';
import CategoryIcon from './CategoryIcon.jsx';
import { Stars } from './StarRating.jsx';

const makePinIcon = (category, active) =>
  L.divIcon({
    className: 'talash-pin',
    html: `<div class="talash-pin-inner${active ? ' is-active' : ''}" style="--pin:${category.pin}"><span>${glyphSvg(category.value)}</span></div>`,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40],
  });

const userDotIcon = L.divIcon({
  className: 'talash-user-dot-wrap',
  html: '<div class="talash-user-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// Keeps the Leaflet view in sync with the active search area and selected place
const MapController = ({ center, selected }) => {
  const map = useMap();

  // Leaflet needs to re-measure its container when it becomes visible or resizes
  // (e.g. switching from the List tab to the Map tab on mobile).
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [center.lat, center.lng, map]);

  const selectedLat = Number(selected?.lat);
  const selectedLng = Number(selected?.lng);
  const selectedKey = selected?.id;
  const hasTarget = Number.isFinite(selectedLat) && Number.isFinite(selectedLng);

  useEffect(() => {
    if (!hasTarget) return;
    const currentZoom = Number(map.getZoom());
    const targetZoom = Math.max(Number.isFinite(currentZoom) ? currentZoom : 0, 15);
    if (!Number.isFinite(targetZoom)) return;
    map.flyTo([selectedLat, selectedLng], targetZoom, { duration: 0.7 });
  }, [hasTarget, selectedLat, selectedLng, selectedKey, map]);

  return null;
};

const MapView = ({
  center,
  places = [],
  selectedId = null,
  onSelect,
  me = null,
  radiusKm = null,
  zoom = 13,
  interactive = true,
}) => {
  const markers = useMemo(
    () =>
      places
        .map((place) => {
          const coords = placeCoords(place);
          return coords
            ? { place, coords, category: getCategory(place.category), active: place._id === selectedId }
            : null;
        })
        .filter(Boolean),
    [places, selectedId],
  );

  const selectedCoords = useMemo(() => {
    const hit = markers.find((marker) => marker.active);
    return hit ? { lat: hit.coords.lat, lng: hit.coords.lng, id: hit.place._id } : null;
  }, [markers]);

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom={interactive}
      dragging={interactive}
      className="h-full w-full"
    >
      <BaseTileLayer />
      <MapController center={center} selected={selectedCoords} />

      {me && radiusKm ? (
        <Circle
          center={[me.lat, me.lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: '#1f6b60',
            weight: 1.5,
            opacity: 0.7,
            dashArray: '5 6',
            fillColor: '#1f6b60',
            fillOpacity: 0.05,
          }}
        />
      ) : null}
      {me ? (
        <Marker position={[me.lat, me.lng]} icon={userDotIcon} interactive={false} zIndexOffset={400} />
      ) : null}

      {markers.map(({ place, coords, category, active }) => (
        <Marker
          key={place._id}
          position={[coords.lat, coords.lng]}
          icon={makePinIcon(category, active)}
          zIndexOffset={active ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(place) }}
        >
          <Popup>
            <div className="talash-popup">
              <p className="talash-popup-title">{place.name}</p>
              <div className="talash-popup-rating">
                {place.reviewCount > 0 ? (
                  <>
                    <Stars value={place.rating} size={12} />
                    <strong>{Number(place.rating).toFixed(1)}</strong>
                    <span>({place.reviewCount})</span>
                  </>
                ) : (
                  <span>No reviews yet</span>
                )}
              </div>
              <div className="talash-popup-meta">
                <CategoryIcon category={category.value} size={12} className="inline align-[-2px]" />{' '}
                {category.short} · {formatPriceLevel(place.priceLevel)}
                {place.distanceKm != null ? ` · ${formatDistance(place.distanceKm)} away` : ''}
              </div>
              <Link to={`/places/${place._id}`} className="talash-popup-link">
                View details →
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default MapView;
