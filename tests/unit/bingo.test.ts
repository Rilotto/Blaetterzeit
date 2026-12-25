import { describe, expect, it } from 'vitest';
import * as b from '@/domain/bingo';
import { BINGO_AUFGABEN } from '@/domain/bingoAufgaben';
import type { Buch } from '@/domain/buch';
import { STICKER } from '@/bingo/sticker';

const roh = Object.values(import.meta.glob<string>('/sprints/sprint-18/bingo-aufgaben.txt', { eager: true, query: '?raw', import: 'default' }))[0];
const vorlage = Object.values(
  import.meta.glob<string>('/docs/requirements/referenzen/bingo-vorschau/sticker.js', { eager: true, query: '?raw', import: 'default' }),
)[0];

/** Reproduzierbarer Zufall. */
const wuerfel = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const voll = (groesse: b.BingoGroesse, jahr = 2027) => b.starten(b.restWuerfeln(b.neueKarte(jahr, groesse), wuerfel()));
const schaffen = (k: b.BingoKarte, i: number, datum = '2027-01-01', buchId = `b${i}`) => b.geschafftSetzen(k, i, { buchId, titel: `T${i}`, datum });
const texte = (k: b.BingoKarte) => k.felder.map((f) => f.text);
const mit = (groesse: b.BingoGroesse, anzahl: number) => {
  let k = b.neueKarte(2027, groesse);
  // Von hinten beginnend, damit das Nachrücken sichtbar wird.
  for (let i = 0; i < anzahl; i++) k = b.feldSetzen(k, k.felder.length - anzahl + i, { text: `F${i}`, deko: { art: 'emoji', wert: '🐉' } });
  return k;
};

