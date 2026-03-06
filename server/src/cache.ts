interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class TTLCache<T> {
  private store = new Map<string, CacheEntry<T>>();

  set(key: string, data: T, ttlMs: number): void {
    this.store.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  get(key: string): { data: T; isStale: false } | { data: T; isStale: true } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      return { data: entry.data, isStale: true };
    }
    return { data: entry.data, isStale: false };
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (now > entry.expiresAt + 60_000) {
        this.store.delete(key);
      }
    }
  }
}

export const weatherCurrentCache = new TTLCache<unknown>();
export const weatherHourlyCache = new TTLCache<unknown>();

// Periodic cleanup every 5 minutes
setInterval(() => {
  weatherCurrentCache.cleanup();
  weatherHourlyCache.cleanup();
}, 5 * 60 * 1000);
