// Fachlogik Figuren und Orte (REQ-190 bis REQ-197).
import { describe, expect, it } from 'vitest';
import {
  beziehungAendern, beziehungenVon, figurEntfernen, figurVorschlaege, figurenSortieren, giltIn, karteAusDaten, kartenstilAus, neueZugehoerigkeit, refText, refVon,
  sagaAbgleichen, sichtbareKarten, standAendern, standIn, staendeBis, szenenSortieren, vorBuchLoeschen, zitateDerFigur, zitateVerknuepfen,
  type Beziehung, type BuchAngabe, type Figur, type Ort, type SagaStand, type Szene,
} from '@/domain/figuren';
import { zitatMitWerten, type Zitat } from '@/domain/zitat';

const T = '2026-12-26T10:00:00.000Z';
const buch = (id: string, bandnummer?: number): BuchAngabe => ({ id, titel: `Titel ${id}`, ...(bandnummer ? { bandnummer } : {}) });
const [b1, b2, b25, b3, ohne] = [buch('b1', 1), buch('b2', 2), buch('b25', 2.5), buch('b3', 3), buch('ohne')];
const buecher = [ohne, b3, b25, b2, b1];
const figur = (id: string, f: Partial<Figur> = {}): Figur => ({
  id, art: 'figur', buchId: 'b1', angelegtAm: T, name: id, erstes: refVon(b1), steckbrief: {}, eigene: [], status: [], eigenschaften: [], bilder: [], ...f,
});
const ort = (id: string, f: Partial<Ort> = {}): Ort => ({ id, art: 'ort', buchId: 'b1', angelegtAm: T, name: id, erstes: refVon(b1), figurIds: [], bilder: [], szenen: [], ...f });
const stand = (mitglieder: Record<string, string[]>, alle: BuchAngabe[] = buecher, namen: Record<string, string> = {}): SagaStand => ({
  listen: Object.keys(mitglieder).map((id) => ({ id, art: 'saga', name: namen[id] ?? id })),
  zugehoerigkeiten: Object.entries(mitglieder).flatMap(([listeId, bs]) => bs.map((buchId) => ({ listeId, buchId }))),
  buecher: alle,
});
const heim = (k: { sagaId?: string; buchId: string }) => [k.sagaId, k.buchId];

describe('Spoilerschutz', () => {
  it('gilt ab der Bandnummer, auch mit Nachkommastelle; ohne Bandnummer auf einer Seite sichtbar mit Titel', () => {
    expect([b1, b2, b25, b3, ohne].map((b) => giltIn(refVon(b25), b, buecher))).toEqual([false, false, true, true, true]);
    expect(giltIn(refVon(ohne), b1, buecher)).toBe(true);
    expect([refText(refVon(b25), b3, buecher), refText(refVon(b2), ohne, buecher), refText(refVon(ohne), b1, buecher)]).toEqual(['Band 2,5', 'Titel b2', 'Titel ohne']);
  });

  it('nimmt den aktuellen Band des Buches, bei gelöschtem den gespeicherten', () => {
    const alt = { buchId: 'b3', band: 1, titel: 'Früher' };
    expect(giltIn(alt, b2, buecher)).toBe(false);
    expect(giltIn(alt, b2, [b1, b2])).toBe(true);
  });

  it('zeigt Karten aller Sagas des Buches ab dem ersten Auftreten, ohne Saga nur und immer im eigenen Buch', () => {
    const { zugehoerigkeiten: zug } = stand({ s: ['b1', 'b2'], t: ['b2'] });
    const karten = [figur('a', { sagaId: 's' }), figur('b', { sagaId: 's', erstes: refVon(b2) }), figur('c', { sagaId: 't' }), figur('d', { buchId: 'b3', erstes: { buchId: 'weg', band: 9, titel: 'W' } })];
    const zuSehen = (b: BuchAngabe) => sichtbareKarten(karten, b, zug, buecher).map((k) => k.id);
    expect([zuSehen(b1), zuSehen(b2), zuSehen(b3)]).toEqual([['a'], ['a', 'b', 'c'], ['d']]);
  });
});

