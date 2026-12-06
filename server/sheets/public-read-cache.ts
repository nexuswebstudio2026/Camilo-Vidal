import { isTemporarySheetFailure } from './sheet-table.js';

const FRESH_MS = 20_000;
const STALE_MS = 2 * 60_000;
const ERROR_COOLDOWN_MS = 10_000;

interface Snapshot<T> {
  value?: T;
  savedAt: number;
  retryAt: number;
  error?: unknown;
  pending?: Promise<T>;
}

export class PublicSheetCache<Contents extends object> {
  private readonly entries = new Map<keyof Contents, Snapshot<Contents[keyof Contents]>>();

  invalidate(...keys: (keyof Contents)[]): void {
    if (!keys.length) this.entries.clear();
    for (const key of keys) this.entries.delete(key);
  }

  async read<Key extends keyof Contents>(
    key: Key,
    load: () => Promise<Contents[Key]>,
    fallback?: (value: Contents[Key]) => Contents[Key],
  ): Promise<Contents[Key]> {
    const entry: Snapshot<Contents[Key]> =
      (this.entries.get(key) as Snapshot<Contents[Key]> | undefined)
      ?? { savedAt: 0, retryAt: 0 };
    this.entries.set(key, entry);
    if (entry.pending) return entry.pending;
    const now = Date.now();
    if (entry.value !== undefined && now - entry.savedAt < FRESH_MS) return entry.value;
    const recover = (error: unknown) => {
      if (fallback && entry.value !== undefined && Date.now() - entry.savedAt < STALE_MS
          && this.entries.get(key) === entry && isTemporarySheetFailure(error)) {
        return fallback(entry.value);
      }
      throw error;
    };
    if (now < entry.retryAt) return recover(entry.error);
    entry.pending = load().then((value) => {
      if (this.entries.get(key) !== entry) return this.read(key, load, fallback);
      entry.value = value;
      entry.savedAt = Date.now();
      entry.retryAt = 0;
      entry.error = undefined;
      return value;
    }).catch((error: unknown) => {
      if (this.entries.get(key) === entry && isTemporarySheetFailure(error)) {
        entry.retryAt = Date.now() + ERROR_COOLDOWN_MS;
        entry.error = error;
      }
      return recover(error);
    }).finally(() => {
      entry.pending = undefined;
    });
    return entry.pending;
  }
}
