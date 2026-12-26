const CACHE_PREFIX = "shiva:public-content:";

export function readPublicContentCache(key, isValid) {
  if (typeof window === "undefined") return null;

  const storageKey = `${CACHE_PREFIX}${key}`;
  try {
    const serialized = window.localStorage.getItem(storageKey);
    if (serialized === null) return null;

    const value = JSON.parse(serialized);
    if (isValid(value)) return value;

    window.localStorage.removeItem(storageKey);
    console.warn(`Discarded invalid public content cache "${key}".`);
  } catch (error) {
    try {
      window.localStorage.removeItem(storageKey);
    } catch (removeError) {
      console.warn(`Could not remove invalid public content cache "${key}":`, removeError);
    }
    console.warn(`Could not read public content cache "${key}":`, error);
  }

  return null;
}

export function writePublicContentCache(key, value) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not write public content cache "${key}":`, error);
  }
}
