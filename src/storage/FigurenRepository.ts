import type { Beziehung, Karte } from '../domain/figuren';

/** Fehler beim Speichern über einen unlesbaren Satz oder dessen Löschen: Er könnte Bilder und Angaben enthalten. */
export const unlesbarFehler = (id: string): Error => new Error(`Karte bzw. Beziehung ${id} ist unlesbar und bleibt unverändert`);

/**
 * Speicher-Schnittstelle für Figuren, Orte samt Szenen und Beziehungen (ADR-0002, REQ-190 bis REQ-194) mit eigener
 * Bildablage.
 *
 * Bilder gehören zu genau einer Karte: `speichernKarte` löscht die Bilder, auf die die bisherige Fassung noch verwies und
 * die neue nicht mehr, `loeschenKarte` alle Bilder der Karte. Reihenfolge: erst `bildSpeichern`, dann die Karte mit den
 * neuen Kennungen. Unlesbare Sätze werden nie überschrieben oder gelöscht.
 *
 * Jede Implementierung MUSS tests/contract/figurenRepository.contract.ts bestehen.
 */
export interface FigurenRepository {
  /** Alle lesbaren Karten, Reihenfolge ohne Bedeutung. */
  alleKarten(): Promise<Karte[]>;
  /** Kennungen unlesbarer Karten. Solange es welche gibt, ist offen, welche Bilder sie brauchen. */
  unlesbareKarten(): Promise<string[]>;
  /** Upsert nach `id`; ungültig oder über einen unlesbaren Satz: scheitert ohne Änderung. */
  speichernKarte(karte: Karte): Promise<void>;
  /** Löscht Karte und Bilder; ohne Fehler, wenn es sie nicht gibt. */
  loeschenKarte(id: string): Promise<void>;
  alleBeziehungen(): Promise<Beziehung[]>;
  speichernBeziehung(beziehung: Beziehung): Promise<void>;
  loeschenBeziehung(id: string): Promise<void>;
  /** Legt ein Bild (Data-URL) ab und liefert seine neue Kennung (UUID). */
  bildSpeichern(bild: string): Promise<string>;
  bildLaden(id: string): Promise<string | undefined>;
  bildLoeschen(id: string): Promise<void>;
  /** Kennungen aller abgelegten Bilder. */
  bildListe(): Promise<string[]>;
}
