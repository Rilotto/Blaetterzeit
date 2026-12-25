// Öffnen des Speichers vor dem Start der App (REQ-189).
import { useCallback, useEffect, useRef, useState } from 'react';
import { speicherOeffnen as standardOeffnen, speicherOeffnenNoetig } from '@/storage';

/** Versuche beim Start: der erste und eine stille Wiederholung. */
const VERSUCHE_BEIM_START = 2;

export interface Speicherstart {
  /** Die App darf starten. */
  offen: boolean;
  /** Mindestens ein Durchgang ist gescheitert: Speicherwarnung zeigen. */
  gescheitert: boolean;
  /** Ein Versuch läuft. */
  laeuft: boolean;
  /** „Erneut versuchen“: ein weiterer Versuch. */
  erneut: () => void;
}

/**
 * Öffnet den Speicher über `oeffnen`; ohne Angabe in Android die Datenbank. Im Web ist er sofort offen, schon beim ersten
 * Zeichnen. Bewusst ohne Zeitlimit: Eine lange Migration ist kein Fehler.
 */
export function useSpeicherstart(oeffnen?: () => Promise<void>): Speicherstart {
  const [zustand, setZustand] = useState(() => ({
    offen: oeffnen === undefined && !speicherOeffnenNoetig(),
    gescheitert: false,
    laeuft: true,
  }));
  const aktuell = useRef(oeffnen ?? standardOeffnen);
  // Nie zwei Versuche gleichzeitig (Doppeltipp, doppelte Effekte im StrictMode).
  const beschaeftigt = useRef(false);

  const versuchen = useCallback(async (versuche: number) => {
    if (beschaeftigt.current) return;
    beschaeftigt.current = true;
    setZustand((z) => ({ ...z, laeuft: true }));
    for (let i = 1; i <= versuche; i++) {
      try {
        await aktuell.current();
        beschaeftigt.current = false;
        setZustand({ offen: true, gescheitert: false, laeuft: false });
        return;
      } catch (fehler) {
        console.warn('Speicher konnte nicht geöffnet werden:', fehler);
      }
    }
    beschaeftigt.current = false;
    setZustand({ offen: false, gescheitert: true, laeuft: false });
  }, []);

  const starten = !zustand.offen && !zustand.gescheitert;
  useEffect(() => {
    if (starten) void versuchen(VERSUCHE_BEIM_START);
  }, [starten, versuchen]);

  return { ...zustand, erneut: () => void versuchen(1) };
}
