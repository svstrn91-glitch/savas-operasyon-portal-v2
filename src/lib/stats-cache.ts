import 'server-only';

interface StatsCacheEntry {
  data: unknown;
  expiresAt: number;
}

declare global {
  var __salkeStatsCache: Map<string, StatsCacheEntry> | undefined;
}

const STATS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_STATS_CACHE_ENTRIES = 100;

function getCache(): Map<string, StatsCacheEntry> {
  if (!global.__salkeStatsCache) {
    global.__salkeStatsCache = new Map();
  }
  return global.__salkeStatsCache;
}

export function getCachedStats<T>(key: string): T | null {
  const cache = getCache();
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setCachedStats(key: string, data: unknown): void {
  const cache = getCache();
  if (cache.size >= MAX_STATS_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, {
    data,
    expiresAt: Date.now() + STATS_CACHE_TTL_MS,
  });
}

export function invalidateStatsCache(): void {
  getCache().clear();
}
