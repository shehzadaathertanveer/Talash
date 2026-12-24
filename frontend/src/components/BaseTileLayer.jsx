import { useRef, useState } from 'react';
import { TileLayer } from 'react-leaflet';
import { TILE_SOURCES } from '../utils/constants.js';

// Free Esri Light Gray Canvas tiles (base + place labels) that sit quietly under the
// warm paper palette, with an automatic switch to OpenTopoMap if several tiles fail.
const BaseTileLayer = () => {
  const [source, setSource] = useState(TILE_SOURCES.light);
  const errors = useRef(0);

  const handleTileError = () => {
    errors.current += 1;
    if (errors.current >= 4 && source.key !== TILE_SOURCES.fallback.key) {
      errors.current = 0;
      setSource(TILE_SOURCES.fallback);
    }
  };

  return (
    <>
      <TileLayer
        key={`${source.key}-base`}
        url={source.url}
        attribution={source.attribution}
        maxZoom={source.maxZoom}
        eventHandlers={{ tileerror: handleTileError }}
      />
      {source.labelsUrl ? (
        <TileLayer
          key={`${source.key}-labels`}
          url={source.labelsUrl}
          maxZoom={source.maxZoom}
          zIndex={2}
        />
      ) : null}
    </>
  );
};

export default BaseTileLayer;
