/**
 * Öffnet eine Adresse im externen Browser des Geräts (REQ-161). In der APK über das Capacitor-Plugin
 * @capacitor/browser (Browser des Systems), in der Web-App in einem neuen Browser-Tab (Auslegung REQ-161).
 * Die App ruft die Seite selbst nie ab.
 */
import { Capacitor } from '@capacitor/core';

export type ExternerBrowser = (url: string) => void | Promise<void>;

export const externOeffnen: ExternerBrowser = async (url) => {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url });
      return;
    } catch (fehler) {
      console.warn('Externer Browser nicht verfügbar:', fehler);
    }
  }
  if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};
