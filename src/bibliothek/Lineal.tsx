import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { bibliothekFarbe, bibliothekFesteFarbe, schrift, schriftgroesse } from '@/theme';
import { HINWEISE, LINEAL_MAX_CM, LINEAL_MIN_CM, LINEAL_PX_JE_CM, LINEAL_SCHRITT_CM, LINEAL_SICHT_CM, cmText } from './konstanten';
import { linealRunden, linealStriche, linealWert, type LinealAchse, type MassFeld } from './logik';
import { Linie } from './Symbole';

// Reiter „Maße“ der Bearbeitungsleiste (REQ-142): Umschalter ↕ ↔, Wert in cm und waagerecht verschiebbare Skala.

const FELD_TEXT: Record<MassFeld, string> = { hoehe: 'Buchhöhe', breite: 'Buchbreite', dicke: 'Buchdicke' };

interface Props {
  achse: LinealAchse;
  feld: MassFeld;
  wertCm: number;
  /** Passt das Buch mit diesen Maßen nicht mehr (Hinweis, „Sichern“ gesperrt). */
  passtNicht: boolean;
  onAchse: (a: LinealAchse) => void;
  /** Neuer Wert (bereits gerundet und begrenzt). */
  onWert: (cm: number) => void;
}

const pille = (an: boolean): CSSProperties => ({
  width: 44,
  height: 36,
  display: 'grid',
  placeItems: 'center',
  border: `1px solid ${an ? bibliothekFarbe('pilleAktivFlaeche') : bibliothekFarbe('pilleRahmen')}`,
  background: an ? bibliothekFarbe('pilleAktivFlaeche') : 'transparent',
  color: an ? bibliothekFarbe('pilleAktivSchrift') : bibliothekFarbe('leisteText'),
  borderRadius: 18,
  cursor: 'pointer',
  padding: 0,
});

export default function Lineal({ achse, feld, wertCm, passtNicht, onAchse, onWert }: Props) {
  const start = useRef<{ x: number; cm: number; id: number } | null>(null);
  const melden = (cm: number) => {
    if (Math.abs(cm - wertCm) > 1e-9) onWert(cm);
  };
  const druck = (ev: RPointerEvent<HTMLDivElement>) => {
    start.current = { x: ev.clientX, cm: wertCm, id: ev.pointerId };
    try {
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
    } catch {
      // Kein Pointer-Capture (z. B. Testumgebung): Bewegungen kommen trotzdem am Element an.
    }
  };
  const bewegt = (ev: RPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s) return;
    ev.preventDefault();
    melden(linealWert(s.cm, ev.clientX - s.x));
  };
  const los = () => {
    start.current = null;
  };
  const taste = (ev: KeyboardEvent<HTMLDivElement>) => {
    const d = ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    ev.preventDefault();
    melden(linealRunden(wertCm + d * LINEAL_SCHRITT_CM));
  };

  return (
    <div data-lineal="" data-lineal-feld={feld}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div role="group" aria-label="Maß" style={{ display: 'flex', gap: 4 }}>
          <button type="button" data-lineal-achse="hoehe" aria-label="Höhe" aria-pressed={achse === 'hoehe'} onClick={() => onAchse('hoehe')} style={pille(achse === 'hoehe')}>
            <Linie name="hoehe" groesse={18} />
          </button>
          <button type="button" data-lineal-achse="breite" aria-label="Breite" aria-pressed={achse === 'breite'} onClick={() => onAchse('breite')} style={pille(achse === 'breite')}>
            <Linie name="breite" groesse={18} />
          </button>
        </div>
        <b data-lineal-wert="" style={{ fontFamily: schrift, fontSize: schriftgroesse('seite'), fontWeight: 500, color: bibliothekFarbe('leisteText') }}>
          {cmText(wertCm)}
        </b>
        <span style={{ width: 92 }} />
      </div>
      <div style={{ textAlign: 'center', fontSize: schriftgroesse('label'), color: bibliothekFarbe('leisteTextSchwach'), margin: '4px 0 8px' }}>{FELD_TEXT[feld]}</div>
      <div
        data-lineal-skala=""
        data-lineal-px-je-cm={LINEAL_PX_JE_CM}
        role="slider"
        tabIndex={0}
        aria-label={FELD_TEXT[feld]}
        aria-valuemin={LINEAL_MIN_CM}
        aria-valuemax={LINEAL_MAX_CM}
        aria-valuenow={wertCm}
        aria-valuetext={cmText(wertCm)}
        onPointerDown={druck}
        onPointerMove={bewegt}
        onPointerUp={los}
        onPointerCancel={los}
        onKeyDown={taste}
        style={{ position: 'relative', height: 54, overflow: 'hidden', touchAction: 'none', cursor: 'ew-resize', borderRadius: 12, background: bibliothekFarbe('knopfFlaeche'), userSelect: 'none' }}
      >
        {linealStriche(wertCm, LINEAL_SICHT_CM).map((s) => (
          <div key={s.mm}>
            <div
              style={{
                position: 'absolute',
                left: `calc(50% + ${s.xPx}px)`,
                bottom: 20,
                width: 1,
                height: s.art === 'cm' ? 24 : s.art === 'halb' ? 16 : 9,
                background: bibliothekFarbe('leisteTextSchwach'),
              }}
            />
            {s.art === 'cm' ? (
              <div style={{ position: 'absolute', left: `calc(50% + ${s.xPx}px)`, bottom: 2, transform: 'translateX(-50%)', fontSize: schriftgroesse('label'), color: bibliothekFarbe('leisteTextSchwach') }}>
                {s.mm / 10}
              </div>
            ) : null}
          </div>
        ))}
        <div style={{ position: 'absolute', left: '50%', top: 6, bottom: 6, width: 3, borderRadius: 2, transform: 'translateX(-50%)', background: bibliothekFesteFarbe('auswahl') }} />
      </div>
      {passtNicht ? (
        <div data-lineal-hinweis="" role="alert" style={{ textAlign: 'center', marginTop: 6, fontSize: schriftgroesse('meta'), color: bibliothekFarbe('entfernen') }}>
          {HINWEISE.masse}
        </div>
      ) : null}
    </div>
  );
}
