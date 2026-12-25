import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { ansicht3dFarbe, buchdetailsFarbe, rueckseitenSchriftgroesse, schrift } from '@/theme';
import { ABSATZABSTAND, TEXTRAND, useRueckseitenLayout, ZEILENHOEHE, type Rueckseitenlayout } from './rueckseitenLayout';

interface Props {
  text: string;
  /** Größe der Fläche in px. */
  breite: number;
  hoehe: number;
}

const flaecheStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  padding: `${TEXTRAND.y}px ${TEXTRAND.x}px`,
  overflow: 'hidden',
  textAlign: 'center',
  fontFamily: schrift,
  fontWeight: 400,
  lineHeight: ZEILENHOEHE,
  color: buchdetailsFarbe('rueckseitentext'),
};

const kennungen = (l: Rueckseitenlayout) => ({
  'data-rueckseitentext': '',
  'data-schrift': String(l.px),
  ...(l.gekuerzt ? { 'data-gekuerzt': 'true' } : {}),
});

/** Text „Worum geht es?“ auf der Rückseite der Buchdarstellung (REQ-177), mittig in der größten passenden Schrift. */
export default function Rueckseitentext({ text, breite, hoehe, verdeckt }: Props & { verdeckt: boolean }) {
  const l = useRueckseitenLayout(text, breite, hoehe);
  return (
    <span {...(verdeckt ? {} : kennungen(l))} style={{ ...flaecheStil, fontSize: rueckseitenSchriftgroesse(l.px) }}>
      {l.absaetze.map((zeilen, i) => (
        <span key={i} data-absatz="" style={{ display: 'block', marginTop: i > 0 ? `${ABSATZABSTAND}em` : 0 }}>
          {zeilen.map((z, n) => (
            <span key={n} style={{ display: 'block', ...(l.gemessen ? { whiteSpace: 'nowrap' } : {}) }}>
              {z.text + z.danach}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * Texturpixel je Bildschirmpixel: etwas Reserve, weil das Modell größer als die Buchdarstellung ist und beim Drehen näher
 * kommt. Deutlich mehr würde beim Verkleinern flimmern.
 */
const TEXTUR_RESERVE = 1.25;

const texturStil: CSSProperties = { display: 'block', width: '100%', height: '100%', pointerEvents: 'none', color: ansicht3dFarbe('rueckseitentext') };

function zeichnen(c: HTMLCanvasElement, l: Rueckseitenlayout, breite: number, hoehe: number): void {
  if (!l.gemessen) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const f = Math.max(window.devicePixelRatio || 1, 2) * TEXTUR_RESERVE;
  c.width = Math.round(breite * f);
  c.height = Math.round(hoehe * f);
  ctx.scale(f, f);
  const px = l.px * l.zoom;
  ctx.font = `${px}px ${l.folge}`;
  ctx.fillStyle = getComputedStyle(c).color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const zeilenzahl = l.absaetze.reduce((s, z) => s + z.length, 0);
  const schritt = ZEILENHOEHE * px;
  let y = (hoehe - zeilenzahl * schritt - Math.max(0, l.absaetze.length - 1) * ABSATZABSTAND * px) / 2;
  // Grundlinie wie im Browser: Schrifthöhe mittig in der Zeile.
  const m = ctx.measureText('x');
  const grundlinie = (schritt + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  for (const zeilen of l.absaetze) {
    for (const z of zeilen) {
      ctx.fillText(z.text, breite / 2, y + grundlinie);
      y += schritt;
    }
    y += ABSATZABSTAND * px;
  }
}

/** Derselbe Text als Textur für die Rückseite des 3D-Modells (REQ-177), gestreckt auf die umgebende Fläche. */
export function RueckseitentextTextur({ text, breite, hoehe }: Props) {
  const l = useRueckseitenLayout(text, breite, hoehe);
  const leinwand = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (leinwand.current) zeichnen(leinwand.current, l, breite, hoehe);
  }, [l, breite, hoehe]);
  return (
    <canvas ref={leinwand} {...kennungen(l)} style={texturStil}>
      {l.text}
    </canvas>
  );
}