describe('Bingo-Aufgaben und Sticker (REQ-181 AK-6, REQ-182 AK-4)', () => {
  it('261 Aufgaben entsprechen der Vorgabe', () => {
    let gruppe = '';
    const soll = roh.split('\n').flatMap((zeile) => {
      if (zeile.startsWith('#')) gruppe = zeile.slice(1).trim();
      if (zeile.startsWith('#') || !zeile.trim()) return [];
      return zeile.split(';').map((e) => ({ gruppe, emoji: e.trim().split(' ')[0], text: e.trim().split(' ').slice(1).join(' ') }));
    });
    expect(soll).toHaveLength(261);
    expect(BINGO_AUFGABEN).toEqual(soll);
    for (const a of BINGO_AUFGABEN) {
      expect(b.bingoTextBegrenzen(a.text)).toBe(a.text);
      expect(b.emojisFiltern(a.emoji), a.text).toBe(a.emoji);
    }
  });
  it('24 Sticker mit Kennung und Name der Vorschau', () => {
    const soll = [...vorlage.matchAll(/^(\w+):\['([^']+)'/gm)].map((m) => [m[1], m[2]]);
    expect(Object.entries(STICKER).map(([id, [name]]) => [id, name])).toEqual(soll);
    expect(soll).toHaveLength(24);
  });
});

describe('Bingokarte anlegen (REQ-181)', () => {
  it('Größen ohne Freifeld', () => {
    expect(b.neueKarte(2027)).toMatchObject({ jahr: 2027, groesse: 5, gestartet: false });
    expect(([3, 4, 5] as const).map((g) => b.neueKarte(2027, g).felder.filter((f) => f.text === '').length)).toEqual([9, 16, 25]);
  });
  it('„Rest würfeln“ ohne Doppelte, eigene Texte bleiben', () => {
    let k = b.neueKarte(2027);
    k = { ...k, felder: k.felder.map((f, i) => (i === 3 ? { text: ' drachen ' } : i === 7 ? { text: 'Mein Lieblingsbuch' } : f)) };
    for (let s = 1; s < 40; s++) {
      const neu = b.restWuerfeln(k, wuerfel(s));
      const t = texte(neu).map((x) => x.trim().toLowerCase());
      expect(new Set(t).size).toBe(25);
      expect(neu.felder[3]).toBe(k.felder[3]);
      expect(neu.felder[7]).toBe(k.felder[7]);
      expect(neu.felder[0].deko).toEqual({ art: 'emoji', wert: BINGO_AUFGABEN.find((a) => a.text === neu.felder[0].text)!.emoji });
    }
    expect(b.restWuerfeln(b.neueKarte(2027), () => 0.999999999).felder.every((f) => f.text)).toBe(true);
  });
  it('Vorschlag nie von der Karte und nie der ausgeschlossene', () => {
    const letzte = BINGO_AUFGABEN.at(-1)!.text;
    const k = b.feldSetzen(b.neueKarte(2027), 0, { text: letzte.toUpperCase() });
    expect(b.vorschlag(k, () => 0.9999)?.text).toBe(BINGO_AUFGABEN.at(-2)!.text);
    expect(b.vorschlag(k, () => 0.9999, BINGO_AUFGABEN.at(-2)!.text)?.text).toBe(BINGO_AUFGABEN.at(-3)!.text);
  });
  it('Mischen und Tauschen behalten alle Felder samt Gestaltung', () => {
    const k = mit(5, 10);
    const m = b.mischen(k, wuerfel(5));
    expect(texte(m)).not.toEqual(texte(k));
    expect(new Set(m.felder.filter((f) => f.text))).toEqual(new Set(k.felder.filter((f) => f.text)));
    expect(m.felder).toHaveLength(25);
    const t = b.tauschen(k, 0, 24);
    expect([t.felder[0], t.felder[24]]).toEqual([k.felder[24], k.felder[0]]);
  });
  it('Größe ändern: Nachrücken, Verlust nur bei zu vielen', () => {
    const k = mit(4, 10);
    expect(b.verlorenBei(k, 3)).toBe(1);
    expect(b.verlorenBei(mit(4, 9), 3)).toBe(0);
    expect(texte(b.groesseAendern(k, 3))).toEqual(['F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8']);
    expect(texte(b.groesseAendern(k, 5)).slice(0, 11)).toEqual(['F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', '']);
  });
  it('Start nur voll, danach fest', () => {
    const k = mit(3, 8);
    expect(b.startbar(k)).toBe(false);
    expect(b.starten(k)).toBe(k);
    const g = voll(3);
    expect(g.gestartet).toBe(true);
    for (const neu of [b.mischen(g, wuerfel()), b.tauschen(g, 0, 1), b.groesseAendern(g, 5), b.feldSetzen(g, 0, { text: 'x' }), b.restWuerfeln(g, wuerfel())]) expect(neu).toBe(g);
  });
  it('Text höchstens 40 Zeichen, einzeilig', () => {
    expect(b.bingoTextBegrenzen('a'.repeat(41))).toBe('a'.repeat(40));
    expect(b.bingoTextBegrenzen('a\nb')).toBe('a b');
  });
});

describe('Emojis (REQ-182 AK-3)', () => {
  it.each([
    ['a⚔️1❤️🏴‍☠️🐉', '⚔️❤️🏴‍☠️'],
    ['🏳️‍🌈🧙🏽‍♀️🇩🇪x', '🏳️‍🌈🧙🏽‍♀️🇩🇪'],
    ['1️⃣©ab#', '1️⃣'],
    ['nur Text 123', ''],
  ])('%s → %s', (ein, aus) => expect(b.emojisFiltern(ein)).toBe(aus));
});

describe('Reihen (REQ-184)', () => {
  it.each([[3, 8], [4, 10], [5, 12]] as const)('%i × %i: %i Reihen, jede einzeln erkannt', (g, anzahl) => {
    const alle = b.alleReihen(g);
    expect(alle).toHaveLength(anzahl);
    for (const r of alle) {
      const k = r.felder.reduce((x, i) => schaffen(x, i), voll(g));
      expect(b.reihen(k).map((x) => x.name)).toEqual([r.name]);
      expect(b.reihen(b.geschafftSetzen(k, r.felder[0], undefined))).toEqual([]);
    }
  });
  it('Datum = spätestes, sortiert nach Datum; ganze Karte', () => {
    let k = voll(3);
    for (const i of [0, 1, 2]) k = schaffen(k, i, i === 1 ? '2027-05-02' : '2027-01-05');
    for (const i of [3, 6]) k = schaffen(k, i, '2027-02-01');
    expect(b.reihen(k).map((r) => [r.name, r.datum])).toEqual([['Spalte 1 vertikal', '2027-02-01'], ['Zeile 1 horizontal', '2027-05-02']]);
    expect(b.kartenDatum(k)).toBeUndefined();
    for (const i of [4, 5, 7, 8]) k = schaffen(k, i, '2027-12-28');
    expect(b.kartenDatum(k)).toBe('2027-12-28');
  });
});

describe('Spielen und Jahre (REQ-183, REQ-185, REQ-186)', () => {
  const buch = (id: string, status: string, beendetAm?: string) => ({ id, titel: id, status, ...(beendetAm ? { beendetAm } : {}) }) as Buch;
  it('wählbare Bücher', () => {
    const liste = [
      buch('Inselsommer', 'gelesen', '2027-03-15'),
      buch('Der Hafen', 'gelesen', '2027-03-20'),
      buch('Glasherz', 'gelesen', '2027-03-10'),
      buch('Alt', 'gelesen', '2026-12-30'),
      buch('Ohne Datum', 'gelesen'),
      buch('Offen', 'am_lesen'),
    ];
    const k = schaffen(voll(3), 2, '2027-03-10', 'Glasherz');
    expect(b.waehlbareBuecher(k, liste).map((x) => x.id)).toEqual(['Der Hafen', 'Inselsommer']);
    expect(b.waehlbareBuecher(k, liste, 2).map((x) => x.id)).toEqual(['Der Hafen', 'Inselsommer', 'Glasherz']);
  });
  it('Datumsbereich, anlegbare Jahre, spielbar, Vorauswahl', () => {
    const tag = (j: number, m: number, t: number) => new Date(j, m - 1, t, 12);
    expect(b.datumsbereich(voll(3), tag(2027, 3, 25))).toEqual({ von: '2027-01-01', bis: '2027-03-25' });
    expect(b.datumsbereich(voll(3), tag(2028, 1, 3)).bis).toBe('2027-12-31');
    expect([tag(2027, 11, 30), tag(2027, 12, 1), tag(2027, 12, 31), tag(2028, 1, 1)].map(b.anlegbareJahre)).toEqual([[2027], [2027, 2028], [2027, 2028], [2028]]);
    expect(b.spielbar(voll(3, 2028), tag(2027, 12, 31))).toBe(false);
    expect(b.spielbar(voll(3, 2028), tag(2028, 1, 1))).toBe(true);
    expect(b.spielbar(b.neueKarte(2028), tag(2028, 1, 1))).toBe(false);
    expect(b.vorgewaehltesJahr([b.neueKarte(2027), voll(3, 2028)], tag(2027, 12, 5))).toBe(2027);
    expect(b.vorgewaehltesJahr([], tag(2027, 12, 5))).toBe(2028);
    expect(b.vorgewaehltesJahr([], tag(2027, 3, 5))).toBe(2027);
    expect(b.abgelaufeneEntwuerfe([b.neueKarte(2027), voll(3, 2026), b.neueKarte(2028)], tag(2028, 1, 1)).map((k) => k.jahr)).toEqual([2027]);
  });
  it('unbrauchbare Daten', () => {
    expect(b.karteAusDaten({ jahr: 2027, groesse: 6, felder: [] })).toBeUndefined();
    expect(b.karteAusDaten({ jahr: 2027, groesse: 3, felder: [{ text: 'A', deko: { art: 'x' } }, null] })?.felder.slice(0, 3)).toEqual([{ text: 'A' }, { text: '' }, { text: '' }]);
  });
});
