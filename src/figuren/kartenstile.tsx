import type { ComponentType, CSSProperties, ReactNode } from 'react';
import { pillenStil } from '@/auswahl/bausteine';
import type { Kartenstil } from '@/domain/figuren';
import { abstand, figurenFarbe, textstufe, ueberschrift, ueberschriftAttr, zeilenabstand } from '@/theme';
import { kachelStil } from './bausteine';
import { abschnittAttribute, standAttribute, type KartenAbschnitt, type KartenInhalt } from './karteninhalt';

/** Was ein Kartenstil bekommt: fertige Inhalte und den fertigen Bildstreifen. */
export interface KartenStilProps {
  inhalt: KartenInhalt;
  /** Durchwischbare Bilder im Verhältnis `inhalt.verhaeltnis`, füllen die Breite des Elternelements; ohne Bild `null`. */
  bild: ReactNode | null;
  /** Stellen unter dem Bild, Farbe über `color`; bei höchstens einem Bild `null`. */
  seitenanzeige: ReactNode | null;
}

export interface KartenStilBaustein {
  Inhalt: ComponentType<KartenStilProps>;
  /** Gestaltung der Blattfläche (Grund). Seitlich läuft der Inhalt mit 20 px Innenabstand bis an den Rand. */
  flaeche?: CSSProperties;
  /** Farbe von Herz, Stift und „✕“; ohne Angabe Tertiär. */
  symbolfarbe?: string;
  /** Farbe des gefüllten Herzens; ohne Angabe Primär. */
  herzfarbe?: string;
}

