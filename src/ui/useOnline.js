import { useSyncExternalStore } from 'react';

function subscribe(notify) {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => { window.removeEventListener('online', notify); window.removeEventListener('offline', notify); };
}

/** true mientras el aparato dice tener conexión. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine !== false, () => true);
