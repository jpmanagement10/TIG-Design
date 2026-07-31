/**
 * Interface contract for raw blob files storage (Images, SVGs, Videos).
 */
export interface BlobStore {
  saveBlob(key: string, data: Buffer, contentType: string): Promise<string>;
  deleteBlob(key: string): Promise<void>;
  getBlobUrl(key: string): Promise<string>;
}

/**
 * Interface contract for structured database metadata operations.
 */
export interface MetadataStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

/**
 * Interface contract for transient caching.
 */
export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  invalidate(key: string): Promise<void>;
}

/**
 * Interface contract for semantic vector operations (RAG memory retrieval).
 */
export interface VectorStore {
  upsertVector(id: string, values: number[], metadata: Record<string, any>): Promise<void>;
  queryVector(queryVector: number[], topK: number): Promise<IVectorResult[]>;
}

export interface IVectorResult {
  readonly id: string;
  readonly score: number;
  readonly metadata: Record<string, any>;
}

/**
 * Interface contract for append-only transaction history logging.
 */
export interface EventStore {
  appendEvent(streamId: string, eventJson: string, expectedVersion: number): Promise<void>;
  readStream(streamId: string): Promise<string[]>;
}