const textStil: CSSProperties = { margin: 0, ...textstufe('text'), lineHeight: zeilenabstand, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', color: figurenFarbe('text') };
const nebenStil: CSSProperties = { ...textstufe('meta'), lineHeight: 1.45, overflowWrap: 'break-word', color: figurenFarbe('nebentext') };
const zeileStil: CSSProperties = { ...kachelStil, display: 'flex', gap: abstand('m'), padding: `${abstand('m')} 0`, textAlign: 'left' };
const markeStil: CSSProperties = { display: 'inline-block', padding: `3px ${abstand('m')}`, borderRadius: '11px', backgroundColor: figurenFarbe('akzent'), color: figurenFarbe('markeSchrift'), ...textstufe('meta'), lineHeight: 1.3 };

function Abschnittsinhalt({ a }: { a: KartenAbschnitt }) {
  switch (a.art) {
    case 'zeilen':
      return a.zeilen.map((z, i) => (
        <div key={i} style={{ display: 'flex', gap: abstand('l'), justifyContent: 'space-between', padding: `${abstand('s')} 0`, borderBottom: `1.5px solid ${figurenFarbe('trennlinie')}` }}>
          <span style={{ ...nebenStil, ...textstufe('text'), maxWidth: '50%' }}>{z.name}</span>
          <span style={{ ...textStil, minWidth: 0, fontWeight: 600, textAlign: 'right' }}>{z.wert}</span>
        </div>
      ));
    case 'worte':
      return (
        <div style={{ ...pillenStil, marginTop: 0 }}>
          {a.worte.map((w) => (
            <span key={w} style={{ ...markeStil, borderRadius: '17px', padding: `${abstand('xs')} 13px`, maxWidth: '100%', boxSizing: 'border-box', ...textstufe('text'), overflowWrap: 'break-word' }}>
              {w}
            </span>
          ))}
        </div>
      );
    case 'text':
      return <p style={textStil}>{a.text}</p>;
    case 'beziehungen':
      return a.eintraege.map((b) => (
        <button key={b.id} type="button" {...b.knopf} style={zeileStil}>
          <span style={{ flex: '0 0 58px' }}>{b.bild}</span>
          <span style={{ flex: '1 1 auto', minWidth: 0, alignSelf: 'center' }}>
            <span style={{ display: 'block', ...textStil, fontWeight: 600 }}>{b.name}</span>
            {b.staende.map((s, i) => (
              <span key={i} {...standAttribute(s)} style={{ display: 'block', ...nebenStil, ...(s.aktuell ? { fontWeight: 600, color: figurenFarbe('akzent') } : {}) }}>
                {s.text}
              </span>
            ))}
            {b.einseitig ? <span style={{ display: 'block', ...nebenStil }}>einseitig</span> : null}
            {b.notiz ? <span style={{ display: 'block', ...nebenStil, whiteSpace: 'pre-wrap' }}>{b.notiz}</span> : null}
          </span>
        </button>
      ));
    case 'szenen':
      return a.eintraege.map((s) => (
        <button key={s.id} type="button" {...s.knopf} style={zeileStil}>
          {s.bild ? <span style={{ flex: '0 0 102px' }}>{s.bild}</span> : null}
          <span style={{ flex: '1 1 auto', minWidth: 0 }}>
            <span style={markeStil}>{s.stelle}</span>
            <span style={{ display: 'block', ...textStil, marginTop: abstand('xs'), fontWeight: 600 }}>{s.titel}</span>
            {s.ort ? <span style={{ display: 'block', ...nebenStil }}>{s.ort}</span> : null}
            {s.text ? <span style={{ display: 'block', ...nebenStil, whiteSpace: 'pre-wrap', color: figurenFarbe('text') }}>{s.text}</span> : null}
          </span>
        </button>
      ));
    case 'verweise':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${a.id === 'orte' ? 2 : 4}, minmax(0, 1fr))`, alignItems: 'start', gap: abstand('m') }}>
          {a.eintraege.map((v) => (
            <button key={v.id} type="button" {...v.knopf} style={kachelStil}>
              {v.bild}
              <span style={{ display: 'block', ...nebenStil, marginTop: abstand('xs'), color: figurenFarbe('text') }}>{v.name}</span>
            </button>
          ))}
        </div>
      );
    case 'zitate':
      return a.eintraege.map((z) => (
        <div key={z.id} style={{ marginBottom: abstand('m'), paddingLeft: abstand('m'), borderLeft: `3px solid ${figurenFarbe('akzent')}` }}>
          <p style={{ ...textStil, fontStyle: 'italic' }}>{z.text}</p>
          <span style={nebenStil}>{z.stelle}</span>
        </div>
      ));
  }
}

/** Schlichte Grundform der Karte in den Farben der App. */
export function KartenGrundform({ inhalt, bild, seitenanzeige }: KartenStilProps) {
  return (
    <>
      {bild ? <div style={{ width: inhalt.verhaeltnis < 1 ? '64%' : '100%', margin: '0 auto' }}>{bild}</div> : null}
      {seitenanzeige ? <div style={{ marginTop: abstand('m'), color: figurenFarbe('akzent') }}>{seitenanzeige}</div> : null}
      <h2 data-karte-name="" {...ueberschriftAttr} style={{ margin: `${abstand('l')} 0 0`, ...ueberschrift('seite'), fontWeight: 700, lineHeight: 1.25, textAlign: 'center', overflowWrap: 'break-word', color: figurenFarbe('name') }}>
        {inhalt.name}
      </h2>
      {inhalt.unterzeilen.map((u, i) => (
        <p key={i} style={{ ...nebenStil, margin: `${abstand('xs')} 0 0`, textAlign: 'center' }}>
          {u}
        </p>
      ))}
      {inhalt.stelle || inhalt.ort ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: abstand('s'), marginTop: abstand('s') }}>
          {inhalt.stelle ? <span style={markeStil}>{inhalt.stelle}</span> : null}
          {inhalt.ort ? (
            <button type="button" {...inhalt.ort.knopf} style={{ ...kachelStil, width: 'auto', maxWidth: '100%', ...nebenStil }}>
              {inhalt.ort.name}
            </button>
          ) : null}
        </div>
      ) : null}
      {inhalt.abschnitte.map((a) => {
        const neu = a.art === 'szenen' ? a.neu : undefined;
        return (
          <section key={a.id} {...abschnittAttribute(a)} style={{ marginTop: abstand('xl') }}>
            {a.titel ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: abstand('m'), marginBottom: abstand('s') }}>
                <h3 {...ueberschriftAttr} style={{ margin: 0, minWidth: 0, ...ueberschrift('titel'), fontWeight: 600, color: figurenFarbe('nebentext') }}>
                  {a.titel}
                </h3>
                {neu ? (
                  <button type="button" {...neu} style={{ ...kachelStil, width: 'auto', flex: '0 0 auto', ...textstufe('text'), fontStyle: 'italic', color: figurenFarbe('akzent') }}>
                    + Szene
                  </button>
                ) : null}
              </div>
            ) : null}
            <Abschnittsinhalt a={a} />
          </section>
        );
      })}
    </>
  );
}

const grundform: KartenStilBaustein = { Inhalt: KartenGrundform };

/** Gestaltung je Kartenstil (REQ-195). Bis dahin zeigt jeder Stil die Grundform. */
export const KARTENSTIL_BAUSTEINE: Record<Kartenstil, KartenStilBaustein> = {
  reisetagebuch: grundform,
  filmplakat: grundform,
  sammelkarte: grundform,
};
