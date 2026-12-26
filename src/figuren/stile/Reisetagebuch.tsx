import type { CSSProperties, ReactNode } from 'react';
import { abstand, kartenFarben, kartenGroessen, kartenNameGroesse, schriften, textstufe, ueberschriftAttr } from '@/theme';
import { Goldrand } from '../Schimmer';
import type { BeziehungInhalt } from '../karteninhalt';
import { Abschnitt, beinamenText, bezeichnung, festeSerife, fliesstext, flaechenFarben, nebentext, SzenenStelle, umbruch, type Gestalt, type KartenStilProps, type Zeilen } from './gemeinsam';

const F = kartenFarben.reisetagebuch;
const hand: CSSProperties = { fontFamily: schriften.greatvibes.folge, fontWeight: 400 };
const kursiv: CSSProperties = { ...festeSerife, fontStyle: 'italic' };
const schatten = (staerke: string) => `${staerke} ${F.schatten}`;

const WORT_DREHUNG = [-2, 1.5, -1, 2];

const gestalt = (akzent: string): Gestalt => ({
  akzent,
  aufAkzent: F.zettel,
  text: { ...fliesstext, ...kursiv, fontSize: kartenGroessen.tagebuchText, lineHeight: 1.5, color: F.text },
  neben: { ...nebentext, color: F.nebentext },
  titel: { ...hand, fontSize: kartenGroessen.tagebuchTitel, lineHeight: 1.15, color: akzent },
  name: { ...kursiv, ...textstufe('titel'), fontWeight: 600, lineHeight: 1.3, ...umbruch, color: F.text },
  steckbrief,
  wort: (i) => ({
    padding: '7px 13px',
    ...kursiv,
    ...textstufe('text'),
    color: F.text,
    backgroundColor: F.bunteZettel[i % F.bunteZettel.length],
    transform: `rotate(${WORT_DREHUNG[i % WORT_DREHUNG.length]}deg)`,
    boxShadow: schatten('0 2px 4px') + '25',
  }),
  zettel: {
    flaeche: F.zettel,
    stil: (i, lang) => ({ padding: '7px 14px', marginBottom: '14px', transform: `rotate(${lang ? 0 : i === 0 ? -0.5 : i % 2 ? -0.7 : 0.6}deg)`, boxShadow: schatten('0 3px 9px') + '30' }),
  },
  notiz: {
    flaeche: F.notiz,
    stil: (lang) => ({ padding: '13px 16px', lineHeight: '26px', backgroundImage: `repeating-linear-gradient(transparent 0 25px, ${F.notizLinie} 25px 26px)`, transform: lang ? undefined : 'rotate(0.6deg)', boxShadow: schatten('0 3px 9px') + '30' }),
  },
  szenenbild: { border: `3px solid ${F.zettel}`, borderRadius: '2px', boxShadow: schatten('0 1px 5px') + '66' },
  abstand: abstand('xl'),
});

/** Ausgefüllte Zeilen auf gepunkteter Linie. */
function steckbrief(zeilen: Zeilen) {
  return zeilen.map((z, i) => (
    <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: '7px', marginBottom: '9px' }}>
      <span style={{ ...nebentext, flex: '0 1 auto', maxWidth: '50%', color: F.nebentext }}>{bezeichnung(z.name)}</span>
      <span style={{ flex: '1 1 0', minWidth: 0, paddingLeft: '4px', borderBottom: `1.5px dotted ${F.linie}`, ...kursiv, fontSize: kartenGroessen.tagebuchText, lineHeight: 1.45, whiteSpace: 'pre-wrap', ...umbruch, color: F.text }}>{z.wert}</span>
    </div>
  ));
}

function Klebeband({ farbe, stil }: { farbe: string; stil: CSSProperties }) {
  return <span aria-hidden="true" style={{ position: 'absolute', width: '84px', height: '24px', background: `repeating-linear-gradient(90deg, ${farbe}CC 0 8px, ${farbe}99 8px 16px)`, pointerEvents: 'none', ...stil }} />;
}

