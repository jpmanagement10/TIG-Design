export interface CacheEntry<T = any> {
  key: string;
  data: T;
  createdAt: number;
  ttlMs: number;
}

/**
 * AICache — High-performance in-memory cache with TTL expiry for embeddings, OCR outputs, vision analyses, and prompt optimizations.
 */
export class AICache {
  private static cacheMap = new Map<string, CacheEntry>();
  private static readonly DEFAULT_TTL_MS = 1000 * 60 * 60; // 1 hour default TTL

  public static get<T>(key: string): T | null {
    const entry = this.cacheMap.get(key);
    if (!entry) return null;

    if (Date.now() - entry.createdAt > entry.ttlMs) {
      this.cacheMap.delete(key);
      return null;
    }

    return entry.data as T;
  }

  public static set<T>(key: string, data: T, ttlMs = AICache.DEFAULT_TTL_MS): void {
    this.cacheMap.set(key, {
      key,
      data,
      createdAt: Date.now(),
      ttlMs,
    });
  }

  public static clear(): void {
    this.cacheMap.clear();
  }

  public static size(): number {
    return this.cacheMap.size;
  }
}
