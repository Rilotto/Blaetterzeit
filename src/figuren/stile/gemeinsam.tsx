import type { CSSProperties, ReactNode } from 'react';
import { MATERIAL_PFADE } from '@/assets/material-symbols/pfade';
import { leuchtdichte } from '@/domain/buchfarbe';
import type { Kartenstil } from '@/domain/figuren';
import { abstand, farbdesigns, kartenFarben, rubrikVariable, serifSchrift, textstufe, tippflaeche, ueberschriftAttr, zeilenabstand, type FarbdesignId } from '@/theme';
import { kachelStil } from '../bausteine';
import { abschnittAttribute, standAttribute, type KartenAbschnitt, type KartenInhalt, type Knopf } from '../karteninhalt';

// Was die drei Kartenstile teilen (REQ-195): Schnittstelle, Akzentfarbe und die Abschnitte der Karte. Jeder Stil liefert
// nur seine `Gestalt`, damit alle Karten dieselben Angaben zeigen.

/** Was ein Kartenstil bekommt: fertige Inhalte und den fertigen Bildstreifen. */
export interface KartenStilProps {
  inhalt: KartenInhalt;
  /** Durchwischbare Bilder im Verhältnis `inhalt.verhaeltnis`, füllen die Breite des Elternelements; ohne Bild `null`. */
  bild: ReactNode | null;
  /** Stellen unter dem Bild, Farbe über `color`; bei höchstens einem Bild `null`. */
  seitenanzeige: ReactNode | null;
  /** Nächstes Bild der Karte im Hintergrund; `undefined` bei höchstens einem Bild. */
  weiteresBild?: ReactNode;
  /** Text und Farben in Primär bzw. Ersatzfarbe. */
  akzent: string;
  farbdesign: FarbdesignId;
  /** Herz der Figur für Stile, die es selbst auf der Karte zeigen. */
  herz?: { an: boolean; umschalten: () => void };
}

const kontrast = (a: string, b: string): number => {
  const [hell, dunkel] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => y - x);
  return (hell + 0.05) / (dunkel + 0.05);
};

/** „Primär“ des Farbdesigns, wenn es auf dem Grund des Stils mindestens 4,5 : 1 erreicht, sonst eine feste Farbe (REQ-195). */
export function kartenAkzent(stil: Kartenstil, design: FarbdesignId): string {
  const { werte } = farbdesigns[design];
  const [grund, ersatz] = stil === 'sammelkarte' ? [werte.hintergrund, werte.dunkelbraun] : [kartenFarben[stil].vergleich, kartenFarben[stil].akzent];
  return kontrast(werte.primaer, grund) >= 4.5 ? werte.primaer : ersatz;
}

/** Farben der Flächen ohne Bild passend zum festen Grund eines Stils. */
export const flaechenFarben = (flaeche: string, schrift: string): CSSProperties =>
  ({ [rubrikVariable('ghost')]: flaeche, [rubrikVariable('tertiaer')]: schrift }) as CSSProperties;

