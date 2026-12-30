export const SAVED_STORAGE_KEY = "quinntyne.toronto-events.saved.v1";

export interface StorageReadResult {
  ids: string[];
  available: boolean;
}

export function readSavedIds(validIds: Set<string>): StorageReadResult {
  if (typeof window === "undefined") {
    return { ids: [], available: true };
  }
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return { ids: [], available: true };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { ids: [], available: true };
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && validIds.has(item) && !seen.has(item)) {
        seen.add(item);
        ids.push(item);
      }
    }
    return { ids, available: true };
  } catch {
    return { ids: [], available: false };
  }
}

export function writeSavedIds(ids: string[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}
