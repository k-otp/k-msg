import type {
  IdempotencyRecord,
  IdempotencySettlement,
  IdempotencyStore,
} from "./types.js";

export interface InMemoryIdempotencyStoreOptions {
  /**
   * Records kept before expired ones are dropped and then the oldest settled
   * ones are evicted. In-progress records are never evicted. Defaults to
   * 10,000.
   */
  maxEntries?: number;
  /** Clock, for tests. Defaults to `Date.now`. */
  now?: () => number;
}

/**
 * Idempotency store for one process. Records are lost on restart and are not
 * shared between instances; use a shared store when sends can come from more
 * than one process.
 */
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly records = new Map<string, IdempotencyRecord>();
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(options: InMemoryIdempotencyStoreOptions = {}) {
    this.maxEntries = Math.max(1, options.maxEntries ?? 10_000);
    this.now = options.now ?? Date.now;
  }

  async claim(
    record: IdempotencyRecord,
    now: number,
  ): Promise<IdempotencyRecord | undefined> {
    const current = this.records.get(record.key);
    if (current && current.expiresAt > now) return { ...current };

    this.records.delete(record.key);
    this.records.set(record.key, { ...record });
    this.evict(now);
    return undefined;
  }

  async settle(
    key: string,
    token: string,
    settlement: IdempotencySettlement,
  ): Promise<void> {
    const current = this.records.get(key);
    if (!current || current.token !== token) return;
    this.records.set(key, { ...current, ...settlement });
  }

  async release(key: string, token: string): Promise<void> {
    if (this.records.get(key)?.token === token) this.records.delete(key);
  }

  /** Number of records held, expired ones included until they are dropped. */
  get size(): number {
    return this.records.size;
  }

  private evict(now: number): void {
    if (this.records.size <= this.maxEntries) return;
    for (const [key, record] of this.records) {
      if (record.expiresAt <= now) this.records.delete(key);
    }
    // Map iterates in insertion order, so this drops the oldest first.
    for (const [key, record] of this.records) {
      if (this.records.size <= this.maxEntries) break;
      if (record.state !== "in_progress") this.records.delete(key);
    }
  }

  /** Drops expired records. */
  prune(): number {
    const now = this.now();
    let removed = 0;
    for (const [key, record] of this.records) {
      if (record.expiresAt <= now) {
        this.records.delete(key);
        removed += 1;
      }
    }
    return removed;
  }
}