/** Herz im Umriss bzw. gefüllt; `rand` umrandet auch das gefüllte. */
export function HerzKnopf({ an, umschalten, rand, stil }: { an: boolean; umschalten: () => void; rand?: string; stil?: CSSProperties }) {
  return (
    <button type="button" data-karte-herz="" aria-label="Lieblingsfigur" aria-pressed={an} onClick={umschalten} style={{ ...symbolStil, ...stil }}>
      <svg aria-hidden="true" viewBox="0 -960 960 960" width={24} height={24} style={{ display: 'block', overflow: 'visible' }}>
        <path d={MATERIAL_PFADE.herz} fill={an ? 'currentColor' : 'none'} stroke={rand ?? 'currentColor'} strokeWidth={rand ? 74 : 60} strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export const symbolStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: tippflaeche,
  height: tippflaeche,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

export type Zeilen = Extract<KartenAbschnitt, { art: 'zeilen' }>['zeilen'];

/** Aussehen der Abschnitte in einem Stil. */
export interface Gestalt {
  akzent: string;
  /** Fließtext (Beschreibung, Eindruck, Zitat). */
  text: CSSProperties;
  /** Übrige kleine Angaben. */
  neben: CSSProperties;
  /** Überschrift eines Abschnitts. */
  titel: CSSProperties;
  /** Name einer Figur, Titel einer Szene in einer Liste. */
  name: CSSProperties;
  /** Schrift auf Flächen im Akzent. */
  aufAkzent: string;
  steckbrief: (zeilen: Zeilen) => ReactNode;
  /** Eine Eigenschaft. */
  wort: (stelle: number) => CSSProperties;
  /** Fläche um die Beziehungen bzw. um jede Szene; `flaeche` ist ihr Grund. */
  zettel?: { flaeche: string; stil: (stelle: number, lang: boolean) => CSSProperties };
  /** Fläche um „Mein Eindruck“. */
  notiz?: { flaeche: string; stil: (lang: boolean) => CSSProperties };
  szenenbild?: CSSProperties;
  /** Abstand über einem Abschnitt. */
  abstand: string;
}

export const festeSerife: CSSProperties = { fontFamily: serifSchrift };
export const umbruch: CSSProperties = { overflowWrap: 'break-word' };

/** Buch und Seite einer Szene. */
export const markeStil = (g: Pick<Gestalt, 'akzent' | 'aufAkzent'>): CSSProperties => ({
  display: 'inline-block',
  maxWidth: '100%',
  boxSizing: 'border-box',
  padding: `3px ${abstand('m')}`,
  borderRadius: '11px',
  backgroundColor: g.akzent,
  color: g.aufAkzent,
  ...textstufe('meta'),
  lineHeight: 1.3,
  ...umbruch,
});

const akzentAttr = { 'data-karte-akzent': '' };

/** Ab dieser Länge ist ein Zettel so hoch, dass er gedreht über den Rand ragen würde. */
const HOHER_TEXT = 220;

function Zettel({ z, stelle = 0, lang, children }: { z: Gestalt['zettel']; stelle?: number; lang: boolean; children: ReactNode }) {
  return z ? (
    <div data-karte-grund="" style={{ backgroundColor: z.flaeche, ...z.stil(stelle, lang) }}>
      {children}
    </div>
  ) : (
    children
  );
}

const reiheStil: CSSProperties = { ...kachelStil, display: 'flex', gap: '14px', padding: `${abstand('s')} 0`, textAlign: 'left', color: 'inherit' };
const block: CSSProperties = { display: 'block' };

function Inhalt({ a, g }: { a: KartenAbschnitt; g: Gestalt }) {
  switch (a.art) {
    case 'zeilen':
      return g.steckbrief(a.zeilen);
    case 'worte':
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '9px' }}>
          {a.worte.map((w, i) => (
            <span key={w} style={{ maxWidth: '100%', boxSizing: 'border-box', ...umbruch, ...g.wort(i) }}>
              {w}
            </span>
          ))}
        </div>
      );
    case 'text':
      return a.id === 'eindruck' && g.notiz ? (
        <div data-karte-grund="" style={{ backgroundColor: g.notiz.flaeche, ...g.notiz.stil(a.text.length > HOHER_TEXT) }}>
          <p style={{ ...g.text, lineHeight: 'inherit' }}>{a.text}</p>
        </div>
      ) : (
        <p style={g.text}>{a.text}</p>
      );
    case 'beziehungen':
      return (
        <Zettel z={g.zettel} lang={a.eintraege.length > 5 || a.eintraege.some((b) => (b.notiz?.length ?? 0) > HOHER_TEXT)}>
          {a.eintraege.map((b) => (
            <button key={b.id} type="button" {...b.knopf} style={reiheStil}>
              <span style={{ flex: '0 0 58px' }}>{b.bild()}</span>
              <span style={{ flex: '1 1 auto', minWidth: 0, alignSelf: 'center' }}>
                <span style={{ ...block, ...g.name }}>{b.name}</span>
                {b.staende.map((s, i) => (
                  <span key={i} {...standAttribute(s)} {...(s.aktuell ? akzentAttr : {})} style={{ ...block, ...g.neben, ...(s.aktuell ? { fontWeight: 600, color: g.akzent } : {}) }}>
                    {s.text}
                  </span>
                ))}
                {b.einseitig ? <span style={{ ...block, ...g.neben }}>einseitig</span> : null}
                {b.notiz ? <span style={{ ...block, ...g.neben, whiteSpace: 'pre-wrap' }}>{b.notiz}</span> : null}
              </span>
            </button>
          ))}
        </Zettel>
      );
    case 'szenen':
      return a.eintraege.map((s, i) => (
        <Zettel key={s.id} z={g.zettel} stelle={i + 1} lang={(s.text?.length ?? 0) > HOHER_TEXT}>
          <button type="button" {...s.knopf} style={reiheStil}>
            {s.bild ? <span style={{ flex: '0 0 104px', alignSelf: 'flex-start', boxSizing: 'border-box', overflow: 'hidden', borderRadius: '10px', ...g.szenenbild }}>{s.bild}</span> : null}
            <span style={{ flex: '1 1 auto', minWidth: 0 }}>
              <span style={markeStil(g)}>{s.stelle}</span>
              <span style={{ ...block, marginTop: '6px', ...g.name }}>{s.titel}</span>
              {s.ort ? <span style={{ ...block, ...g.neben }}>{s.ort}</span> : null}
              {s.text ? <span style={{ ...block, ...g.neben, whiteSpace: 'pre-wrap', color: g.text.color }}>{s.text}</span> : null}
            </span>
          </button>
        </Zettel>
      ));
    case 'verweise': {
      const breite = a.id === 'orte' ? 120 : 62;
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
          {a.eintraege.map((v) => (
            <button key={v.id} type="button" {...v.knopf} style={{ ...kachelStil, width: `${breite}px` }}>
              {v.bild()}
              <span style={{ ...block, ...g.neben, marginTop: '6px', lineHeight: 1.25, color: g.text.color }}>{v.name}</span>
            </button>
          ))}
        </div>
      );
    }
    case 'zitate':
      return a.eintraege.map((z) => (
        <div key={z.id} style={{ marginBottom: abstand('l'), paddingLeft: '13px', borderLeft: `3px solid ${g.akzent}` }}>
          <p style={{ ...g.text, fontStyle: 'italic' }}>{z.text}</p>
          <span style={{ ...block, ...g.neben, marginTop: '4px' }}>{z.stelle}</span>
        </div>
      ));
  }
}

