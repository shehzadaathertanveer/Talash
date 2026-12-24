// Tiny in-memory TTL cache so free upstream services (Overpass, Photon, Nominatim)
// are not hit repeatedly for the same query.
const store = new Map();
const MAX_ENTRIES = 500;

export const cacheGet = (key) => {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
};

export const cacheSet = (key, value, ttlMs) => {
  if (store.size >= MAX_ENTRIES) {
    for (const [entryKey, entry] of store) {
      if (Date.now() > entry.expiresAt) store.delete(entryKey);
    }
    if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
};

export const cached = async (key, ttlMs, loader) => {
  const hit = cacheGet(key);
  if (hit !== null) return hit;
  const value = await loader();
  cacheSet(key, value, ttlMs);
  return value;
};
