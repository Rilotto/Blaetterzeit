import type { BingoKarte } from '../domain/bingo';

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
  /** Alle Karten, nach Jahr aufsteigend. */
  alle(): Promise<BingoKarte[]>;
  laden(jahr: number): Promise<BingoKarte | undefined>;
  /** Upsert nach Jahr. */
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
