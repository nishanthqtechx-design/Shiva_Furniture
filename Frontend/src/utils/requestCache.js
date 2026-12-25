const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map();
const pendingRequests = new Map();

export function peekCachedRequest(key) {
  const entry = cache.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

export function getCachedRequest(key, request, { force = false } = {}) {
  if (!force) {
    const cachedValue = peekCachedRequest(key);
    if (cachedValue !== undefined) return Promise.resolve(cachedValue);
    const pendingRequest = pendingRequests.get(key);
    if (pendingRequest) return pendingRequest;
  }

  const pendingRequest = Promise.resolve()
    .then(request)
    .then((value) => {
      cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
      return value;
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