describe('Sortierung', () => {
  it('Lieblinge, Hauptfiguren, übrige, jeweils nach Anlegen', () => {
    const am = (n: number) => ({ angelegtAm: `2026-12-0${n}T10:00:00.000Z` });
    const [h, l] = [{ rolle: 'Hauptfigur' }, { liebling: true as const }];
    const f = [figur('A', { ...am(1), rolle: 'Nebenfigur' }), figur('B', { ...am(2), ...h }), figur('C', { ...am(3), ...l }), figur('D', { ...am(4), ...h, ...l }), figur('E', { ...am(5), ...h })];
    expect(figurenSortieren(f.reverse()).map((x) => x.id)).toEqual(['C', 'D', 'B', 'E', 'A']);
  });

  it('Szenen und Zitate nach Band und Seite, ohne Seite am Ende des Bandes, ohne Bandnummer am Schluss', () => {
    const s = (id: string, b: BuchAngabe, seite?: number): Szene => ({ id, titel: id, buch: refVon(b), figurIds: [], bilder: [], ...(seite ? { seite } : {}) });
    expect(szenenSortieren([s('a', ohne, 1), s('b', b2, 5), s('c', b1), s('d', b1, 90), s('e', b1, 7)], buecher).map((x) => x.id)).toEqual(['e', 'd', 'c', 'b', 'a']);
    const z = (id: string, buchId: string, seite: number, figurId = 'f'): Zitat => ({ id, buchId, seite, figurId, sprecher: 'F', text: 'T', angelegtAm: T });
    const zitate = [z('1', 'b2', 5), z('2', 'b1', 112), z('3', 'b1', 20), z('4', 'b1', 1, 'g')];
    expect([b2, b1].map((b) => zitateDerFigur('f', zitate, b, buecher).map((x) => x.id))).toEqual([['3', '2', '1'], ['3', '2']]);
  });
});

describe('Stände', () => {
  const bez = (...st: [BuchAngabe, string][]): Beziehung => ({ id: 'z', vonId: 'a', zuId: 'b', gegenseitig: false, staende: st.map(([b, art]) => ({ ab: refVon(b), art })) });

  it('frühere Bände zeigen den alten Stand; „neu“ behält ihn, „überschreiben“ ersetzt ihn mit altem Band', () => {
    const neu = beziehungAendern(bez([b1, 'Feinde']), b2, { art: 'Liebe', notiz: 'N' }, 'neu', buecher);
    expect(standIn(neu.staende, b1, buecher)?.art).toBe('Feinde');
    expect(staendeBis(neu.staende, b3, buecher).map((s) => s.art)).toEqual(['Feinde', 'Liebe']);
    expect(beziehungAendern(bez([b1, 'Feinde']), b2, { art: 'Liebe' }, 'ueberschreiben', buecher).staende).toEqual([{ ab: refVon(b1), art: 'Liebe' }]);
  });

  it('Stand aus demselben Buch wird ersetzt; ein nachgetragener früher Stand ändert spätere nicht', () => {
    const b = bez([b1, 'Feinde'], [b3, 'Liebe']);
    expect(beziehungAendern(b, b3, { art: 'Familie' }, 'neu', buecher).staende.map((s) => s.art)).toEqual(['Feinde', 'Familie']);
    const n = beziehungAendern(b, b2, { art: 'Verbündete' }, 'neu', buecher);
    expect(staendeBis(n.staende, b3, buecher).map((s) => s.art)).toEqual(['Feinde', 'Verbündete', 'Liebe']);
    // Überschreiben in Band 2 trifft den dort aktuellen Stand, nicht den späteren.
    expect(beziehungAendern(b, b2, { art: 'Freunde' }, 'ueberschreiben', buecher).staende.map((s) => s.art)).toEqual(['Freunde', 'Liebe']);
  });

  it('Buch ohne Bandnummer: zuletzt eingetragen gilt; leerer Verlauf bekommt den ersten Stand; Status abwählbar', () => {
    const s = standAendern<Figur['status'][number]>([{ ab: refVon(b1), wert: 'lebt' }], ohne, { wert: null }, 'neu', buecher);
    expect(standIn(s, ohne, buecher)?.wert).toBeNull();
    expect(standAendern<Figur['status'][number]>([], b2, { wert: 'lebt' }, 'ueberschreiben', buecher)).toEqual([{ ab: refVon(b2), wert: 'lebt' }]);
  });

  it('gegenseitige Beziehungen auf beiden Karten, einseitige nur auf der ersten, nie zu Unsichtbaren', () => {
    const [a, b] = [figur('a'), figur('b')];
    const ein = bez([b2, 'Feinde']);
    const beide = { ...ein, id: 'y', gegenseitig: true };
    expect(beziehungenVon('a', [ein, beide], [a, b], b2, buecher).map((x) => [x.beziehung.id, x.andere.id])).toEqual([['z', 'b'], ['y', 'b']]);
    expect(beziehungenVon('b', [ein, beide], [a, b], b2, buecher).map((x) => x.beziehung.id)).toEqual(['y']);
    expect(beziehungenVon('a', [ein], [a, b], b1, buecher)).toEqual([]);
    expect(beziehungenVon('a', [ein], [a], b2, buecher)).toEqual([]);
  });
});

