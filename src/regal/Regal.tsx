import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { useElixier } from '@/design/designwahl';
import { elixierBilder, holzFarbe, startFarbe, textstufe } from '@/theme';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import type { RegalBuch, RegalVariante } from './regal';

// Regal (REQ-124, REQ-125): 2D-Walnussbrett auf Schmiedeeisen-Winkeln, darauf die Bücher mit ihrer Vorderseite,
// unten bündig. Dieselbe Komponente zeigt die Jahresziel-Kachel und die Vorschau im Fenster „Bücherziel“.
// Holz und Eisen sind SVG-Vektorgrafik in den festen Farbrollen „Holz Oberkante“, „Holz Brett“, „Holz Maserung“
// und „Eisen“ (src/theme/farben.ts, in allen Farbdesigns gleich).

/** Brett: Oberkante und Brettkörper in px bei Skala 1. */
const OBERKANTE_PX = 3;
const BRETT_PX = 9;
/** Winkelgröße in px bei Skala 1. */
/** „Ohne Halterung“ (REQ-153): keine Winkel, kein Platz darunter. */
const WINKEL = { schlicht: { b: 22, h: 24 }, filigran: { b: 26, h: 30 }, ohne: { b: 0, h: 0 } } as const;
/** Abstand zwischen den Büchern und zum Brettende in px bei Skala 1. */
const BUCH_ABSTAND = 4;
const RAND = 10;
/** Breite der Ausblendung am rechten Rand. */
const AUSBLENDEN_PX = 40;

/** Leicht abgerundete Brettecken in px (CEO 2026-12-27). */
const BRETT_RUNDUNG = 4;

/** Walnussbrett: Oberkante, Brett und Maserung; waagerecht gestreckt auf die volle Breite. */
export function Brett({ hoehe }: { hoehe: number }) {
  // Stil „Elixier“ (REQ-206): gealtertes Brett mit Moos; Oberkante und Dicke liegen an derselben Stelle.
  if (useElixier())
    return (
      <div data-regal-brett="" aria-hidden="true" style={{ position: 'relative', height: hoehe }}>
        <div style={{ position: 'absolute', left: -4, right: -4, top: -0.75 * hoehe, height: 2.35 * hoehe, zIndex: -1, backgroundImage: `url("${elixierBilder.brett1}")`, backgroundSize: '100% 100%' }} />
      </div>
    );
  return (
    <svg
      data-regal-brett=""
      aria-hidden="true"
      width="100%"
      height={hoehe}
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      style={{ display: 'block', borderRadius: `${BRETT_RUNDUNG}px` }}
    >
      <rect data-holz="brett" x="0" y="0" width="200" height="12" fill={holzFarbe('brett')} />
      <rect data-holz="oberkante" x="0" y="0" width="200" height={OBERKANTE_PX} fill={holzFarbe('oberkante')} />
      <g data-holz="maserung" fill="none" stroke={holzFarbe('maserung')} strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinecap="round">
        <path d="M0 6.2 C30 5.2 55 7.8 92 6.6 S150 5.1 200 6.9" vectorEffect="non-scaling-stroke" />
        <path d="M0 9.4 C26 10.3 70 8.6 118 9.7 S172 10.4 200 9.2" vectorEffect="non-scaling-stroke" />
        <path d="M64 7.9 C69 6.6 76 6.6 81 7.9" vectorEffect="non-scaling-stroke" />
        <path d="M146 8.2 C150 7.2 155 7.2 159 8.2" vectorEffect="non-scaling-stroke" />
      </g>
      <rect x="0" y="11.2" width="200" height="0.8" fill={holzFarbe('maserung')} />
    </svg>
  );
}

/**
 * Schmiedeeisen-Winkel. „Schlicht“: gerader Winkel mit Strebe. „Filigran“: Winkel mit geschwungenem Bogen, zwei
 * kräftigen Ranken und Zierkugel am Fuß. Der rechte Winkel ist gespiegelt, die Wandseite liegt außen.
 */