/** Foto mit weißem Rand und Bildunterschrift; mit `liebling` im Goldrand. */
function Polaroid({ unterschrift, liebling = false, hauptbild = false, stil, children }: { unterschrift?: string; liebling?: boolean; hauptbild?: boolean; stil: CSSProperties; children: ReactNode }) {
  const foto = (
    <>
      <div {...(hauptbild ? { 'data-karte-bildrahmen': '' } : {})} style={{ overflow: 'hidden' }}>
        {children}
      </div>
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '38px', padding: '2px 4px', boxSizing: 'border-box', textAlign: 'center', ...hand, fontSize: kartenGroessen.tagebuchBildtext, lineHeight: 1.1, color: F.text }}>
        {unterschrift ? <span style={{ maxWidth: '100%', ...umbruch }}>{unterschrift}</span> : null}
      </div>
    </>
  );
  const papier: CSSProperties = { backgroundColor: F.zettel, boxSizing: 'border-box' };
  return liebling ? (
    <Goldrand schimmer="polaroid" radius={3} breite={3} stil={stil} innenStil={{ ...papier, padding: '8px 8px 0' }}>
      {foto}
    </Goldrand>
  ) : (
    <div style={{ position: 'relative', ...papier, padding: '9px 9px 0', boxShadow: schatten('0 5px 14px') + '45', ...stil }}>{foto}</div>
  );
}

function Siegel({ buchstabe, akzent, stil }: { buchstabe: string; akzent: string; stil?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      data-siegel={buchstabe}
      style={{ position: 'relative', flex: '0 0 auto', display: 'grid', placeItems: 'center', width: '82px', height: '82px', transform: 'rotate(-9deg)', ...hand, fontSize: kartenGroessen.tagebuchSiegel, lineHeight: 1, color: F.siegelSchrift, ...stil }}
    >
      <svg width="82" height="82" viewBox="0 0 82 82" style={{ position: 'absolute', inset: 0, zIndex: -1, filter: `drop-shadow(0 3px 4px ${F.siegelTief})` }}>
        <path d="M41 4Q52 1 58 10Q71 10 72 23Q82 31 77 42Q81 55 69 61Q66 74 53 73Q43 82 33 75Q19 77 15 65Q2 59 6 45Q0 33 10 25Q11 12 24 11Q31 1 41 4Z" fill={akzent} />
        <circle cx="41" cy="41" r="25" fill="none" stroke={F.siegelTief} strokeWidth="3" />
        <circle cx="41" cy="40" r="25" fill="none" stroke={F.siegelHoch} strokeWidth="1" />
      </svg>
    </span>
  );
}

/** Vorname für die Bildunterschrift; Anreden und Artikel allein sagen zu wenig. */
export function rufname(name: string): string {
  const wort = name.split(/\s+/)[0];
  return /\.$/.test(wort) || /^(der|die|das|the|frau|herr|lady|lord|sir)$/i.test(wort) ? name : wort;
}

const partnerbild = (inhalt: KartenStilProps['inhalt']): BeziehungInhalt | undefined => inhalt.abschnitte.flatMap((a) => (a.art === 'beziehungen' ? a.eintraege : [])).find((b) => b.mitBild);