describe('Zugehörigkeit zu Saga und Buch', () => {
  const eine = (k: Figur, s: SagaStand) => sagaAbgleichen([k], s)[0] as Figur;

  it('neue Karte: alphabetisch erste Saga', () => {
    expect(neueZugehoerigkeit('b1', stand({ s: ['b1'], t: ['b1'] }, buecher, { s: 'Zeta', t: 'alpha' }))).toEqual({ buchId: 'b1', sagaId: 't' });
    expect(neueZugehoerigkeit('b2', stand({ s: ['b1'] }))).toEqual({ buchId: 'b2' });
  });

  it('Karte ohne Saga geht mit ihrem Buch in die Saga; ohne Änderung dasselbe Objekt', () => {
    const k = eine(figur('a'), stand({ s: ['b1', 'b2'] }));
    expect(heim(k)).toEqual(['s', 'b1']);
    expect(eine(k, stand({ s: ['b1', 'b2'] }))).toBe(k);
  });

  it('Buch aus der Saga genommen: Karte bleibt bei der Saga, auch wenn das Buch in einer anderen steht', () => {
    expect(heim(eine(figur('a', { sagaId: 's' }), stand({ s: ['b2'], t: ['b1'] })))).toEqual(['s', 'b1']);
  });

  it('Saga gelöscht oder leer: Karte gehört dem Buch ihres ersten Auftretens bzw. dessen anderer Saga', () => {
    const k = figur('a', { sagaId: 's', buchId: 'b2', erstes: refVon(b1) });
    expect(heim(eine(k, stand({})))).toEqual([undefined, 'b1']);
    expect(heim(eine(k, stand({ s: [] })))).toEqual([undefined, 'b1']);
    expect(heim(eine(k, stand({ s: [], t: ['b1'] })))).toEqual(['t', 'b1']);
  });

  it('Buch des ersten Auftretens gelöscht, danach die Saga: Karte fällt an das Buch der Saga mit der niedrigsten Bandnummer', () => {
    const s = stand({ s: ['ohne', 'b1', 'b25', 'b3'] });
    const { karten, loeschen } = vorBuchLoeschen([figur('a', { sagaId: 's', erstes: { buchId: 'b1', titel: 'veraltet' } })], 'b1', s);
    expect(loeschen).toEqual([]);
    expect(karten[0]).toMatchObject({ sagaId: 's', buchId: 'b25', erstes: { buchId: 'b1', band: 1, titel: 'Titel b1' } });
    expect(heim(sagaAbgleichen(karten, stand({}, [ohne, b3, b25]))[0])).toEqual([undefined, 'b25']);
    // Ersatzbuch vorher aus der Saga genommen: das nächste übernimmt.
    expect(heim(sagaAbgleichen(karten, stand({ s: ['ohne', 'b3'] }, [ohne, b3, b25]))[0])).toEqual(['s', 'b3']);
  });

  it('Buch löschen: nur Karten ohne Saga fallen weg; noch nicht übernommene kommen erst in die Saga', () => {
    expect(vorBuchLoeschen([figur('a'), figur('b', { buchId: 'b2' })], 'b1', stand({})).loeschen).toEqual(['a']);
    const r = vorBuchLoeschen([figur('a')], 'b1', stand({ s: ['b1', 'b2'] }));
    expect(r.loeschen).toEqual([]);
    expect(heim(r.karten[0])).toEqual(['s', 'b2']);
  });

  it('letztes Buch der Saga gelöscht: Karte bleibt bei der leeren Saga, auch bei Wiederholung nach einem Abbruch', () => {
    const r = vorBuchLoeschen([figur('a', { sagaId: 's' })], 'b1', stand({ s: ['b1'] }));
    expect([r.loeschen, heim(r.karten[0])]).toEqual([[], ['s', 'b1']]);
    expect(vorBuchLoeschen(r.karten, 'b1', stand({ s: [] })).loeschen).toEqual([]);
    const danach = sagaAbgleichen(r.karten, stand({ s: [] }, [b2]));
    expect(heim(danach[0])).toEqual(['s', 'b1']);
    expect(heim(sagaAbgleichen(danach, stand({ s: ['b2'] }, [b2]))[0])).toEqual(['s', 'b2']);
  });

  it('fehlen Bücher (nicht lesbar), geht nichts verloren und der alte Stand kommt wieder', () => {
    const k = figur('a', { sagaId: 's' });
    expect(eine(k, stand({}, []))).toBe(k);
    expect(eine(eine(k, stand({ s: ['b1', 'b2'] }, [b2])), stand({ s: ['b1', 'b2'] }))).toEqual(k);
  });
});

