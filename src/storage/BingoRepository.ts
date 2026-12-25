import type { BingoKarte } from '../domain/bingo';

/**
 * Schutz vor Datenverlust, gemeinsam für alle Varianten von `speichern`: Eine gestartete Karte lässt sich nicht durch einen
 * Entwurf ersetzen, eine unlesbare gar nicht. `vorhanden`: Es gibt einen Satz für das Jahr, `alt`: seine lesbare Karte.
 */
export function ersetzenVerboten(vorhanden: boolean, alt: BingoKarte | undefined, neu: BingoKarte): Error | undefined {
  if (vorhanden && !alt) return new Error(`Bingokarte ${neu.jahr} ist unlesbar und wird nicht überschrieben`);
  if (alt?.gestartet && !neu.gestartet) return new Error(`Bingokarte ${neu.jahr} ist gestartet und wird nicht durch einen Entwurf ersetzt`);
  return undefined;
}

/**
 * Speicher-Schnittstelle für das Jahresbingo (ADR-0002, REQ-181 bis REQ-186): höchstens eine Karte je Kalenderjahr und
 * eine eigene Bildablage, getrennt von den Buchbildern.
 *
 * Bilder gehören zu genau einer Karte: `speichern` löscht die Bilder, auf die die bisherige Fassung der Karte noch
 * verwies und die neue nicht mehr, `loeschen` alle Bilder der Karte (REQ-182, AK-9). Reihenfolge beim Ersetzen: erst
 * `bildSpeichern`, dann die Karte mit der neuen Kennung `speichern`.
 *
 * Jede Implementierung MUSS tests/contract/bingoRepository.contract.ts bestehen.
 */
export interface BingoRepository {
  /** Alle lesbaren Karten, nach Jahr aufsteigend. */
  alle(): Promise<BingoKarte[]>;
  /** Jahre, deren gespeicherte Karte sich nicht lesen lässt. Solange es welche gibt, ist offen, welche Bilder sie braucht. */
  unlesbareJahre(): Promise<number[]>;
  laden(jahr: number): Promise<BingoKarte | undefined>;
  /** Upsert nach Jahr; scheitert ohne Änderung, wenn `ersetzenVerboten` greift. */
  speichern(karte: BingoKarte): Promise<void>;
  /** Löscht Karte und Bilder; ohne Fehler, wenn es keine gibt. */
  loeschen(jahr: number): Promise<void>;
  /** Legt ein Bild (Data-URL) ab und liefert seine neue Kennung (UUID). */
  bildSpeichern(bild: string): Promise<string>;
  bildLaden(id: string): Promise<string | undefined>;
  bildLoeschen(id: string): Promise<void>;
  /** Kennungen aller abgelegten Bilder. */
  bildListe(): Promise<string[]>;
}
