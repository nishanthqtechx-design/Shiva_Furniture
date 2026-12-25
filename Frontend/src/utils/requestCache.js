const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map();
const pendingRequests = new Map();

export function peekCachedRequest(key) {
  const entry = cache.get(key);
  return entry?.value;
}

export function getCachedRequest(key, request, { force = false } = {}) {
  const cachedEntry = cache.get(key);
  if (!force) {
    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      return Promise.resolve(cachedEntry.value);
    }
    const pendingRequest = pendingRequests.get(key);
    if (pendingRequest) return pendingRequest;
  }

  const pendingRequest = Promise.resolve()
    .then(request)
    .then((value) => {
      const now = Date.now();
      for (const [cachedKey, entry] of cache) {
        if (cachedKey !== key && entry.expiresAt <= now) cache.delete(cachedKey);
      }
      cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
      return value;
    })
    .catch((error) => {
      if (!cachedEntry) throw error;
      console.error(`Cached request refresh failed for "${key}":`, error);
      return cachedEntry.value;
    })
    .finally(() => {
      if (pendingRequests.get(key) === pendingRequest) pendingRequests.delete(key);
    });

  pendingRequests.set(key, pendingRequest);
  return pendingRequest;
}

export function createRequestCacheKey(endpoint, params = {}) {
  const sortedParams = Object.fromEntries(
    Object.entries(params).sort(([first], [second]) => first.localeCompare(second)),
  );
  return `${endpoint}?${JSON.stringify(sortedParams)}`;
}
