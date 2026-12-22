// Android-Zurück-Taste für Blätter und Fenster, die sich darüber schließen lassen (REQ-030).
//  - Android-APK: Ereignis „backButton“ von @capacitor/app. Der Listener ist nur registriert,
//    solange ein Fenster angezeigt wird; sonst gilt das bisherige Standardverhalten.
//  - Web/Prototyp: eigener Verlaufseintrag; „Zurück“ im Browser (auch die Android-Taste im
//    Browser) löst `popstate` aus. Tests lösen die Taste per `popstate`-Ereignis aus.
//
// Verspätetes `popstate` (Befund H4, Sprint 05): Wird ein Fenster über X, Ziehen oder Außen geschlossen,
// entfernt `history.back()` den eigenen Verlaufseintrag – das zugehörige `popstate` kommt aber erst
// später (asynchron). Öffnet der Nutzer sofort ein neues Fenster, hätte dieses Ereignis das neue Fenster
// geschlossen, und das neue Fenster hätte keinen eigenen Eintrag angelegt (der alte stand noch oben).
// Abhilfe: Jeder Eintrag trägt ein eigenes Kennzeichen. Solange ein selbst ausgelöstes „Zurück“ noch
// aussteht, legt ein neues Fenster seinen Eintrag erst danach an, und das verspätete `popstate` wird
// abgefangen, bevor es ein Fenster erreicht. Ein `popstate`, bei dem der verlassene Eintrag noch oben
// steht, stammt nicht von diesem „Zurück“ und wird normal zugestellt.
import { Capacitor } from '@capacitor/core';
import { useEffect, useRef, useState } from 'react';

const MARKE = 'bzZurueck';
/** Spätestens nach dieser Zeit gilt ein ausstehendes „Zurück“ als erledigt (Absicherung, falls kein popstate kommt). */
export const ZURUECK_FRIST_MS = 1000;

// Startwert zufällig: Nach einem Neuladen der Seite (bzw. erneutem Laden des Moduls) liegen im Verlauf noch
// Einträge mit Kennzeichen der vorherigen Instanz. Gleiche Kennzeichen würden ein verspätetes `popstate`
// fälschlich als echtes „Zurück“ zustellen und ein gerade geöffnetes Fenster schließen.
let naechstesKennzeichen = 1 + Math.floor(Math.random() * 1_000_000_000);
/** Kennzeichen der Einträge, deren Entfernen per history.back() ausgelöst wurde und noch aussteht. */
const ausstehend: number[] = [];
let warteschlange: (() => void)[] = [];
let frist: ReturnType<typeof setTimeout> | undefined;

const kennzeichenOben = (): unknown => (window.history.state as Record<string, unknown> | null)?.[MARKE];

function ausstehendErledigt() {
  ausstehend.length = 0;
  if (frist !== undefined) clearTimeout(frist);
  frist = undefined;
  const q = warteschlange;
  warteschlange = [];
  for (const f of q) f();
}

/** Führt `f` aus, sobald kein selbst ausgelöstes „Zurück“ mehr aussteht. */
function nachAusstehendem(f: () => void) {
  if (ausstehend.length === 0) f();
  else warteschlange.push(f);
}

function zurueckAusloesen(kennzeichen: number) {
  ausstehend.push(kennzeichen);
  if (frist !== undefined) clearTimeout(frist);
  frist = setTimeout(ausstehendErledigt, ZURUECK_FRIST_MS);
  window.history.back();
}

interface Belegung {
  /** Reihenfolge des ersten Renderns: ein Fenster über einem anderen hat die höhere Nummer. */
  nr: number;
  /** `true`, solange das Fenster nicht schon auf anderem Weg geschlossen wird. */
  offen: () => boolean;
  zurueck: () => void;
}

let naechsteNr = 1;
const belegungen = new Set<Belegung>();

