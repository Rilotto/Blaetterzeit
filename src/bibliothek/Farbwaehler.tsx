import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { hexEingabePruefen, hexZuHsv, hsvZuHex, LIEBLINGSPLAETZE, type Hsv, type Lieblingsplaetze } from '@/domain/buchfarbe';
import { abstand, bibliothekFarbe, farbwaehlerFarben, textstufe } from '@/theme';
import { pilleStil } from './bausteine';
import { HALTEDAUER_MS } from './konstanten';

// Reiter „Farbe“ der Bearbeitungsleiste (REQ-163): aktuelle Farbe mit Hex-Wert (eintippbar) und „Standard“, vier
// Lieblingsplätze, Farbfeld (Sättigung waagerecht, Helligkeit senkrecht) und Farbton-Regler mit Regenbogen-Spur.
// Die Umrechnung liegt als reine Logik in src/domain/buchfarbe.ts.

/** Höhe des Farbfelds in px; Breite = verfügbare Breite. */
export const FARBFELD_HOEHE = 120;
/** Ersatzbreite des Farbfelds, wenn die Größe nicht messbar ist (z. B. Testumgebung). */
export const FARBFELD_ERSATZBREITE = 240;
export const STANDARD_TEXT = 'Standard';


interface Props {
  /** Aktuelle Farbe „#RRGGBB“ (bei „Standard“ der Wert der Standardfarbe an dieser Stelle). */
  farbe: string;
  /** Buchfarbe ist „Standard“. */
  standard: boolean;
  plaetze: Lieblingsplaetze;
  onFarbe: (hex: string) => void;
  onStandard: () => void;
  /** Antippen eines Lieblingsplatzes (leer: speichern, belegt: übernehmen). */
  onPlatzTippen: (i: number) => void;
  /** Gedrückthalten eines Lieblingsplatzes: mit der aktuellen Farbe überschreiben. */
  onPlatzHalten: (i: number) => void;
}

const klemme = (w: number) => Math.min(1, Math.max(0, w));

