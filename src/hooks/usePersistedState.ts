import { useCallback, useState } from 'react';

/**
 * State backed by localStorage.
 *
 * `isValid` guards against stored values left behind by an older build or by a
 * user editing storage by hand — anything unrecognised falls back to the
 * default rather than putting the UI into an impossible state.
 */
export function usePersistedState<T>(
  storageKey: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === null) return fallback;

      const parsed: unknown = JSON.parse(stored);
      return isValid(parsed) ? parsed : fallback;
    } catch {
      // Private browsing modes and disabled storage both throw here.
      return fallback;
    }
  });

  const update = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Preference just won't survive a reload; not worth interrupting the user.
      }
    },
    [storageKey],
  );

  return [value, update];
}