/** Liegen mehrere Fenster übereinander, gilt die Taste nur dem obersten (REQ-171 AK-10, REQ-172 AK-5). */
function oberstesZurueck() {
  let oben: Belegung | undefined;
  for (const b of belegungen) if (b.offen() && (oben === undefined || b.nr > oben.nr)) oben = b;
  oben?.zurueck();
}

// Android: genau ein Listener für alle Fenster, nur solange eines offen ist. Je Fenster ein eigener Listener würde bei
// übereinanderliegenden Fenstern alle auf einmal schließen.
let nativEntfernen: (() => void) | undefined;
function nativAbgleichen() {
  if (belegungen.size === 0) {
    nativEntfernen?.();
    nativEntfernen = undefined;
    return;
  }
  if (nativEntfernen) return;
  let aktiv = true;
  let entfernen: (() => Promise<void>) | undefined;
  nativEntfernen = () => {
    aktiv = false;
    void entfernen?.();
  };
  void import('@capacitor/app')
    .then(({ App }) => App.addListener('backButton', oberstesZurueck))
    .then((h) => {
      if (aktiv) entfernen = () => h.remove();
      else void h.remove();
    })
    .catch((fehler: unknown) => console.warn('Zurück-Taste nicht verfügbar:', fehler));
}

// Einziger popstate-Listener: fängt ein verspätetes „Zurück“ ab, sonst gilt es dem obersten Fenster.
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (e) => {
    // Steht ein verlassener Eintrag noch oben, ist dies nicht das erwartete Ereignis (z. B. echte Zurück-Taste).
    if (ausstehend.length === 0 || ausstehend.includes(kennzeichenOben() as number)) {
      oberstesZurueck();
      return;
    }
    e.stopImmediatePropagation();
    ausstehend.shift();
    if (ausstehend.length === 0) ausstehendErledigt();
  });
}

/**
 * Ruft `beiZurueck` auf, wenn der Nutzer die Zurück-Taste betätigt und dieses Fenster das oberste ist. Gibt
 * `beiZurueck` `true` zurück, bleibt die Komponente offen (z. B. Rückkehr aus der Kamera ins Blatt) und die Taste
 * bleibt belegt. Liefert `verlassen`: vor dem Schließen auf anderem Weg (X, Hinzufügen, Herunterziehen) aufrufen,
 * damit im Web der eigene Verlaufseintrag entfernt wird.
 */
export function useZurueckTaste(beiZurueck: () => boolean | void): () => void {
  const handler = useRef(beiZurueck);
  const verlassen = useRef(false);
  const kennzeichen = useRef(0);
  // Beim ersten Rendern vergeben: übergeordnete Fenster rendern vor den Fenstern darin.
  const [nr] = useState(() => naechsteNr++);
  useEffect(() => {
    handler.current = beiZurueck;
  });

  useEffect(() => {
    verlassen.current = false;
    if (Capacitor.isNativePlatform()) {
      const belegung: Belegung = { nr, offen: () => !verlassen.current, zurueck: () => void handler.current() };
      belegungen.add(belegung);
      nativAbgleichen();
      return () => {
        belegungen.delete(belegung);
        nativAbgleichen();
      };
    }
    let beendet = false;
    const eintragAnlegen = () => {
      if (beendet || verlassen.current || kennzeichenOben() === kennzeichen.current) return;
      kennzeichen.current = naechstesKennzeichen++;
      window.history.pushState({ ...(window.history.state ?? {}), [MARKE]: kennzeichen.current }, '');
    };
    nachAusstehendem(eintragAnlegen);
    const belegung: Belegung = {
      nr,
      offen: () => !verlassen.current,
      zurueck: () => {
        if (handler.current() === true) nachAusstehendem(eintragAnlegen);
      },
    };
    belegungen.add(belegung);
    return () => {
      beendet = true;
      belegungen.delete(belegung);
    };
  }, [nr]);

  return () => {
    if (verlassen.current) return;
    verlassen.current = true;
    if (!Capacitor.isNativePlatform() && kennzeichen.current !== 0 && kennzeichenOben() === kennzeichen.current) {
      zurueckAusloesen(kennzeichen.current);
    }
  };
}
