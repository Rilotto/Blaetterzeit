import type { ReactNode } from 'react';
import type { SteckbriefId } from '@/domain/figuren';
import { abstand, farbdesigns, kartenFarben, kartenGroessen, kartenNameGroesse, textstufe, ueberschriftAttr } from '@/theme';
import { Goldrand } from '../Schimmer';
import { Abschnitt, beinamenText, bezeichnung, festeSerife, fliesstext, HerzKnopf, istLang, nebentext, SzenenStelle, umbruch, type Gestalt, type KartenStilProps } from './gemeinsam';

const F = kartenFarben.sammelkarte;

// Eigene Zeichnungen, 24 × 24.
const KRONE = <path d="M4 8L8 12L12 6L16 12L20 8L18 18H6Z" />;
const HERZ = <path d="M12 19C5 14 4 11 4.5 8.500A4 4 0 0 1 12 8A4 4 0 0 1 19.500 8.500C20 11 19 14 12 19Z" />;
const DOLCHE = <path d="M6 5L16 15M18 5L8 15M13.500 17.500L18.500 12.500M10.500 17.500L5.500 12.500M16.500 15.500L19 18M7.500 15.500L5 18" />;
const STERN = <path d="M12 4.500L14.300 9.500L19.700 10.100L15.700 13.800L16.800 19.200L12 16.500L7.200 19.200L8.300 13.800L4.300 10.100L9.700 9.500Z" />;
const BURG = <path d="M4 20V9L7 11V6L12 9L17 6V11L20 9V20Z" />;
const AUGE = (
  <>
    <path d="M3 12Q12 4 21 12Q12 20 3 12Z" />
    <circle cx="12" cy="12" r="2.6" />
  </>
);
const FLUEGEL = <path d="M3 7C9 6 13 9 13 18C9 17 7 15 7 13C5 13 3 10 3 7ZM13 18C15 12 18 9 21 8C21 12 18 17 13 18Z" />;
const FEDER = <path d="M5 19C8 9 13 5 19 5C19 12 15 16 8.500 16M5 19L13 11" />;

const ZEICHEN_ROLLE: Record<string, ReactNode> = { Hauptfigur: KRONE, 'Love Interest': HERZ, Antagonist: DOLCHE, Nebenfigur: FEDER };

/** Kurze Angaben, die mit Zeichen unter dem Namen stehen. */
const FELDER: Partial<Record<SteckbriefId, ReactNode>> = { zugehoerigkeit: BURG, faehigkeiten: AUGE, begleiter: FLUEGEL };

function gestalt(akzent: string, werte: Werte): Gestalt {
  const text = { ...fliesstext, color: werte.dunkelbraun };
  const neben = { ...nebentext, color: werte.tertiaer };
  return {
    akzent,
    aufAkzent: werte.hintergrund,
    text,
    neben,
    titel: { ...festeSerife, ...textstufe('titel'), fontWeight: 600, lineHeight: 1.3, color: akzent },
    name: { ...festeSerife, ...textstufe('text'), fontWeight: 600, lineHeight: 1.35, ...umbruch, color: werte.dunkelbraun },
    steckbrief: (zeilen) => {
      const felder = zeilen.filter((z) => z.feld && FELDER[z.feld] && !istLang(z.wert));
      return (
        <>
          {felder.length > 0 ? (
            <div style={{ display: 'flex', borderTop: `1px solid ${werte.ghostframe}`, borderBottom: `1px solid ${werte.ghostframe}`, marginBottom: '6px' }}>
              {felder.map((z) => (
                <div key={z.feld} style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', padding: '10px 3px', textAlign: 'center' }}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={akzent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: '0 auto 4px' }}>
                    {FELDER[z.feld!]}
                  </svg>
                  {/* Bezeichnung steht sichtbar unter der Angabe. */}
                  <div style={{ order: 1, ...neben, fontSize: kartenGroessen.sammelkarteFeld, lineHeight: 1.3 }}>
                    {bezeichnung(z.name)}
                  </div>
                  <div style={{ ...text, ...textstufe('meta'), fontWeight: 600, lineHeight: 1.3 }}>{z.wert}</div>
                </div>
              ))}
            </div>
          ) : null}
          {zeilen
            .filter((z) => !felder.includes(z))
            .map((z, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: abstand('l'), padding: '7px 0', borderBottom: `1px solid ${werte.ghostframe}` }}>
                <span style={{ ...neben, flex: '0 0 auto', maxWidth: '50%' }}>{bezeichnung(z.name)}</span>
                <span style={{ ...text, ...textstufe('meta'), minWidth: 0, fontWeight: 600, textAlign: 'right' }}>{z.wert}</span>
              </div>
            ))}
        </>
      );
    },
    wort: () => ({ padding: '6px 12px', borderRadius: '20px', backgroundColor: akzent, color: werte.hintergrund, ...textstufe('meta') }),
    szenenbild: { border: `2px solid ${F.goldlinie}` },
    abstand: '20px',
  };
}
type Werte = (typeof farbdesigns)['klassisch']['werte'];