describe('Löschen einer Figur und Zitate', () => {
  const zitat = (id: string, z: Partial<Zitat> = {}): Zitat => ({ id, buchId: 'b1', text: 'T', angelegtAm: T, ...z });

  it('entfernt sie aus Orten und Szenen, nennt Beziehungen, Zitate behalten den Namen', () => {
    const o = ort('o', { szenen: [{ id: 's', titel: 'S', buch: refVon(b1), figurIds: ['a', 'b'], bilder: [] }] });
    const r = figurEntfernen('a', {
      karten: [figur('a'), o, ort('p', { figurIds: ['b'] })],
      beziehungen: [{ id: 'z', vonId: 'b', zuId: 'a', gegenseitig: false, staende: [] }, { id: 'y', vonId: 'b', zuId: 'c', gegenseitig: false, staende: [] }],
      zitate: [zitat('1', { sprecher: 'A', figurId: 'a' }), zitat('2', { sprecher: 'B', figurId: 'b' })],
    });
    expect(r.orte.map((x) => [x.id, x.szenen[0].figurIds])).toEqual([['o', ['b']]]);
    expect(r.beziehungIds).toEqual(['z']);
    expect(r.zitate).toEqual([zitat('1', { sprecher: 'A' })]);
  });

  it('verknüpft genau passende Namen und benennt verknüpfte um', () => {
    const f = figur('a', { name: 'Mira', beinamen: 'Rabe', sagaId: 's', erstes: refVon(b2) });
    const { zugehoerigkeiten: zug } = stand({ s: ['b1', 'b2'] });
    const zitate = [
      zitat('1', { buchId: 'b2', sprecher: ' mira ' }),
      zitat('2', { sprecher: 'Mira', nurText: true }),
      zitat('3', { buchId: 'b3', sprecher: 'Mira' }), // nicht in der Saga
      zitat('4', { sprecher: 'Rabe' }),
      zitat('5', { sprecher: 'Früher', figurId: 'a' }),
      zitat('6', { sprecher: 'Mira', figurId: 'x' }),
    ];
    expect(zitateVerknuepfen(f, zitate, [f], zug).map((z) => [z.id, z.sprecher, z.figurId])).toEqual([['1', 'Mira', 'a'], ['5', 'Mira', 'a']]);
    const gleich = figur('b', { name: 'MIRA', sagaId: 's' });
    expect(zitateVerknuepfen(f, zitate, [f, gleich], zug).map((z) => z.id)).toEqual(['5']);
    expect(zitateVerknuepfen(f, zitate, [f, { ...gleich, sagaId: 't' }], zug).map((z) => z.id)).toEqual(['1', '5']);
  });

  it('Verknüpfung bzw. „nur Text“ bleibt, bis sich „Wer sagt es?“ ändert', () => {
    const z = zitat('1', { sprecher: 'V', figurId: 'a' });
    const t = zitat('1', { sprecher: 'V', nurText: true });
    const v = zitat('1', { sprecher: 'V' });
    expect(zitatMitWerten(z, { text: 'T', sprecher: 'V', seite: 3 })).toEqual({ ...z, seite: 3 });
    expect(zitatMitWerten(z, { text: 'T', sprecher: 'V', nurText: true })).toEqual(t);
    expect(zitatMitWerten(z, { text: 'T', sprecher: 'W' })).toEqual({ ...v, sprecher: 'W' });
    expect(zitatMitWerten(z, { text: 'T' })).toEqual(zitat('1'));
    expect(zitatMitWerten(t, { text: 'T', sprecher: 'V' })).toEqual(t);
    expect(zitatMitWerten(t, { text: 'T', sprecher: 'V', figurId: 'a' })).toEqual(z);
    expect(zitatMitWerten(t, { text: 'T', sprecher: 'W' })).toEqual({ ...v, sprecher: 'W' });
  });

  it('Vorschläge, wenn Name oder Beiname die Eingabe enthält', () => {
    const f = [figur('1', { name: 'Mira Falkenrath', beinamen: 'Rabe' }), figur('2', { name: 'Otmar Brand' })];
    const v = (t: string) => figurVorschlaege(t, f).map((x) => x.id);
    expect([v('mi'), v('RAB'), v('ra'), v('  '), v('x')]).toEqual([['1'], ['1'], ['1', '2'], [], []]);
  });
});

describe('Gespeicherte Daten', () => {
  it('leere Texte entfallen; nicht Verstandenes macht die Karte unlesbar statt es wegzulassen', () => {
    expect(karteAusDaten({ ...figur('a'), eindruck: ' ', eigene: [{ name: '', wert: '' }] })).toEqual(figur('a'));
    for (const kaputt of [{ bilder: [{ id: 'x' }] }, { status: [{ ab: refVon(b1), wert: '?' }] }, { erstes: undefined }, { eigenschaften: 'x' }, { angelegtAm: 'x' }, { art: 'x' }]) {
      expect(karteAusDaten({ ...figur('a'), ...kaputt })).toBeUndefined();
    }
  });

  it('Kartenstil: Voreinstellung Reisetagebuch', () => {
    expect([kartenstilAus(undefined), kartenstilAus('x'), kartenstilAus('filmplakat')]).toEqual(['reisetagebuch', 'reisetagebuch', 'filmplakat']);
  });
});