/** Reisetagebuch: Schreibschrift auf hellem Papier, eingeklebte Fotos, Zettel und Siegel. */
export default function Reisetagebuch({ inhalt, bild, seitenanzeige, weiteresBild, akzent }: KartenStilProps) {
  const g = gestalt(akzent);
  const figur = inhalt.art === 'figur';
  const partner = figur ? partnerbild(inhalt) : undefined;
  const zweites = partner ? partner.bild(0) : weiteresBild;
  const siegel = figur ? <Siegel buchstabe={[...inhalt.name.trim()][0]?.toLocaleUpperCase('de') ?? ''} akzent={akzent} stil={bild ? { position: 'absolute', right: '4px', top: zweites ? '66%' : '36%' } : { margin: '-6px 4px 0 auto' }} /> : null;
  const rolle = figur && inhalt.rolle ? (
    <span data-karte-akzent="" style={{ display: 'inline-block', maxWidth: '100%', boxSizing: 'border-box', padding: '4px 10px', border: `2px solid ${akzent}`, borderRadius: '5px', transform: 'rotate(-4deg)', ...nebentext, lineHeight: 1.3, fontWeight: 600, color: akzent }}>
      {inhalt.rolle}
    </span>
  ) : null;
  return (
    <div style={{ position: 'relative', zIndex: 0, color: F.text, ...flaechenFarben(F.bildFlaeche, F.nebentext) }}>
      <h2 data-karte-name="" data-karte-akzent="" {...ueberschriftAttr} style={{ margin: 0, ...hand, fontSize: kartenNameGroesse('reisetagebuch', inhalt.name), lineHeight: 1.12, ...umbruch, color: akzent }}>
        {inhalt.name}
      </h2>
      {inhalt.beinamen ? <p style={{ margin: '4px 0 0', ...kursiv, ...textstufe('text'), lineHeight: 1.4, ...umbruch, color: F.nebentext }}>{beinamenText(inhalt.beinamen)}</p> : null}
      {!figur && inhalt.rolle ? <p style={{ margin: '2px 0 0', ...kursiv, ...textstufe('text'), lineHeight: 1.4, ...umbruch, color: F.nebentext }}>{inhalt.rolle}</p> : null}
      <SzenenStelle inhalt={inhalt} g={g} stil={{ marginTop: '10px' }} />
      {bild && figur ? (
        <>
          <div style={{ position: 'relative', marginTop: '24px' }}>
            {zweites ? (
              <Polaroid unterschrift={partner ? rufname(partner.name) : undefined} stil={{ position: 'absolute', right: '-6px', top: '18px', width: '39%', transform: 'rotate(7deg)' }}>
                {zweites}
              </Polaroid>
            ) : null}
            <Polaroid hauptbild liebling={inhalt.liebling} unterschrift={`${rufname(inhalt.name)}, ${inhalt.seit}`} stil={{ width: '67%', transform: 'rotate(-3deg)' }}>
              {bild}
            </Polaroid>
            <Klebeband farbe={F.klebebandRot} stil={{ left: '19%', top: '-12px', transform: 'rotate(-6deg)' }} />
            {zweites ? <Klebeband farbe={F.klebebandGruen} stil={{ right: '4%', top: '5px', transform: 'rotate(12deg)' }} /> : null}
            {siegel}
          </div>
          {seitenanzeige ? <div style={{ width: '67%', marginTop: '18px', color: akzent }}>{seitenanzeige}</div> : null}
          {rolle ? <div style={{ marginTop: seitenanzeige ? '14px' : '22px' }}>{rolle}</div> : null}
        </>
      ) : bild ? (
        <>
          <div style={{ position: 'relative', marginTop: '24px' }}>
            <Polaroid hauptbild unterschrift={inhalt.art === 'ort' ? `${inhalt.name}, ${inhalt.seit}` : (inhalt.ort?.name ?? inhalt.name)} stil={{ transform: `rotate(${inhalt.art === 'ort' ? -1.5 : 1.2}deg)` }}>
              {bild}
            </Polaroid>
            {inhalt.art === 'ort' ? (
              <Klebeband farbe={F.klebebandRot} stil={{ left: '37%', top: '-12px', transform: 'rotate(-4deg)' }} />
            ) : (
              <>
                <Klebeband farbe={F.klebebandGruen} stil={{ left: '30px', top: '-12px', transform: 'rotate(-7deg)' }} />
                <Klebeband farbe={F.klebebandRot} stil={{ right: '26px', top: '-9px', transform: 'rotate(9deg)' }} />
              </>
            )}
          </div>
          {seitenanzeige ? <div style={{ marginTop: '18px', color: akzent }}>{seitenanzeige}</div> : null}
        </>
      ) : figur ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: abstand('l'), marginTop: abstand('l') }}>
          {rolle}
          {siegel}
        </div>
      ) : null}
      {inhalt.abschnitte.map((a) => (
        <Abschnitt key={a.id} a={a} g={g} stil={a.art === 'zeilen' && (bild || figur) ? { marginTop: '24px' } : undefined} />
      ))}
    </div>
  );
}
