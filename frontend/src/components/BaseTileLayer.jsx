import { useRef, useState } from 'react';
import { TileLayer } from 'react-leaflet';
import { TILE_SOURCES } from '../utils/constants.js';

// Free Esri Dark Gray Canvas tiles (base + place labels) with an automatic switch
// to OpenTopoMap if several tiles fail to load (e.g. a tile CDN is blocked).
const BaseTileLayer = () => {
  const [source, setSource] = useState(TILE_SOURCES.dark);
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
