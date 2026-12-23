// Buchtexte (REQ-175, REQ-176) und Einpassen auf der Rückseite (REQ-177).
import { describe, expect, it } from 'vitest';
import { rueckseitenLayout, umbrechen, ZEILENHOEHE, type Textmesser } from '@/buchdetails/rueckseitenLayout';
import { absaetze, buchtextAusHtml, buchtextNormal } from '@/domain/buchtext';
import { textEinpassen } from '@/domain/rueckseitentext';

describe('buchtextAusHtml', () => {
  it.each([
    ['<p>Mira &amp; Jon</p><p><b>Teil 1</b><br>Das Meer</p><ul><li>Mut</li><li>Hoffnung</li></ul>', 'Mira & Jon\n\nTeil 1\nDas Meer\n\nMut\nHoffnung'],
    ['<p>Eins\n  zwei</p>\n\n<p></p><p>&nbsp;</p><div><p>Drei</p></div>', 'Eins zwei\n\nDrei'],
    ['Eins<br><br><br/><br>Zwei', 'Eins\n\nZwei'],
    ['Ohne Auszeichnung\r\n\r\n\r\nzweiter <i>Absatz</i>', 'Ohne Auszeichnung\n\nzweiter Absatz'],
    ['1 < 2 & 3 &quot;&#228;&hellip;&quot;', '1 < 2 & 3 "ä…"'],
    ['A<script>alert(1)</script><style>p{}</style><img src=x onerror=alert(1)>B', 'AB'],
    ['&lt;b&gt;', '<b>'],
  ])('%s', (html, text) => expect(buchtextAusHtml(html)).toBe(text));

  it('nichts übrig → undefined', () => {
    for (const leer of [undefined, '', '<p> </p>', '<p>&nbsp;</p><br>']) expect(buchtextAusHtml(leer)).toBeUndefined();
  });
});

it('buchtextNormal und absaetze', () => {
  expect(buchtextNormal('  A\r\n\r\nB\n')).toBe('A\n\nB');
  expect(buchtextNormal(' \n ')).toBeUndefined();
  expect(absaetze('A\nb\n \n\nC')).toEqual(['A\nb', 'C']);
});

describe('textEinpassen', () => {
  it('größte passende Schrift in Schritten von 0,5', () => {
    for (const grenze of [14, 11.5, 9]) expect(textEinpassen('a b', (_t, px) => px <= grenze)).toEqual({ text: 'a b', px: grenze, gekuerzt: false });
  });
  it('kürzt nach dem letzten passenden Wort, mindestens eines bleibt', () => {
    const passt = (max: number) => (t: string) => t.length <= max;
    expect(textEinpassen('eins zwei\n\ndrei vier', passt(19))).toEqual({ text: 'eins zwei\n\ndrei ...', px: 9, gekuerzt: true });
    expect(textEinpassen('eins zwei drei', passt(13))).toEqual({ text: 'eins zwei ...', px: 9, gekuerzt: true });
    expect(textEinpassen('eins zwei', passt(3)).text).toBe('eins ...');
  });
});

describe('Layout der Rückseite', () => {
  // Jedes Zeichen ist eine halbe Schriftgröße breit.
  const messer: Textmesser = (t, px) => t.length * px * 0.5;
  const zeilen = (t: string, px: number, breite: number, hoehe = 1000) => umbrechen(t, px, breite, hoehe, messer)?.map((a) => a.map((z) => z.text));

  it('bricht an Wortgrenzen und nach Bindestrichen um, Absätze und Umbrüche bleiben', () => {
    expect(zeilen('aaa bbb ccc\nd\n\nNord-Ostsee', 10, 35)).toEqual([['aaa bbb', 'ccc', 'd'], ['Nord-', 'Ostsee']]);
  });
  it('zu breites Wort: größere Schrift passt nicht, in der kleinsten wird es geteilt', () => {
    expect(zeilen('abcdefghij', 10, 45)).toBeUndefined();
    expect(zeilen('abcdefghij', 9, 45 * 0.5)).toEqual([['abcde', 'fghij']]);
  });
  it('begrenzt die Höhe samt Absatzabstand', () => {
    const h = 2 * ZEILENHOEHE * 10 + 5;
    expect(zeilen('a\n\nb', 10, 50, h)).toEqual([['a'], ['b']]);
    expect(zeilen('a\n\nb', 10, 50, h - 1)).toBeUndefined();
  });
  it('langer Text wird gekürzt, die Zeilen ergeben zusammen genau den Text', () => {
    const text = Array.from({ length: 400 }, (_, i) => `Wort${i}`).join(' ');
    const l = rueckseitenLayout(text, 187, 280, messer);
    expect([l.px, l.gekuerzt]).toEqual([9, true]);
    expect(l.absaetze.flat().map((z) => z.text + z.danach).join('')).toBe(l.text);
    expect(l.absaetze.flat().length * ZEILENHOEHE * 9).toBeLessThanOrEqual(280 - 24);
    // Größere Gerätschrift: weniger Text auf derselben Fläche.
    expect(rueckseitenLayout(text, 187, 280, messer, 1.3).text.length).toBeLessThan(l.text.length);
  });
});