export function Winkel({ variante, skala = 1, gespiegelt = false, stil }: { variante: RegalVariante; skala?: number; gespiegelt?: boolean; stil?: CSSProperties }) {
  // „Ohne Halterung“ (REQ-153): das Brett ohne Wandwinkel.
  if (variante === 'ohne') return null;
  const m = WINKEL[variante];
  const eisen = holzFarbe('eisen');
  return (
    <svg
      data-regal-winkel={variante}
      data-eisen=""
      aria-hidden="true"
      width={m.b * skala}
      height={m.h * skala}
      viewBox={`0 0 ${m.b} ${m.h}`}
      style={{ display: 'block', overflow: 'visible', transform: gespiegelt ? 'scaleX(-1)' : undefined, ...stil }}
    >
      {variante === 'schlicht' ? (
        <g fill={eisen}>
          {/* Auflage unter dem Brett, Wandschenkel und gerade Strebe */}
          <rect x="0" y="0" width="22" height="3" rx="0.6" />
          <rect x="0" y="0" width="3" height="24" rx="0.6" />
          <path d="M1.5 19.5 L18.5 1.5 L21 3.6 L4 21.6 Z" data-regal-strebe="" />
        </g>
      ) : (
        <g fill="none" stroke={eisen} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Auflage und Wandschenkel */}
          <path d="M1.5 1.4 H24.5" />
          <path d="M1.5 1.4 V23.5" />
          {/* geschwungener Bogen vom Fuß zur Auflage */}
          <path d="M1.5 21.5 C3 11 12 4.5 23 1.6" data-regal-ranke="bogen" />
          {/* Ranke innen am Wandschenkel */}
          <path d="M1.6 13.5 C6.5 13.8 9 10 7 7.6 C5.6 6 3.4 7 4.3 8.8" data-regal-ranke="innen" />
          {/* Ranke am Ende der Auflage */}
          <path d="M24.5 1.4 C25 6 20.5 7.6 19.3 5.4 C18.5 3.8 20.4 3 21.2 4.2" data-regal-ranke="aussen" />
          {/* Zierkugel am Fuß */}
          <circle cx="1.5" cy="26.6" r="2.6" fill={eisen} stroke="none" data-regal-zierkugel="" />
        </g>
      )}
    </svg>
  );
}

