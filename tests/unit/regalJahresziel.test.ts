import { describe, expect, it } from 'vitest';
import { STANDARD_MASSE_MM } from '@/buchdetails/masse';
import type { Buch } from '@/domain/buch';
import {
  beendeteBuecherImJahr,
  beendeteImJahr,
  gelesenSortiert,
  gelesenSortierText,
  gelesenSortierungUmschalten,
  jahreszielAnteil,
  jahreszielWertText,
  jahreszielZeileText,
  regalLeerHinweis,
  regalSichtbar,
} from '@/domain/startseite';
import {
  gueltigeRegalVariante,
  regalBuecher,
  regalMasseMm,
  regalMassstab,
  regalVarianteLaden,
  regalVarianteSpeichern,
  REGAL_VARIANTEN,
  STANDARD_REGAL_VARIANTE,
} from '@/regal/regal';
import { InMemoryEinstellungRepository } from '@/storage';
import { holzFarbe, holzFarben } from '@/theme';

const buch = (f: Partial<Buch>): Buch => ({ id: crypto.randomUUID(), titel: 'T', status: 'gelesen', ...f });
const titel = (b: Buch[]) => b.map((x) => x.titel);

describe('Beendete Bücher im Jahr (REQ-104, REQ-123, REQ-124)', () => {
  const a = buch({ titel: 'A', beendetAm: '2026-02-03' });
  const b = buch({ titel: 'B', beendetAm: '2026-11-10' });
  const c = buch({ titel: 'C', beendetAm: '2025-12-28' });
  const d = buch({ titel: 'D', status: 'am_lesen', beendetAm: '2026-05-01' });
  const e = buch({ titel: 'E' });
  const f = buch({ titel: 'F', beendetAm: '2026-12-31' });
  const g = buch({ titel: 'G', beendetAm: '2027-01-01' });

  it('nur Status gelesen mit „Beendet am“ im Jahr, Grenzen 01.01. und 31.12.', () => {
    expect(titel(beendeteBuecherImJahr([a, b, c, d, e, f, g], 2026))).toEqual(['A', 'B', 'F']);
  });

  it('dieselbe Zahl wie die Zählung der Kachel bzw. Statistik', () => {
    const alle = [a, b, c, d, e, f, g];
    for (const j of [2025, 2026, 2027]) expect(beendeteBuecherImJahr(alle, j)).toHaveLength(beendeteImJahr(alle, j));
  });
});

describe('Sortierung „Zuletzt beendet“ / „A–Z“ (REQ-123 AK-4, REQ-124 AK-2)', () => {
  const zeta = buch({ titel: 'Zeta', beendetAm: '2026-06-05' });
  const beta = buch({ titel: 'Beta', beendetAm: '2026-06-05' });
  const alpha = buch({ titel: 'alpha', beendetAm: '2026-03-01' });

  it('Voreinstellung: neuestes zuerst, gleiche Daten A–Z', () => {
    expect(titel(gelesenSortiert([alpha, zeta, beta]))).toEqual(['Beta', 'Zeta', 'alpha']);
  });

  it('A–Z nach Titel ohne Groß-/Kleinschreibung', () => {
    expect(titel(gelesenSortiert([zeta, beta, alpha], 'az'))).toEqual(['alpha', 'Beta', 'Zeta']);
  });

  it('Eingabe bleibt unverändert; Knopftexte und Umschalten', () => {
    const eingabe = [alpha, zeta, beta];
    gelesenSortiert(eingabe);
    expect(titel(eingabe)).toEqual(['alpha', 'Zeta', 'Beta']);
    expect(gelesenSortierText('zuletzt')).toBe('Zuletzt beendet');
    expect(gelesenSortierText('az')).toBe('A–Z');
    expect(gelesenSortierungUmschalten('zuletzt')).toBe('az');
    expect(gelesenSortierungUmschalten('az')).toBe('zuletzt');
  });
});

describe('Kachel und Profilzeile (REQ-104, REQ-121, REQ-124)', () => {
  it('Fortschrittslinie: Anteil X/Y, höchstens voll', () => {
    expect(jahreszielAnteil(5, 20)).toBe(0.25);
    expect(jahreszielAnteil(25, 20)).toBe(1);
    expect(jahreszielAnteil(0, 20)).toBe(0);
  });

  it('Zeile „Jahresziel <Jahr>“: Bücher, 1 Buch, Nicht festgelegt', () => {
    expect(jahreszielZeileText(2026)).toBe('Jahresziel 2026');
    expect(jahreszielWertText(20)).toBe('20 Bücher');
    expect(jahreszielWertText(1)).toBe('1 Buch');
    expect(jahreszielWertText(undefined)).toBe('Nicht festgelegt');
  });

  it('Regal nur mit Ziel oder beendetem Buch; Hinweis im leeren Jahr', () => {
    expect(regalSichtbar(undefined, 0)).toBe(false);
    expect(regalSichtbar(undefined, 1)).toBe(true);
    expect(regalSichtbar(20, 0)).toBe(true);
    expect(regalLeerHinweis(2026)).toBe('Dein erstes Buch 2026 wartet');
  });
});

