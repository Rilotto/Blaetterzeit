import { bandInZehnteln, buchAusDaten, type Buch } from '../domain/buch';
import type { BookRepository } from './BookRepository';
import type { SqlVerbindung, SqlWert } from './sqlite/SqlVerbindung';

const SPALTEN =
  'id, titel, status, vorname, nachname, erscheinungsjahr, erscheinungsdatum, seitenanzahl, cover, aktuelle_seite, fortschritt_prozent, fortschrittsmodus, sitzungen, eingetragen_am, bewertungen, rezension, genres, tropes, inhaltswarnungen, format, unterformat, sonderausgabe, exemplar, preis_cent, verlag, isbn, breite_mm, hoehe_mm, dicke_mm, beendet_am, band_zehntel, buchfarbe, kriterien_auswahl, keine_warnungen, worum_geht_es, klappentext, wunschliste_seit';

/** Spaltenwerte eines Buches; fehlende optionale Angaben werden als NULL gespeichert. */
function werte(b: Buch): SqlWert[] {
  return [
    b.titel,
    b.status,
    b.vorname ?? null,
    b.nachname ?? null,
    b.erscheinungsjahr ?? null,
    b.erscheinungsdatum ?? null,
    b.seitenanzahl ?? null,
    b.cover ?? null,
    b.aktuelleSeite ?? null,
    b.fortschrittProzent ?? null,
    b.fortschrittsmodus ?? null,
    b.sitzungen ? JSON.stringify(b.sitzungen) : null,
    b.eingetragenAm ?? null,
    b.bewertungen ? JSON.stringify(b.bewertungen) : null,
    b.rezension ?? null,
    b.genres ? JSON.stringify(b.genres) : null,
    b.tropes ? JSON.stringify(b.tropes) : null,
    b.inhaltswarnungen ? JSON.stringify(b.inhaltswarnungen) : null,
    b.format ?? null,
    b.unterformat ?? null,
    b.sonderausgabe ?? null,
    b.exemplar ?? null,
    b.preisCent ?? null,
    b.verlag ?? null,
    b.isbn ?? null,
    b.breiteMm ?? null,
    b.hoeheMm ?? null,
    b.dickeMm ?? null,
    b.beendetAm ?? null,
    // Bandnummer exakt in Zehnteln (REQ-150, Migration 16).
    b.bandnummer !== undefined ? bandInZehnteln(b.bandnummer) : null,
    // Buchfarbe „#RRGGBB“ (REQ-163, Migration 19); NULL = „Standard“.
    b.buchfarbe ?? null,
    // Kriterienauswahl als JSON (REQ-164, Migration 20); NULL = keine eigene Auswahl.
    b.kriterienAuswahl ? JSON.stringify(b.kriterienAuswahl) : null,
    // „Nichts, wovor zu warnen ist“ (REQ-174, Migration 22); NULL = keine Angabe.
    b.keineWarnungen ? 1 : null,
    // Buchtexte (REQ-176, Migration 23); NULL = kein Text.
    b.worumGehtEs ?? null,
    b.klappentext ?? null,
    // Zeitpunkt auf der Wunschliste (REQ-179, Migration 24); NULL = unbekannt bzw. nicht auf der Wunschliste.
    b.wunschlisteSeit ?? null,
  ];
}

