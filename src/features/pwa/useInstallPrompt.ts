import { useCallback, useEffect, useState } from 'react';
import {
  isIosSafariBrowser,
  isWithinDismissCooldown,
  saveDismissTimestamp,
} from './installPromptUtils';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    (window.navigator as NavigatorWithStandalone).standalone === true;
  return mediaStandalone || iosStandalone;
}

export interface UseInstallPromptResult {
  canShowBanner: boolean;
  isIosSafari: boolean;
  promptInstall: () => Promise<void>;
  dismissBanner: () => void;
}

export function useInstallPrompt(): UseInstallPromptResult {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [isDismissed, setIsDismissed] = useState<boolean>(() =>
    isWithinDismissCooldown(),
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const isIosSafari =
    typeof window !== 'undefined' &&
    isIosSafariBrowser(
      window.navigator.userAgent,
      window.navigator.maxTouchPoints ?? 0,
    );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;

    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleDisplayModeChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleDisplayModeChange);
      }
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', handleDisplayModeChange);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(handleDisplayModeChange);
        }
      }
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
  }, [deferredPrompt]);

  const dismissBanner = useCallback(() => {
    saveDismissTimestamp();
    setIsDismissed(true);
  }, []);

  const canShowBanner =
    !isInstalled && !isDismissed && (deferredPrompt !== null || isIosSafari);

  return {
    canShowBanner,
    isIosSafari,
    promptInstall,
    dismissBanner,
  };
}