export default function Farbwaehler(p: Props) {
  const [hsv, setHsv] = useState<Hsv>(() => hexZuHsv(p.farbe));
  // Von außen geänderte Farbe (Hex-Eingabe, Lieblingsplatz, „Standard“, anderes Buch): Feld und Regler nachführen.
  // Der Farbton bleibt erhalten, solange die Farbe gleich ist (unbunte Farben haben keinen eigenen Farbton).
  useEffect(() => {
    setHsv((alt) => (hsvZuHex(alt) === p.farbe ? alt : hexZuHsv(p.farbe)));
  }, [p.farbe]);
  const [text, setText] = useState(p.farbe);
  useEffect(() => setText(p.farbe), [p.farbe]);

  const setzen = (neu: Hsv) => {
    setHsv(neu);
    const hex = hsvZuHex(neu);
    if (hex !== p.farbe || p.standard) p.onFarbe(hex);
  };

  // ---------- Farbfeld ----------
  const feldRef = useRef<HTMLDivElement>(null);
  const zieht = useRef(false);
  const feldPunkt = (x: number, y: number) => {
    const r = feldRef.current?.getBoundingClientRect();
    const breite = r && r.width > 0 ? r.width : FARBFELD_ERSATZBREITE;
    const hoehe = r && r.height > 0 ? r.height : FARBFELD_HOEHE;
    setzen({ h: hsv.h, s: klemme((x - (r?.left ?? 0)) / breite), v: klemme(1 - (y - (r?.top ?? 0)) / hoehe) });
  };
  const feldDruck = (ev: RPointerEvent<HTMLDivElement>) => {
    zieht.current = true;
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    feldPunkt(ev.clientX, ev.clientY);
  };

  // ---------- Hex-Eingabe ----------
  const hexUebernehmen = () => {
    const hex = hexEingabePruefen(text);
    if (hex === null) {
      setText(p.farbe);
      return;
    }
    setText(hex);
    if (hex !== p.farbe || p.standard) p.onFarbe(hex);
  };

  // ---------- Lieblingsplätze ----------
  const halten = useRef<{ i: number; t: ReturnType<typeof setTimeout> } | null>(null);
  const gehalten = useRef<number | null>(null);
  const haltenEnde = () => {
    if (halten.current) clearTimeout(halten.current.t);
    halten.current = null;
  };
  useEffect(() => haltenEnde, []);

  const flaeche: CSSProperties = { width: 44, height: 44, borderRadius: 10, background: p.farbe, border: `1px solid ${bibliothekFarbe('pilleRahmen')}`, flex: 'none' };
  return (
    <div data-farbwaehler="" style={{ display: 'grid', gap: abstand('s') }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: abstand('s') }}>
        <span data-farbe-aktuell={p.farbe} {...(p.standard ? { 'data-farbe-standard-aktiv': '' } : {})} aria-hidden="true" style={flaeche} />
        <input
          data-farbe-hex=""
          aria-label="Hex-Wert"
          value={text}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="characters"
          onChange={(ev) => setText(ev.target.value)}
          onBlur={hexUebernehmen}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter') {
              hexUebernehmen();
              ev.currentTarget.blur();
            }
          }}
          style={{ flex: '1 1 auto', minWidth: 0, height: 44, boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${bibliothekFarbe('pilleRahmen')}`, padding: `0 ${abstand('s')}`, fontFamily: 'inherit', ...textstufe('text'), color: bibliothekFarbe('leisteText'), background: 'transparent' }}
        />
        <button type="button" data-farbe-standard="" aria-pressed={p.standard} onClick={p.onStandard} style={{ ...pilleStil(p.standard), minHeight: 44 }}>
          {STANDARD_TEXT}
        </button>
      </div>
      <div role="group" aria-label="Lieblingsplätze" style={{ display: 'grid', gridTemplateColumns: `repeat(${LIEBLINGSPLAETZE}, 1fr)`, gap: abstand('s') }}>
        {p.plaetze.map((f, i) => (
          <button
            key={i}
            type="button"
            data-farbe-favorit={i}
            {...(f ? { 'data-farbe': f } : {})}
            aria-label={f ? `Lieblingsplatz ${i + 1}: ${f}` : `Lieblingsplatz ${i + 1}: leer`}
            onPointerDown={() => {
              haltenEnde();
              gehalten.current = null;
              halten.current = {
                i,
                t: setTimeout(() => {
                  halten.current = null;
                  gehalten.current = i;
                  p.onPlatzHalten(i);
                }, HALTEDAUER_MS),
              };
            }}
            onPointerUp={haltenEnde}
            onPointerLeave={haltenEnde}
            onPointerCancel={haltenEnde}
            onContextMenu={(ev) => ev.preventDefault()}
            onClick={() => {
              haltenEnde();
              if (gehalten.current === i) {
                gehalten.current = null;
                return;
              }
              p.onPlatzTippen(i);
            }}
            style={{
              height: 44,
              borderRadius: 12,
              border: f ? `1px solid ${bibliothekFarbe('pilleRahmen')}` : `1.5px dashed ${bibliothekFarbe('pilleRahmen')}`,
              background: f ?? 'transparent',
              cursor: 'pointer',
              padding: 0,
              WebkitTouchCallout: 'none',
              userSelect: 'none',
            }}
          />
        ))}
      </div>
      <div
        ref={feldRef}
        data-farbe-feld=""
        data-farbton={Math.round(hsv.h)}
        data-saettigung={hsv.s.toFixed(3)}
        data-helligkeit={hsv.v.toFixed(3)}
        aria-label="Sättigung und Helligkeit"
        onPointerDown={feldDruck}
        onPointerMove={(ev) => {
          if (zieht.current) feldPunkt(ev.clientX, ev.clientY);
        }}
        onPointerUp={() => {
          zieht.current = false;
        }}
        onPointerCancel={() => {
          zieht.current = false;
        }}
        onClick={(ev) => feldPunkt(ev.clientX, ev.clientY)}
        style={{
          position: 'relative',
          height: FARBFELD_HOEHE,
          borderRadius: 12,
          touchAction: 'none',
          cursor: 'crosshair',
          background: `linear-gradient(to top, ${farbwaehlerFarben.feldSchwarz}, transparent), linear-gradient(to right, ${farbwaehlerFarben.feldWeiss}, ${hsvZuHex({ h: hsv.h, s: 1, v: 1 })})`,
        }}
      >
        <span
          aria-hidden="true"
          data-farbfeld-marke=""
          style={{ position: 'absolute', left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, width: 16, height: 16, marginLeft: -8, marginTop: -8, borderRadius: '50%', border: `2px solid ${farbwaehlerFarben.markeRahmen}`, boxShadow: farbwaehlerFarben.markeSchatten, pointerEvents: 'none' }}
        />
      </div>
      <input
        type="range"
        data-farbe-farbton=""
        aria-label="Farbton"
        min={0}
        max={360}
        step={1}
        value={Math.round(hsv.h)}
        onChange={(ev) => setzen({ ...hsv, h: Number(ev.target.value) % 360 })}
        style={{ width: '100%', height: 24, margin: 0, borderRadius: 12, appearance: 'none', WebkitAppearance: 'none', background: farbwaehlerFarben.regenbogen, cursor: 'pointer' }}
        data-regenbogen=""
      />
    </div>
  );
}
