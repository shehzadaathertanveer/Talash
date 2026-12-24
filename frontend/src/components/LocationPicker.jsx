import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { glyphSvg } from '../utils/glyphs.js';
import BaseTileLayer from './BaseTileLayer.jsx';

const pickIcon = L.divIcon({
  className: 'talash-pin',
  html: `<div class="talash-pin-inner is-active" style="--pin:#1b1712"><span>${glyphSvg('other')}</span></div>`,
  iconSize: [36, 46],
  iconAnchor: [18, 44],
});

const ClickHandler = ({ onPick }) => {
  useMapEvents({
    click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });
  return null;
};

const FlyTo = ({ value }) => {
  const map = useMap();
  const lat = value?.lat;
  const lng = value?.lng;

  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const currentZoom = Number(map.getZoom());
    const targetZoom = Math.max(Number.isFinite(currentZoom) ? currentZoom : 0, 15);
    map.flyTo([lat, lng], targetZoom, { duration: 0.6 });
  }, [lat, lng, map]);

  return null;
};

// Map where the visitor taps (or drags the pin) to choose a place's coordinates
const LocationPicker = ({ value, onChange, center }) => {
  return (
    <MapContainer
      center={[value?.lat ?? center.lat, value?.lng ?? center.lng]}
      zoom={value ? 15 : 12}
      className="h-full w-full"
    >
      <BaseTileLayer />
      <ClickHandler onPick={onChange} />
      <FlyTo value={value} />
      {value ? (
        <Marker
          position={[value.lat, value.lng]}
          icon={pickIcon}
          draggable
          eventHandlers={{
            dragend: (event) => {
              const { lat, lng } = event.target.getLatLng();
              onChange({ lat, lng });
            },
          }}
        />
      ) : null}
    </MapContainer>
  );
};

export default LocationPicker;