describe('Proportionen auf dem Brett (REQ-124 AK-3)', () => {
  const t = STANDARD_MASSE_MM.taschenbuch;
  const hc = buch({ id: 'hc', format: 'print', unterformat: 'hardcover' });
  const eigen = buch({ id: 'eigen', format: 'print', unterformat: 'taschenbuch', breiteMm: 100, hoeheMm: 150 });
  const ebook = buch({ id: 'ebook', format: 'ebook' });
  const hoer = buch({ id: 'hoer', format: 'hoerbuch', breiteMm: 300, hoeheMm: 300 });

  it('hinterlegte Maße, sonst Standardmaße; E-Book und Hörbuch als Taschenbuch', () => {
    expect(regalMasseMm(hc)).toEqual({ breite: STANDARD_MASSE_MM.hardcover.breite, hoehe: STANDARD_MASSE_MM.hardcover.hoehe });
    expect(regalMasseMm(eigen)).toEqual({ breite: 100, hoehe: 150 });
    expect(regalMasseMm(ebook)).toEqual({ breite: t.breite, hoehe: t.hoehe });
    expect(regalMasseMm(hoer)).toEqual({ breite: t.breite, hoehe: t.hoehe });
  });

  it('gemeinsamer Maßstab: Verhältnisse wie die Maße in mm', () => {
    const r = regalBuecher([hc, eigen, ebook, hoer]);
    const f = r[0].hoehePx / r[0].hoeheMm;
    for (const x of r) {
      expect(x.breitePx / x.breiteMm).toBeCloseTo(f, 10);
      expect(x.hoehePx / x.hoeheMm).toBeCloseTo(f, 10);
    }
    expect(r.map((x) => x.hoerbuch)).toEqual([false, false, false, true]);
  });

  it('zu hohe Bücher verkleinern den gemeinsamen Maßstab', () => {
    expect(regalMassstab([190], 0.4, 104)).toBe(0.4);
    expect(regalMassstab([400], 0.4, 104)).toBeCloseTo(0.26, 10);
    const r = regalBuecher([buch({ format: 'print', breiteMm: 300, hoeheMm: 400 }), ebook], {}, 0.4, 104);
    expect(Math.max(...r.map((x) => x.hoehePx))).toBeCloseTo(104, 10);
  });

  it('Cover aus dem Bildspeicher hat Vorrang', () => {
    expect(regalBuecher([ebook], { ebook: 'data:bild' })[0].cover).toBe('data:bild');
    expect(regalBuecher([ebook])[0].cover).toBeUndefined();
  });
});

describe('Variante „Bücherziel“ (REQ-125)', () => {
  it('Reihenfolge Schlicht, Filigran; ohne bzw. ungültige Wahl Schlicht', () => {
    expect(REGAL_VARIANTEN).toEqual(['schlicht', 'filigran', 'ohne']);
    expect(gueltigeRegalVariante('ohne')).toBe('ohne');
    expect(STANDARD_REGAL_VARIANTE).toBe('schlicht');
    expect(gueltigeRegalVariante(undefined)).toBe('schlicht');
    expect(gueltigeRegalVariante('quatsch')).toBe('schlicht');
    expect(gueltigeRegalVariante('filigran')).toBe('filigran');
  });

  it('wird dauerhaft über das Einstellungs-Repository gespeichert und gelesen', async () => {
    const repo = new InMemoryEinstellungRepository();
    expect(await regalVarianteLaden(repo)).toBe('schlicht');
    await regalVarianteSpeichern(repo, 'filigran');
    expect(await repo.lesen('regalBuecherziel')).toBe('filigran');
    expect(await regalVarianteLaden(repo)).toBe('filigran');
  });

  it('Lesefehler ergeben die Voreinstellung', async () => {
    const kaputt = { lesen: () => Promise.reject(new Error('x')), speichern: () => Promise.resolve() };
    expect(await regalVarianteLaden(kaputt)).toBe('schlicht');
  });
});

describe('Holz-Farbrollen (REQ-124 AK-9)', () => {
  it('feste Werte unabhängig vom Farbdesign, mit den Namen der Rollen', () => {
    expect(Object.values(holzFarben).map((f) => f.name)).toEqual(['Holz Oberkante', 'Holz Brett', 'Holz Maserung', 'Eisen']);
    for (const r of ['oberkante', 'brett', 'maserung', 'eisen'] as const) expect(holzFarbe(r)).toMatch(/^#[0-9A-F]{6}$/i);
  });
});
