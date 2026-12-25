// Buchtexte „Worum geht es?“ und „Klappentext“ (REQ-175, REQ-176): immer reiner Text, Absätze durch eine Leerzeile getrennt.

/** Elemente, die einen eigenen Absatz bilden. */
const ABSATZ = new Set(['P', 'DIV', 'UL', 'OL', 'DL', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'TABLE', 'PRE', 'HR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
/** Elemente, die eine eigene Zeile bilden. */
const ZEILE = new Set(['LI', 'TR', 'DT', 'DD']);
const OHNE_INHALT = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'IFRAME', 'TITLE']);
const UMBRUCH_TAG = /<(?:br|p|div|li|ul|ol|h[1-6]|blockquote)\b/i;

/**
 * Beschreibung einer Quelle (REQ-175, Fremddaten) als reiner Text: Absätze, Umbrüche und Listenpunkte werden zu
 * Absätzen bzw. neuen Zeilen, übrige Auszeichnungen entfallen, Entities werden aufgelöst. Höchstens eine Leerzeile in
 * Folge. Gelesen wird in einem eigenen Dokument ohne Fenster: Dort laufen keine Skripte und laden keine Bilder.
 * Bleibt nichts übrig → undefined.
 */
export function buchtextAusHtml(roh: string | undefined): string | undefined {
  if (!roh) return undefined;
  // Zeilenumbrüche im Quelltext zählen nur, wenn die Beschreibung keine Auszeichnung für Umbrüche hat.
  const quelle = UMBRUCH_TAG.test(roh) ? roh.replace(/[\r\n]+/g, ' ') : roh.replace(/\r\n?/g, '\n');
  const teile: string[] = [];
  // Vor dem nächsten Text ausstehende Umbrüche: `rand` durch Blockgrenzen (fallen zusammen), `br` ausdrücklich.
  let rand = 0;
  let br = 0;
  const lesen = (knoten: Node) => {
    if (knoten.nodeType === 3) {
      const text = knoten.nodeValue ?? '';
      const umbrueche = Math.max(rand, br);
      if (umbrueche > 0 && text.trim() === '') return;
      teile.push('\n'.repeat(umbrueche), text);
      rand = br = 0;
    }
    if (knoten.nodeType !== 1 || OHNE_INHALT.has(knoten.nodeName)) return;
    if (knoten.nodeName === 'BR') br++;
    const grenze = ABSATZ.has(knoten.nodeName) ? 2 : ZEILE.has(knoten.nodeName) ? 1 : 0;
    rand = Math.max(rand, grenze);
    knoten.childNodes.forEach(lesen);
    rand = Math.max(rand, grenze);
  };
  lesen(new DOMParser().parseFromString(`<body>${quelle}`, 'text/html').body);
  const text = teile
    .join('')
    .replace(/[\u00AD\u200B\uFEFF]/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text === '' ? undefined : text;
}

/** Von Hand eingegebener Text (REQ-176): ohne Leerraum am Rand, Absätze unverändert; leer → undefined. */
export function buchtextNormal(text: string): string | undefined {
  const t = text.replace(/\r\n?/g, '\n').trim();
  return t === '' ? undefined : t;
}

/** Absätze eines Textes (durch mindestens eine Leerzeile getrennt); einfache Umbrüche bleiben im Absatz. */
export const absaetze = (text: string): string[] =>
  text
    .split(/\n(?:[^\S\n]*\n)+/)
    .map((a) => a.trim())
    .filter((a) => a !== '');
