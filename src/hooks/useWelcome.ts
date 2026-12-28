import { useCallback, useState } from 'react';

const STORAGE_KEY = 'daily-song:welcomed';

function wasWelcomed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** The welcome notes show once per device. */
export function useWelcome() {
  const [showWelcome, setShowWelcome] = useState(() => !wasWelcomed());

  const finishWelcome = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore private browsing errors: the welcome simply shows again next time
    }
    setShowWelcome(false);
  }, []);

  return { showWelcome, finishWelcome };
}
