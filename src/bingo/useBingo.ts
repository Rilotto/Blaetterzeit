import { useCallback, useEffect, useRef, useState } from 'react';
import { abgelaufeneEntwuerfe, bildIds, feldSetzen, neueKarte, type BingoFeld, type BingoKarte } from '@/domain/bingo';
import type { BingoRepository } from '@/storage';

// Alle Zugriffe je Speicher laufen nacheinander, auch über einen Wechsel der Ansicht hinweg: Ein neuer Aufruf liest erst,
// wenn alle Änderungen gespeichert sind, und das Aufräumen verwaister Bilder trifft nie ein gerade abgelegtes Bild.
const warteschlangen = new WeakMap<BingoRepository, Promise<unknown>>();
function einreihen<T>(repo: BingoRepository, arbeit: () => Promise<T>): Promise<T> {
  const ergebnis = (warteschlangen.get(repo) ?? Promise.resolve()).then(arbeit);
  warteschlangen.set(repo, ergebnis.catch(() => undefined));
  return ergebnis;
}

async function karteSichern(repo: BingoRepository, karte: BingoKarte | undefined): Promise<void> {
  if (karte) await repo.speichern(karte).catch((f: unknown) => console.warn('Bingokarte konnte nicht gespeichert werden:', f));
}

export interface Bingo {
  /** Alle Karten nach Jahr; `undefined`, solange sie laden. */
  karten: readonly BingoKarte[] | undefined;
  /** Geladene Bilder der Karten je Bildkennung (Data-URL). */
  bilder: Readonly<Record<string, string>>;
  /** Ändert die Karte des Jahres (ohne Karte: eine neue leere) und speichert sofort; gleiche Karte = nichts tun. */
  aendern: (jahr: number, aenderung: (karte: BingoKarte) => BingoKarte) => void;
  /** Legt ein neues Bild ab und setzt damit das Feld; `false`, wenn sich das Bild nicht speichern ließ. */
  feldMitBild: (jahr: number, index: number, text: string, art: 'bild' | 'galerieSticker', bild: string) => Promise<boolean>;
  /** Löscht die Karte samt Bildern. */
  loeschen: (jahr: number) => void;
}

/** Bingokarten der App über die Repository-Schnittstelle (ADR-0002); Startseite und Bingo-Seite teilen denselben Stand. */
export function useBingo(repo: BingoRepository, uhr: () => Date): Bingo {
  const [karten, setKarten] = useState<readonly BingoKarte[] | undefined>(undefined);
  const [bilder, setBilder] = useState<Readonly<Record<string, string>>>({});
  // Aktueller Stand für Änderungen, die ohne Neuzeichnen dazwischen aufeinander folgen.
  const stand = useRef<readonly BingoKarte[]>([]);
  const angefragt = useRef(new Set<string>());
  const uhrRef = useRef(uhr);

  const setzen = useCallback((neu: readonly BingoKarte[]) => {
    stand.current = neu;
    setKarten(neu);
  }, []);

  useEffect(() => {
    let aktiv = true;
    einreihen(repo, async () => {
      const geladen = await repo.alle();
      // Nie gestartete Entwürfe vergangener Jahre samt Bildern löschen (REQ-186, AK-9).
      const abgelaufen = abgelaufeneEntwuerfe(geladen, uhrRef.current());
      for (const k of abgelaufen) await repo.loeschen(k.jahr);
      const alle = geladen.filter((k) => !abgelaufen.includes(k));
      const benutzt = new Set(alle.flatMap(bildIds));
      // Bilder ohne Karte (z. B. App beim Speichern beendet) entfernen (REQ-182, AK-9).
      for (const id of await repo.bildListe()) if (!benutzt.has(id)) await repo.bildLoeschen(id);
      return alle;
    }).then(
      (alle) => aktiv && setzen(alle),
      (f: unknown) => {
        console.warn('Bingokarten konnten nicht geladen werden:', f);
        if (aktiv) setzen([]);
      },
    );
    return () => {
      aktiv = false;
    };
  }, [repo, setzen]);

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

  /** Übernimmt die Änderung in den Stand; `false` ohne Änderung. */
  const uebernehmen = useCallback(
    (jahr: number, aenderung: (karte: BingoKarte) => BingoKarte): boolean => {
      const alt = stand.current.find((k) => k.jahr === jahr) ?? neueKarte(jahr);
      const neu = aenderung(alt);
      if (neu === alt) return false;
      setzen([...stand.current.filter((k) => k.jahr !== jahr), neu].sort((a, b) => a.jahr - b.jahr));
      return true;
    },
    [setzen],
  );

  const aendern = useCallback<Bingo['aendern']>(
    (jahr, aenderung) => {
      // Gespeichert wird immer der jüngste Stand, damit eine wartende Änderung keine spätere überschreibt.
      if (uebernehmen(jahr, aenderung)) void einreihen(repo, () => karteSichern(repo, stand.current.find((k) => k.jahr === jahr)));
    },
    [repo, uebernehmen],
  );

  const feldMitBild = useCallback<Bingo['feldMitBild']>(
    (jahr, index, text, art, bild) =>
      einreihen(repo, async () => {
        const bildId = await repo.bildSpeichern(bild);
        angefragt.current.add(bildId);
        setBilder((alt) => ({ ...alt, [bildId]: bild }));
        const feld: BingoFeld = { text, deko: { art, bildId } };
        uebernehmen(jahr, (k) => feldSetzen(k, index, feld));
        await karteSichern(repo, stand.current.find((k) => k.jahr === jahr));
        return true;
      }).catch((f: unknown) => {
        console.warn('Bingobild konnte nicht gespeichert werden:', f);
        return false;
      }),
    [repo, uebernehmen],
  );

  const loeschen = useCallback<Bingo['loeschen']>(
    (jahr) => {
      setzen(stand.current.filter((k) => k.jahr !== jahr));
      einreihen(repo, () => repo.loeschen(jahr)).catch((f: unknown) => console.warn('Bingokarte konnte nicht gelöscht werden:', f));
    },
    [repo, setzen],
  );

  return { karten, bilder, aendern, feldMitBild, loeschen };
}