const buchKnopfStil: CSSProperties = {
  flex: '0 0 auto',
  display: 'block',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

interface Props {
  /** Bücher von links nach rechts in px (src/regal/regal.ts). */
  buecher: readonly RegalBuch[];
  variante: RegalVariante;
  /** Antippen eines Buches; ohne Angabe nicht antippbar (Vorschau). */
  onBuch?: (buch: RegalBuch) => void;
  /** Hinweis auf dem leeren Brett (REQ-124, AK-5). */
  leerHinweis?: string;
  /** Skala von Brett, Winkeln und Abständen (Kachel 1, Vorschau kleiner). */
  skala?: number;
  /** Höhe der Bücherzeile, wenn das Brett leer ist. */
  leerHoehe?: number;
  /** Waagerecht scrollbar (Kachel); die Vorschau schneidet ab. */
  scrollbar?: boolean;
  kennung?: Record<`data-${string}`, string>;
}

/** Regal mit Brett, Winkeln und Büchern (REQ-124, REQ-125). */
export default function Regal({ buecher, variante, onBuch, leerHinweis, skala = 1, leerHoehe = 76, scrollbar = true, kennung }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [mehrRechts, setMehrRechts] = useState(false);
  const pruefen = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setMehrRechts(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);
  useLayoutEffect(pruefen, [pruefen, buecher]);
  useEffect(() => {
    window.addEventListener('resize', pruefen);
    return () => window.removeEventListener('resize', pruefen);
  }, [pruefen]);

  const brettHoehe = (OBERKANTE_PX + BRETT_PX) * skala;
  const winkel = WINKEL[variante];
  const unterHoehe = brettHoehe + winkel.h * skala;
  const winkelAbstand = `max(${RAND * skala}px, 7%)`;

  return (
    <div
      data-regal=""
      data-variante={variante}
      data-regal-anzahl={buecher.length}
      {...kennung}
      // Antippen außerhalb eines Buches öffnet nichts, auch nicht die Kachel (REQ-124).
      onClick={(e) => e.stopPropagation()}
      // Höchstens so breit wie die Kachel (REQ-124, AK-11): `contain: inline-size` verhindert, dass die Breite aller
      // Bücher die Kachel oder die Startseite verbreitert; die Bücher scrollen innerhalb des Regals.
      style={{ position: 'relative', cursor: 'default', boxSizing: 'border-box', width: '100%', maxWidth: '100%', minWidth: 0, contain: 'inline-size' }}
    >
      <div
        ref={scroller}
        data-regal-scroller=""
        data-regal-ausblenden={mehrRechts ? 'true' : 'false'}
        onScroll={pruefen}
        style={{
          width: '100%',
          maxWidth: '100%',
          overflowX: scrollbar ? 'auto' : 'hidden',
          overflowY: 'hidden',
          overscrollBehaviorX: 'contain',
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {/* Nur die Bücher scrollen; Brett und Winkel stehen fest darunter (REQ-124, AK-6/AK-12). */}
        <div data-regal-inhalt="" style={{ position: 'relative', width: 'max-content', minWidth: '100%' }}>
          <div
            data-regal-reihe=""
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: `${BUCH_ABSTAND * skala}px`,
              minHeight: buecher.length === 0 ? `${leerHoehe * skala}px` : undefined,
              padding: `0 ${RAND * skala}px`,
            }}
          >
            {buecher.length === 0 && leerHinweis ? (
              <p
                data-regal-hinweis=""
                style={{ flex: '1 1 auto', margin: 0, paddingBottom: `${6 * skala}px`, textAlign: 'center', ...textstufe('meta'), color: startFarbe('regalHinweis') }}
              >
                {leerHinweis}
              </p>
            ) : null}
            {buecher.map((b) => {
              const bild = b.cover ? (
                <img
                  src={b.cover}
                  alt={b.titel}
                  draggable={false}
                  {...buchFormAttr(b.breitePx)}
                  style={{ display: 'block', width: `${b.breitePx}px`, height: `${b.hoehePx}px`, objectFit: 'cover', ...buchForm(b.breitePx) }}
                />
              ) : (
                <CoverPlatzhalter breite={b.breitePx} hoehe={b.hoehePx} buchfarbe={b.buchfarbe} />
              );
              const attribute = {
                'data-regal-buch': b.id,
                'data-titel': b.titel,
                'data-breite-mm': String(b.breiteMm),
                'data-hoehe-mm': String(b.hoeheMm),
                'data-hoerbuch': b.hoerbuch ? 'true' : 'false',
              };
              const masse: CSSProperties = { width: `${b.breitePx}px`, height: `${b.hoehePx}px` };
              return onBuch ? (
                <button
                  key={b.id}
                  type="button"
                  aria-label={b.titel}
                  {...attribute}
                  onClick={(e) => {
                    e.stopPropagation();
                    onBuch(b);
                  }}
                  style={{ ...buchKnopfStil, ...masse }}
                >
                  {bild}
                </button>
              ) : (
                <span key={b.id} {...attribute} style={{ flex: '0 0 auto', display: 'block', ...masse }}>
                  {bild}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      {/* Brett höchstens so breit wie die Kachel, beide Winkel immer sichtbar; scrollt nicht mit (REQ-124, AK-12). */}
      <div data-regal-unterbau="" style={{ position: 'relative', width: '100%', maxWidth: '100%', overflow: 'hidden', paddingBottom: `${winkel.h * skala}px` }}>
        <Brett hoehe={brettHoehe} />
        <Winkel variante={variante} skala={skala} stil={{ position: 'absolute', left: winkelAbstand, top: `${brettHoehe}px` }} />
        <Winkel variante={variante} skala={skala} gespiegelt stil={{ position: 'absolute', right: winkelAbstand, top: `${brettHoehe}px` }} />
      </div>
      {/* Leichtes Ausblenden der Bücher am rechten Rand, solange rechts weitere folgen (REQ-124, AK-6). */}
      {mehrRechts ? (
        <div
          data-regal-ausblendung=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: `${unterHoehe}px`,
            width: `${AUSBLENDEN_PX}px`,
            pointerEvents: 'none',
            background: `linear-gradient(to right, color-mix(in srgb, ${startFarbe('karteFlaeche')} 0%, transparent), color-mix(in srgb, ${startFarbe('karteFlaeche')} 70%, transparent))`,
          }}
        />
      ) : null}
    </div>
  );
}
