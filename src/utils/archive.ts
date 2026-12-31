import type { SavedLetterLink } from "@/src/types";

const STORAGE_KEY = "mirsal_saved_letters_v1";

export function loadSavedLetters(): SavedLetterLink[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedLetterLink[]) : [];
  } catch {
    return [];
  }
}

export function saveLetterLink(entry: SavedLetterLink) {
  try {
    const existing = loadSavedLetters().filter((item) => item.id !== entry.id);
    const updated = [entry, ...existing].slice(0, 50);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }
}

export function removeSavedLetter(editToken: string) {
  try {
    const existing = loadSavedLetters().filter((item) => item.editToken !== editToken);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}
