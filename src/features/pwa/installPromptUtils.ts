export const PWA_DISMISS_STORAGE_KEY = 'pwa_install_dismissed_at_v1';
export const PWA_DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export function isWithinDismissCooldown(
  nowMs = Date.now(),
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined'
    ? localStorage
    : null,
): boolean {
  if (!storage) return false;
  try {
    const raw = storage.getItem(PWA_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt) || dismissedAt <= 0) return false;
    return nowMs - dismissedAt < PWA_DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function saveDismissTimestamp(
  nowMs = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined'
    ? localStorage
    : null,
): void {
  if (!storage) return;
  try {
    storage.setItem(PWA_DISMISS_STORAGE_KEY, String(nowMs));
  } catch {
    // Ignorar errores de almacenamiento (p. ej. navegación privada estricta)
  }
}

export function isIosSafariBrowser(
  userAgent: string,
  maxTouchPoints = 0,
): boolean {
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);

  if (!isIosDevice) return false;

  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(userAgent);
  const isSafari = /Safari/i.test(userAgent);

  return isSafari && !isOtherIosBrowser;
}
