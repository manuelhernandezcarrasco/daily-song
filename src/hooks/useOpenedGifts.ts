import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'daily-song:opened-dates';

function readStoredDates(): Set<string> {
  if (typeof window === 'undefined') {
    return new Set();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return new Set();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

function writeStoredDates(dates: Set<string>): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(dates)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export interface UseOpenedGiftsResult {
  openedDates: Set<string>;
  isOpened: (date: string) => boolean;
  openGift: (date: string) => void;
  resetOpened: () => void;
}

export function useOpenedGifts(): UseOpenedGiftsResult {
  const [openedDates, setOpenedDates] = useState<Set<string>>(() => readStoredDates());

  useEffect(() => {
    writeStoredDates(openedDates);
  }, [openedDates]);

  const isOpened = useCallback(
    (date: string) => openedDates.has(date),
    [openedDates],
  );

  const openGift = useCallback((date: string) => {
    setOpenedDates((prev) => {
      if (prev.has(date)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(date);
      return next;
    });
  }, []);

  const resetOpened = useCallback(() => {
    setOpenedDates(new Set());
  }, []);

  return {
    openedDates,
    isOpened,
    openGift,
    resetOpened,
  };
}
