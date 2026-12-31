import { describe, expect, it } from 'vitest';
import {
  PWA_DISMISS_COOLDOWN_MS,
  PWA_DISMISS_STORAGE_KEY,
  isIosSafariBrowser,
  isWithinDismissCooldown,
  saveDismissTimestamp,
} from './installPromptUtils';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('installPromptUtils', () => {
  it('detects iOS Safari and excludes Chrome/Firefox/Edge on iOS and Android', () => {
    const iphoneSafari =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    const ipadDesktopUaSafari =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
    const iphoneChrome =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1';
    const androidChrome =
      'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

    expect(isIosSafariBrowser(iphoneSafari, 5)).toBe(true);
    expect(isIosSafariBrowser(ipadDesktopUaSafari, 5)).toBe(true);
    expect(isIosSafariBrowser(ipadDesktopUaSafari, 0)).toBe(false);
    expect(isIosSafariBrowser(iphoneChrome, 5)).toBe(false);
    expect(isIosSafariBrowser(androidChrome, 5)).toBe(false);
  });

  it('persists dismissal timestamp and enforces 7-day cooldown', () => {
    const storage = createMemoryStorage();
    const baseTime = 1_700_000_000_000;

    expect(isWithinDismissCooldown(baseTime, storage)).toBe(false);

    saveDismissTimestamp(baseTime, storage);
    expect(storage.getItem(PWA_DISMISS_STORAGE_KEY)).toBe(String(baseTime));

    expect(isWithinDismissCooldown(baseTime + 1000, storage)).toBe(true);
    expect(
      isWithinDismissCooldown(baseTime + PWA_DISMISS_COOLDOWN_MS - 1, storage),
    ).toBe(true);
    expect(
      isWithinDismissCooldown(baseTime + PWA_DISMISS_COOLDOWN_MS, storage),
    ).toBe(false);
  });
});
