import { useCallback, useState } from 'react';

// Thin wrapper around the browser Geolocation API (free, built into every device)
export const useGeolocation = () => {
  const [status, setStatus] = useState('idle'); // idle | locating | success | error
  const [error, setError] = useState('');

  const locate = useCallback(
    () =>
      new Promise((resolve, reject) => {
        if (!('geolocation' in navigator)) {
          const message = 'Location is not supported by this browser. Search for your area instead.';
          setError(message);
          setStatus('error');
          reject(new Error(message));
          return;
        }

        setStatus('locating');
        setError('');

        navigator.geolocation.getCurrentPosition(
          (position) => {
            setStatus('success');
            resolve({ lat: position.coords.latitude, lng: position.coords.longitude });
          },
          (geoError) => {
            const message =
              geoError.code === geoError.PERMISSION_DENIED
                ? 'Location permission was denied. No problem — search for your area or city above instead.'
                : 'Could not get your location right now. Try again or search for your area instead.';
            setError(message);
            setStatus('error');
            reject(new Error(message));
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
      }),
    [],
  );

  return { status, error, locate };
};