function jsonLesen(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

/** Zeile → Buch; NULL-Spalten fehlen im Ergebnis (keine Ersatzwerte). */
function ausZeile(z: Record<string, unknown>): Buch {
  const zahl = (w: unknown) => (w === null || w === undefined ? undefined : Number(w));
  return buchAusDaten({
    id: z.id,
    titel: z.titel,
    status: z.status,
    vorname: z.vorname ?? undefined,
    nachname: z.nachname ?? undefined,
    erscheinungsjahr: zahl(z.erscheinungsjahr),
    erscheinungsdatum: z.erscheinungsdatum ?? undefined,
    seitenanzahl: zahl(z.seitenanzahl),
    cover: z.cover ?? undefined,
    aktuelleSeite: zahl(z.aktuelle_seite),
    fortschrittProzent: zahl(z.fortschritt_prozent),
    fortschrittsmodus: z.fortschrittsmodus ?? undefined,
    sitzungen: typeof z.sitzungen === 'string' ? jsonLesen(z.sitzungen) : undefined,
    eingetragenAm: z.eingetragen_am ?? undefined,
    bewertungen: typeof z.bewertungen === 'string' ? jsonLesen(z.bewertungen) : undefined,
    rezension: z.rezension ?? undefined,
    genres: typeof z.genres === 'string' ? jsonLesen(z.genres) : undefined,
    tropes: typeof z.tropes === 'string' ? jsonLesen(z.tropes) : undefined,
    inhaltswarnungen: typeof z.inhaltswarnungen === 'string' ? jsonLesen(z.inhaltswarnungen) : undefined,
    format: z.format ?? undefined,
    unterformat: z.unterformat ?? undefined,
    sonderausgabe: z.sonderausgabe ?? undefined,
    exemplar: z.exemplar ?? undefined,
    preisCent: zahl(z.preis_cent),
    verlag: z.verlag ?? undefined,
    isbn: z.isbn ?? undefined,
    breiteMm: zahl(z.breite_mm),
    hoeheMm: zahl(z.hoehe_mm),
    dickeMm: zahl(z.dicke_mm),
    beendetAm: z.beendet_am ?? undefined,
    bandnummer: z.band_zehntel === null || z.band_zehntel === undefined ? undefined : Number(z.band_zehntel) / 10,
    buchfarbe: z.buchfarbe ?? undefined,
    kriterienAuswahl: typeof z.kriterien_auswahl === 'string' ? jsonLesen(z.kriterien_auswahl) : undefined,
    keineWarnungen: Number(z.keine_warnungen) === 1,
    worumGehtEs: z.worum_geht_es ?? undefined,
    klappentext: z.klappentext ?? undefined,
    wunschlisteSeit: z.wunschliste_seit ?? undefined,
  });
}

/**
 * Alle gespeicherten Buchzeilen vollständig lesen, ohne sie auszuwerten. Gehört auch zum Öffnen der Datenbank (REQ-189):
 * Eine beschädigte Tabelle lässt die Abfrage scheitern, eine einzelne inhaltlich ungültige Zeile nicht.
 */
export const buchzeilenLesen = (db: SqlVerbindung): Promise<Record<string, unknown>[]> =>
  db.abfragen<Record<string, unknown>>(`SELECT ${SPALTEN} FROM buch ORDER BY rowid`);

/**
 * Bücher auf dem Gerät in der SQLite-Tabelle `buch` (Migrationen 2 bis 10, REQ-034, REQ-024, REQ-041, REQ-045, REQ-049, REQ-052–059, REQ-063, REQ-072, REQ-085; Buchfarbe Migration 19, REQ-163; Kriterienauswahl Migration 20, REQ-164; „keine Warnungen“ Migration 22, REQ-174; Buchtexte Migration 23, REQ-176; Wunschlisten-Zeitpunkt Migration 24, REQ-179).
 * Reihenfolge = Reihenfolge des Anlegens (rowid bleibt beim Überschreiben erhalten).
 */
export class SqliteBookRepository implements BookRepository {
  private readonly db: SqlVerbindung;

  constructor(db: SqlVerbindung) {
    this.db = db;
  }

  async list(): Promise<Buch[]> {
    // Eine inhaltlich ungültige Zeile fehlt nur selbst (REQ-189, AK-11); sie bleibt unverändert gespeichert.
    return (await buchzeilenLesen(this.db)).flatMap((z) => {
      try {
        return [ausZeile(z)];
      } catch (fehler) {
        console.warn('Gespeichertes Buch ist ungültig und wird ausgelassen:', z.id, fehler);
        return [];
      }
    });
  }

  async get(id: string): Promise<Buch | undefined> {
    const zeilen = await this.db.abfragen<Record<string, unknown>>(`SELECT ${SPALTEN} FROM buch WHERE id = ?`, [id]);
    return zeilen[0] ? ausZeile(zeilen[0]) : undefined;
  }

  async save(buch: Buch): Promise<void> {
    const b = buchAusDaten(buch);
    const vorhanden = await this.db.abfragen<{ id: string }>('SELECT id FROM buch WHERE id = ?', [b.id]);
    if (vorhanden.length > 0) {
      await this.db.ausfuehren(
        `UPDATE buch SET titel = ?, status = ?, vorname = ?, nachname = ?, erscheinungsjahr = ?, erscheinungsdatum = ?,
         seitenanzahl = ?, cover = ?, aktuelle_seite = ?, fortschritt_prozent = ?, fortschrittsmodus = ?,
         sitzungen = ?, eingetragen_am = ?, bewertungen = ?, rezension = ?, genres = ?, tropes = ?,
         inhaltswarnungen = ?, format = ?, unterformat = ?, sonderausgabe = ?, exemplar = ?, preis_cent = ?,
         verlag = ?, isbn = ?, breite_mm = ?, hoehe_mm = ?, dicke_mm = ?, beendet_am = ?, band_zehntel = ?, buchfarbe = ?, kriterien_auswahl = ?, keine_warnungen = ?,
         worum_geht_es = ?, klappentext = ?, wunschliste_seit = ?,
         geaendert = ? WHERE id = ?`,
        [...werte(b), new Date().toISOString(), b.id],
      );
    } else {
      await this.db.ausfuehren(`INSERT INTO buch (${SPALTEN}, geaendert) VALUES (${Array(SPALTEN.split(',').length + 1).fill('?').join(', ')})`, [
        b.id,
        ...werte(b),
        new Date().toISOString(),
      ]);
    }
  }

  async remove(id: string): Promise<void> {
    await this.db.ausfuehren('DELETE FROM buch WHERE id = ?', [id]);
  }
}
