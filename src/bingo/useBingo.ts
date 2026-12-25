import { useCallback, useEffect, useRef, useState } from 'react';
import { abgelaufeneEntwuerfe, bildIds, feldSetzen, neueKarte, type BingoFeld, type BingoKarte } from '@/domain/bingo';
import type { BingoRepository } from '@/storage';

export const NICHT_GESPEICHERT = 'Konnte nicht gespeichert werden. Bitte versuche es erneut.';

// Alle Zugriffe je Speicher laufen nacheinander, auch über einen Wechsel der Ansicht hinweg: Ein neuer Aufruf liest erst,
// wenn alle Änderungen gespeichert sind, und das Aufräumen verwaister Bilder trifft nie ein gerade abgelegtes Bild.
const warteschlangen = new WeakMap<BingoRepository, Promise<unknown>>();
function einreihen<T>(repo: BingoRepository, arbeit: () => Promise<T>): Promise<T> {
  const ergebnis = (warteschlangen.get(repo) ?? Promise.resolve()).then(arbeit);
  warteschlangen.set(repo, ergebnis.catch(() => undefined));
  return ergebnis;
}

const karteVon = (karten: readonly BingoKarte[], jahr: number): BingoKarte | undefined => karten.find((k) => k.jahr === jahr);
/** Setzt die Karte des Jahres; ohne Karte entfällt sie. */
const mitKarte = (karten: readonly BingoKarte[], jahr: number, karte: BingoKarte | undefined): readonly BingoKarte[] =>
  [...karten.filter((k) => k.jahr !== jahr), ...(karte ? [karte] : [])].sort((a, b) => a.jahr - b.jahr);

/** Liest den ganzen Stand; nach einem Fehler genau ein zweiter Versuch. */
async function lesen(repo: BingoRepository): Promise<{ karten: BingoKarte[]; unlesbar: number[] }> {
  const versuch = async () => ({ karten: await repo.alle(), unlesbar: await repo.unlesbareJahre() });
  return versuch().catch((f: unknown) => {
    console.warn('Bingokarten nicht lesbar, zweiter Versuch:', f);
    return versuch();
  });
}

/** Löscht abgelaufene Entwürfe (REQ-186, AK-9) und Bilder ohne Karte (REQ-182, AK-9). */
async function aufraeumen(repo: BingoRepository, abgelaufen: readonly BingoKarte[], bleiben: readonly BingoKarte[], unlesbar: readonly number[]): Promise<void> {
  for (const k of abgelaufen) await repo.loeschen(k.jahr);
  // Welche Bilder eine unlesbare Karte braucht, ist unbekannt.
  if (unlesbar.length > 0) return;
  const benutzt = new Set(bleiben.flatMap(bildIds));
  for (const id of await repo.bildListe()) if (!benutzt.has(id)) await repo.bildLoeschen(id);
}

export interface Bingo {
  /** Alle Karten nach Jahr; `undefined`, solange sie laden oder wenn das Laden gescheitert ist. */
  karten: readonly BingoKarte[] | undefined;
  /** Laden gescheitert: Der Stand ist unbekannt, nichts lässt sich ändern. */
  ladefehler: boolean;
  /** Ob die Karte des Jahres nicht gelesen werden konnte; sie lässt sich dann weder ändern noch neu anlegen. */
  nichtGeladen: (jahr: number) => boolean;
  erneutLaden: () => void;
  /** Die letzte Änderung ließ sich nicht speichern und wurde zurückgenommen; gilt bis zur nächsten Änderung. */
  speicherfehler: boolean;
  /** Geladene Bilder der Karten je Bildkennung (Data-URL). */
  bilder: Readonly<Record<string, string>>;
  /** Ändert die Karte des Jahres (ohne Karte: eine neue leere) und speichert sofort; gleiche Karte = nichts tun. */
  aendern: (jahr: number, aenderung: (karte: BingoKarte) => BingoKarte) => void;
  /** Legt ein neues Bild ab und setzt damit das Feld; `false`, wenn sich Bild oder Karte nicht speichern ließ. */
  feldMitBild: (jahr: number, index: number, text: string, art: 'bild' | 'galerieSticker', bild: string) => Promise<boolean>;
  /** Löscht die Karte samt Bildern. */
  loeschen: (jahr: number) => void;
}

