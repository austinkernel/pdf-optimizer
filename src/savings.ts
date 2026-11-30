/**
 * Running total of bytes saved, kept only in this browser's localStorage on
 * this device. Nothing about documents is stored: just one number.
 *
 * Counted when a compressed copy is actually saved or shared (not merely
 * produced), once per result. The live and preview apps share one origin, so
 * the key includes the app's path to keep the two totals separate.
 */

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStore(): KeyValueStore | null {
  try {
    return window.localStorage;
  } catch {
    return null; // storage disabled (private mode, settings)
  }
}

function defaultKey(): string {
  return `pdfopt.savedBytes:${new URL("./", location.href).pathname}`;
}

const listeners = new Set<(bytes: number) => void>();

export function readSaved(store: KeyValueStore | null = defaultStore(), key = defaultKey()): number {
  try {
    const n = Number(store?.getItem(key) ?? 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** Adds `bytes` (ignored unless positive) and returns the new total. */
export function addSaved(bytes: number, store: KeyValueStore | null = defaultStore(), key = defaultKey()): number {
  const current = readSaved(store, key);
  if (!(bytes > 0) || !Number.isFinite(bytes)) return current;
  const next = current + Math.floor(bytes);
  try {
    store?.setItem(key, String(next));
  } catch {
    return current; // quota or disabled storage: keep showing the old total
  }
  for (const l of listeners) l(next);
  return next;
}

export function resetSaved(store: KeyValueStore | null = defaultStore(), key = defaultKey()): void {
  try {
    store?.removeItem(key);
  } catch {
    /* ignore */
  }
  for (const l of listeners) l(0);
}

export function subscribeSaved(l: (bytes: number) => void): () => void {
  listeners.add(l);
  l(readSaved());
  return () => listeners.delete(l);
}