function Abzeichen({ akzent, schrift, children }: { akzent: string; schrift: string; children: ReactNode }) {
  return (
    <svg aria-hidden="true" width="46" height="52" viewBox="0 0 46 52" style={{ display: 'block' }}>
      <path d="M23 2L43 13V39L23 50L3 39V13Z" fill={akzent} stroke={F.abzeichenRand} strokeWidth="2.5" />
      <g transform="translate(11 14)" fill="none" stroke={schrift} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

/** Sammelkarte: Karte im Goldrahmen vor rotem Samt, oben das Bild mit Abzeichen und Herz. */
export default function Sammelkarte({ inhalt, bild, seitenanzeige, akzent, farbdesign, herz }: KartenStilProps) {
  const { werte } = farbdesigns[farbdesign];
  const g = gestalt(akzent, werte);
  const zeichen = inhalt.art === 'ort' ? BURG : inhalt.art === 'szene' ? AUGE : (ZEICHEN_ROLLE[inhalt.rolle ?? ''] ?? STERN);
  const unterzeile = [inhalt.rolle, inhalt.beinamen ? beinamenText(inhalt.beinamen) : undefined].filter(Boolean).join(', ');
  const herzKnopf = herz ? <HerzKnopf {...herz} rand={bild ? F.herzRand : akzent} stil={{ color: akzent }} /> : null;
  return (
    <Goldrand schimmer={inhalt.liebling ? 'rahmen' : undefined} lang radius={24} breite={10} attribute={{ 'data-goldrahmen': '' }} stil={{ margin: `${abstand('s')} 6px 34px`, boxShadow: F.schatten }}>
      <div data-karte-grund="" style={{ backgroundColor: werte.hintergrund, color: werte.dunkelbraun }}>
        {bild ? (
          <div data-karte-bildrahmen="" style={{ position: 'relative', borderBottom: `3px solid ${F.goldlinie}` }}>
            {bild}
            <div style={{ position: 'absolute', inset: 0, background: F.glanz, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', left: '12px', top: '12px', pointerEvents: 'none' }}>
              <Abzeichen akzent={akzent} schrift={werte.hintergrund}>{zeichen}</Abzeichen>
            </div>
            {herzKnopf ? <div style={{ position: 'absolute', right: '5px', top: '8px' }}>{herzKnopf}</div> : null}
            {seitenanzeige ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: '12px', color: F.seitenanzeige, pointerEvents: 'none' }}>{seitenanzeige}</div> : null}
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 8px 0 16px' }}>
            <Abzeichen akzent={akzent} schrift={werte.hintergrund}>{zeichen}</Abzeichen>
            {herzKnopf}
          </div>
        )}
        <div style={{ padding: '14px 18px 24px' }}>
          <h2 data-karte-name="" {...ueberschriftAttr} style={{ margin: 0, ...festeSerife, fontSize: kartenNameGroesse('sammelkarte', inhalt.name), fontWeight: 600, lineHeight: 1.2, ...umbruch, color: werte.dunkelbraun }}>
            {inhalt.name}
          </h2>
          {unterzeile ? <p style={{ margin: '3px 0 0', ...g.neben }}>{unterzeile}</p> : null}
          <SzenenStelle inhalt={inhalt} g={g} stil={{ marginTop: '10px' }} />
          {inhalt.abschnitte.map((a) => (
            <Abschnitt key={a.id} a={a} g={g} stil={a.art === 'zeilen' ? { marginTop: '12px' } : undefined} />
          ))}
        </div>
      </div>
    </Goldrand>
  );
}
