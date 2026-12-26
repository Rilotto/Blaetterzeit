import { useEffect, useRef, type CSSProperties } from 'react';
import { HOHES_BLATT } from '@/buchdetails/BlattUnten';
import { abstand, kartenFarben, kartenNameGroesse, textstufe, ueberschriftAttr } from '@/theme';
import { Abschnitt, beinamenText, festeSerife, flaechenFarben, fliesstext, istLang, nebentext, SzenenStelle, umbruch, type Gestalt, type KartenStilProps, type Zeilen } from './gemeinsam';

const F = kartenFarben.filmplakat;
/** Längere Zitate stehen nur im Abschnitt „Zitate“. */
const ZITAT_MAX = 110;

const gestalt = (akzent: string): Gestalt => ({
  akzent,
  aufAkzent: F.grund,
  text: { ...fliesstext, color: F.text },
  neben: { ...nebentext, color: F.nebentext },
  titel: { ...festeSerife, ...textstufe('abschnitt'), fontWeight: 600, lineHeight: 1.25, color: F.text },
  name: { ...festeSerife, ...textstufe('titel'), fontWeight: 600, lineHeight: 1.3, ...umbruch, color: F.text },
  steckbrief,
  wort: () => ({ padding: '6px 13px', border: `1px solid ${F.pilleRahmen}`, borderRadius: '20px', backgroundColor: F.pilleFlaeche, ...textstufe('meta'), color: F.text }),
  abstand: abstand('xl'),
});

/** Zwei Spalten, lange Angaben über die ganze Breite. */
function steckbrief(zeilen: Zeilen) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `13px ${abstand('l')}` }}>
      {zeilen.map((z, i) => (
        <div key={i} style={istLang(z.wert) ? { gridColumn: '1 / -1' } : undefined}>
          <div style={{ ...nebentext, color: F.nebentext }}>{z.name}</div>
          <div style={{ ...textstufe('titel'), fontWeight: 600, lineHeight: 1.35, whiteSpace: 'pre-wrap', ...umbruch, color: F.text }}>{z.wert}</div>
        </div>
      ))}
    </div>
  );
}

/** Dunkler Verlauf hinter Herz, Stift und „✕“, sobald Inhalt darunter liegt. */
function Kopfverlauf() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bereich = ref.current?.closest<HTMLElement>('[data-blatt-inhalt]');
    if (!bereich) return;
    const anpassen = () => {
      if (ref.current) ref.current.style.opacity = String(Math.min(1, bereich.scrollTop / 160));
    };
    anpassen();
    bereich.addEventListener('scroll', anpassen, { passive: true });
    return () => bereich.removeEventListener('scroll', anpassen);
  }, []);
  return (
    <div aria-hidden="true" style={{ position: 'sticky', top: 0, height: 0, zIndex: 2, pointerEvents: 'none' }}>
      <div ref={ref} style={{ height: '88px', opacity: 0, background: F.kopf }} />
    </div>
  );
}

const lage: CSSProperties = { position: 'relative', pointerEvents: 'none' };

/** Filmplakat: Das Bild reicht randlos bis unter den Kopf und läuft in den dunklen Grund aus, darüber groß der Name. */
export default function Filmplakat({ inhalt, bild, seitenanzeige, akzent }: KartenStilProps) {
  const g = gestalt(akzent);
  const hoch = inhalt.verhaeltnis < 1;
  const eigenschaften = inhalt.abschnitte.find((a) => a.art === 'worte');
  const zitat = inhalt.abschnitte.flatMap((a) => (a.art === 'zitate' ? a.eintraege : [])).find((z) => z.text.length <= ZITAT_MAX);
  // Unten schaut der Anfang des Steckbriefs hervor, damit klar ist, dass es weitergeht.
  const mindesthoehe = bild && hoch ? `calc(${HOHES_BLATT} - 44px)` : undefined;
  const oben = bild ? (hoch ? '112vw' : '44vw') : '76px';
  return (
    <div style={{ color: F.text, ...flaechenFarben(F.bildFlaeche, F.nebentext) }}>
      <Kopfverlauf />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', minHeight: mindesthoehe, ...(bild ? {} : { background: F.ohneBild }) }}>
        {bild ? (
          <div data-karte-bildrahmen="" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
            {bild}
            <div style={{ position: 'absolute', inset: '0 0 -1px', background: hoch ? F.verlauf : F.verlaufQuer, pointerEvents: 'none' }} />
          </div>
        ) : null}
        <div style={{ ...lage, padding: `${oben} 24px 0`, textShadow: bild ? F.schriftSchatten : undefined }}>
          {inhalt.rolle ? (
            <div data-karte-akzent="" style={{ ...nebentext, fontWeight: 600, color: akzent }}>
              {inhalt.rolle}
            </div>
          ) : null}
          <h2 data-karte-name="" {...ueberschriftAttr} style={{ margin: '6px 0 9px', ...festeSerife, fontSize: kartenNameGroesse('filmplakat', inhalt.name), fontWeight: 600, lineHeight: 1.02, letterSpacing: '-0.02em', ...umbruch, color: F.text }}>
            {inhalt.name}
          </h2>
          {inhalt.beinamen ? <p style={{ ...nebentext, margin: '0 0 8px', color: F.nebentext }}>{beinamenText(inhalt.beinamen)}</p> : null}
          {zitat ? (
            <p aria-hidden="true" style={{ ...fliesstext, ...textstufe('titel'), fontStyle: 'italic', lineHeight: 1.4, color: F.text }}>
              {zitat.text}
            </p>
          ) : null}
          <SzenenStelle inhalt={inhalt} g={g} stil={{ pointerEvents: 'auto' }} />
          {eigenschaften ? <Abschnitt a={eigenschaften} g={g} stil={{ marginTop: '14px' }} titelStil={nurVorlesen} /> : null}
          {seitenanzeige ? <div style={{ marginTop: '20px' }}>{seitenanzeige}</div> : null}
        </div>
      </div>
      <div style={{ padding: `${abstand('s')} 24px 0` }}>
        {inhalt.abschnitte.map((a) => (a === eigenschaften ? null : <Abschnitt key={a.id} a={a} g={g} />))}
      </div>
    </div>
  );
}

/** Überschrift nur für Vorlesehilfen; die Eigenschaften stehen als Pillen unter dem Namen. */
const nurVorlesen: CSSProperties = { position: 'absolute', width: '1px', height: '1px', margin: '-1px', overflow: 'hidden', clipPath: 'inset(50%)' };