/** Bingokarten der App über die Repository-Schnittstelle (ADR-0002); Startseite und Bingo-Seite teilen denselben Stand. */
export function useBingo(repo: BingoRepository, uhr: () => Date): Bingo {
  const [karten, setKarten] = useState<readonly BingoKarte[] | undefined>(undefined);
  const [bilder, setBilder] = useState<Readonly<Record<string, string>>>({});
  const [ladefehler, setLadefehler] = useState(false);
  const [unlesbar, setUnlesbar] = useState<readonly number[]>([]);
  const [speicherfehler, setSpeicherfehler] = useState(false);
  // Aktueller Stand für Änderungen, die ohne Neuzeichnen dazwischen aufeinander folgen.
  const stand = useRef<readonly BingoKarte[]>([]);
  /** Zuletzt gespeicherter Stand; darauf fällt die Anzeige nach einem Speicherfehler zurück. */
  const gespeichert = useRef<readonly BingoKarte[]>([]);
  /** Jahre, die sich nicht ändern lassen; `null`, solange nichts geladen ist (dann gar keines). */
  const gesperrt = useRef<readonly number[] | null>(null);
  const angefragt = useRef(new Set<string>());
  const uhrRef = useRef(uhr);
  useEffect(() => {
    uhrRef.current = uhr;
  }, [uhr]);

  const setzen = useCallback((neu: readonly BingoKarte[]) => {
    stand.current = neu;
    setKarten(neu);
  }, []);

  /** Lädt den Stand; der gelieferte Rückruf verwirft das Ergebnis. */
  const laden = useCallback(() => {
    let aktiv = true;
    gesperrt.current = null;
    einreihen(repo, async () => {
      const geladen = await lesen(repo);
      const abgelaufen = abgelaufeneEntwuerfe(geladen.karten, uhrRef.current());
      const alle = geladen.karten.filter((k) => !abgelaufen.includes(k));
      // Ein Fehler beim Aufräumen berührt den geladenen Stand nicht; der nächste Start holt es nach.
      await aufraeumen(repo, abgelaufen, alle, geladen.unlesbar).catch((f: unknown) => console.warn('Bingo konnte nicht aufgeräumt werden:', f));
      return { alle, unlesbar: geladen.unlesbar };
    }).then(
      (ergebnis) => {
        if (!aktiv) return;
        gesperrt.current = ergebnis.unlesbar;
        gespeichert.current = ergebnis.alle;
        setUnlesbar(ergebnis.unlesbar);
        setLadefehler(false);
        setzen(ergebnis.alle);
      },
      (f: unknown) => {
        console.warn('Bingokarten konnten nicht geladen werden:', f);
        if (!aktiv) return;
        stand.current = [];
        setKarten(undefined);
        setLadefehler(true);
      },
    );
    return () => {
      aktiv = false;
    };
  }, [repo, setzen]);

  useEffect(() => laden(), [laden]);

  useEffect(() => {
    for (const id of (karten ?? []).flatMap(bildIds)) {
      if (angefragt.current.has(id)) continue;
      angefragt.current.add(id);
      repo.bildLaden(id).then(
        (bild) => bild && setBilder((alt) => ({ ...alt, [id]: bild })),
        (f: unknown) => console.warn('Bingobild nicht lesbar:', f),
      );
    }
  }, [karten, repo]);

  const aenderbar = useCallback((jahr: number): boolean => gesperrt.current !== null && !gesperrt.current.includes(jahr), []);

  /** Übernimmt die Änderung in den Stand; `false` ohne Änderung. */
  const uebernehmen = useCallback(
    (jahr: number, aenderung: (karte: BingoKarte) => BingoKarte): boolean => {
      if (!aenderbar(jahr)) return false;
      const alt = karteVon(stand.current, jahr) ?? neueKarte(jahr);
      // Entwürfe vergangener Jahre sind abgelaufen, auch wenn die Seite über Neujahr offen blieb (REQ-186, AK-1).
      if (!alt.gestartet && jahr < uhrRef.current().getFullYear()) return false;
      const neu = aenderung(alt);
      if (neu === alt) return false;
      setSpeicherfehler(false);
      setzen(mitKarte(stand.current, jahr, neu));
      return true;
    },
    [aenderbar, setzen],
  );

  /** Speichert den jüngsten Stand des Jahres; bei einem Fehler gilt wieder der zuletzt gespeicherte. Nur in der Warteschlange. */
  const sichern = useCallback(
    async (jahr: number): Promise<void> => {
      const karte = karteVon(stand.current, jahr);
      if (!karte || karte === karteVon(gespeichert.current, jahr)) return;
      try {
        await repo.speichern(karte);
      } catch (f) {
        setzen(mitKarte(stand.current, jahr, karteVon(gespeichert.current, jahr)));
        throw f;
      }
      gespeichert.current = mitKarte(gespeichert.current, jahr, karte);
    },
    [repo, setzen],
  );

  const aendern = useCallback<Bingo['aendern']>(
    (jahr, aenderung) => {
      if (!uebernehmen(jahr, aenderung)) return;
      einreihen(repo, () => sichern(jahr)).catch((f: unknown) => {
        console.warn('Bingokarte konnte nicht gespeichert werden:', f);
        setSpeicherfehler(true);
      });
    },
    [repo, sichern, uebernehmen],
  );

  const feldMitBild = useCallback<Bingo['feldMitBild']>(
    (jahr, index, text, art, bild) =>
      einreihen(repo, async () => {
        if (!aenderbar(jahr)) return false;
        const bildId = await repo.bildSpeichern(bild);
        try {
          angefragt.current.add(bildId);
          setBilder((alt) => ({ ...alt, [bildId]: bild }));
          const feld: BingoFeld = { text, deko: { art, bildId } };
          if (!uebernehmen(jahr, (k) => feldSetzen(k, index, feld))) throw new Error('Feld nicht änderbar');
          await sichern(jahr);
        } catch (f) {
          await repo.bildLoeschen(bildId).catch(() => undefined);
          throw f;
        }
        return true;
      }).catch((f: unknown) => {
        console.warn('Bingobild konnte nicht gespeichert werden:', f);
        return false;
      }),
    [aenderbar, repo, sichern, uebernehmen],
  );

  const loeschen = useCallback<Bingo['loeschen']>(
    (jahr) => {
      if (!aenderbar(jahr)) return;
      setSpeicherfehler(false);
      setzen(mitKarte(stand.current, jahr, undefined));
      einreihen(repo, async () => {
        const alt = karteVon(gespeichert.current, jahr);
        try {
          await repo.loeschen(jahr);
        } catch (f) {
          setzen(mitKarte(stand.current, jahr, alt));
          throw f;
        }
        gespeichert.current = mitKarte(gespeichert.current, jahr, undefined);
        // Eine davor gescheiterte Änderung kann die Karte wieder angezeigt haben.
        if (alt && karteVon(stand.current, jahr) === alt) setzen(mitKarte(stand.current, jahr, undefined));
      }).catch((f: unknown) => {
        console.warn('Bingokarte konnte nicht gelöscht werden:', f);
        setSpeicherfehler(true);
      });
    },
    [aenderbar, repo, setzen],
  );

  const nichtGeladen = useCallback((jahr: number) => ladefehler || unlesbar.includes(jahr), [ladefehler, unlesbar]);
  const erneutLaden = useCallback(() => void laden(), [laden]);

  return { karten, ladefehler, nichtGeladen, erneutLaden, speicherfehler, bilder, aendern, feldMitBild, loeschen };
}
