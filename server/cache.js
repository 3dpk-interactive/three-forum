const entries = new Map();

export function cached(key, ttlSeconds, loader) {
  const now = Date.now();
  const existing = entries.get(key);
  if (existing && existing.expiresAt > now) return existing.promise;

  const promise = Promise.resolve().then(loader).catch((error) => {
    entries.delete(key);
    throw error;
  });

  entries.set(key, { promise, expiresAt: now + ttlSeconds * 1000 });
  return promise;
}