/** Abschnitt mit Überschrift, bei Szenen eines Ortes mit „+ Szene“. */
export function Abschnitt({ a, g, stil, titelStil }: { a: KartenAbschnitt; g: Gestalt; stil?: CSSProperties; titelStil?: CSSProperties }) {
  const neu: Knopf | undefined = a.art === 'szenen' ? a.neu : undefined;
  return (
    <section {...abschnittAttribute(a)} style={{ marginTop: a.titel ? g.abstand : abstand('l'), ...stil }}>
      {a.titel ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: abstand('m'), marginBottom: '10px', ...titelStil }}>
          <h3 {...ueberschriftAttr} {...(g.titel.color === g.akzent ? akzentAttr : {})} style={{ margin: 0, minWidth: 0, ...umbruch, ...g.titel }}>
            {a.titel}
          </h3>
          {neu ? (
            <button type="button" {...neu} {...akzentAttr} style={{ ...kachelStil, width: 'auto', flex: '0 0 auto', ...textstufe('text'), fontStyle: 'italic', color: g.akzent }}>
              + Szene
            </button>
          ) : null}
        </div>
      ) : null}
      <Inhalt a={a} g={g} />
    </section>
  );
}

/** Buch und Seite sowie Ort einer Szene. */
export function SzenenStelle({ inhalt, g, stil }: { inhalt: KartenInhalt; g: Gestalt; stil?: CSSProperties }) {
  if (!inhalt.stelle && !inhalt.ort) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: abstand('m'), ...stil }}>
      {inhalt.stelle ? <span style={markeStil(g)}>{inhalt.stelle}</span> : null}
      {inhalt.ort ? (
        <button type="button" {...inhalt.ort.knopf} style={{ ...kachelStil, width: 'auto', maxWidth: '100%', textAlign: 'left', ...g.neben }}>
          {inhalt.ort.name}
        </button>
      ) : null}
    </div>
  );
}

/** Bezeichnung, die auch nach einem Schrägstrich umbrechen darf. */
export const bezeichnung = (name: string): ReactNode => name.split('/').map((t, i) => (i === 0 ? t : ['/', <wbr key={i} />, t]));

export const beinamenText = (beinamen: string): string => `genannt „${beinamen}“`;
export const fliesstext: CSSProperties = { margin: 0, ...textstufe('text'), lineHeight: zeilenabstand, whiteSpace: 'pre-wrap', ...umbruch };
export const nebentext: CSSProperties = { ...textstufe('meta'), lineHeight: 1.45, ...umbruch };
export const istLang = (wert: string): boolean => wert.length > 22;
