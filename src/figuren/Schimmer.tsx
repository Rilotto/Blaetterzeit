import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { bewegungReduziert } from '@/buchdetails/wenden';
import { schimmerFarben } from '@/theme';

// Goldrand und Goldschimmer der Lieblingsfiguren (REQ-196). Bewegt werden nur transform und opacity.

const flaeche: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none' };

/** Goldrand der Breite `breite` um den Inhalt; mit `schimmer` laufen Glanz und Schein, solange er zu sehen ist. */
export function Goldrand({ schimmer, radius, breite, lang = false, pausiert = false, fuellend = false, attribute, stil, innenStil, children }: {
  /** Kennung `data-schimmer`; ohne Angabe bleibt der Rand ruhig. */
  schimmer?: string;
  /** Außenradius in px. */
  radius: number;
  breite: number;
  /** Rand etwa so hoch wie der Bildschirm oder höher: Der Glanz läuft im sichtbaren Teil. */
  lang?: boolean;
  /** Hält Glanz und Schein an, z. B. solange etwas darüber liegt. */
  pausiert?: boolean;
  /** Der Inhalt füllt die durch `stil` vorgegebene Größe. */
  fuellend?: boolean;
  attribute?: Record<`data-${string}`, string>;
  stil?: CSSProperties;
  innenStil?: CSSProperties;
  children?: ReactNode;
}) {
  const wurzel = useRef<HTMLSpanElement>(null);
  const [sichtbar, setSichtbar] = useState(typeof IntersectionObserver === 'undefined');
  const an = schimmer !== undefined;
  useEffect(() => {
    const el = wurzel.current;
    if (!an || !el || typeof IntersectionObserver === 'undefined') return;
    const beobachter = new IntersectionObserver((e) => setSichtbar(e[e.length - 1].isIntersecting));
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [an]);
  const still = bewegungReduziert();
  const laeuft = an && sichtbar && !pausiert && !still;
  const bewegung = (name: string): CSSProperties => (still ? { animation: 'none' } : { animation: `${name} infinite${laeuft ? '' : ' paused'}` });
  // Der Glanz überdeckt auch die Ecken, wenn er sich dreht.
  const seite = lang ? 'max(250%, 125vh)' : '250%';
  const glanz = (
    <span
      data-schimmer-glanz=""
      style={{ position: 'absolute', left: '50%', top: '50%', width: seite, aspectRatio: '1', margin: `calc(${seite} / -2) 0 0 calc(${seite} / -2)`, background: schimmerFarben.glanz, ...bewegung('bz-schimmer-lauf 9s linear'), willChange: laeuft ? 'transform' : 'auto' }}
    />
  );
  return (
    <span
      ref={wurzel}
      {...attribute}
      {...(an ? { 'data-schimmer': schimmer, 'data-laeuft': String(laeuft) } : {})}
      style={{ position: 'relative', display: 'block', boxSizing: 'border-box', borderRadius: `${radius}px`, padding: `${breite}px`, ...stil }}
    >
      {an ? <span style={{ ...flaeche, boxShadow: schimmerFarben.schein, opacity: 0.7, ...bewegung('bz-schimmer-schein 4.5s ease-in-out'), willChange: laeuft ? 'opacity' : 'auto' }} /> : null}
      <span style={{ ...flaeche, overflow: lang ? 'clip' : 'hidden', background: schimmerFarben.rand }}>
        {an ? lang ? <span style={{ position: 'sticky', top: 0, display: 'block', height: '100%', maxHeight: '100vh' }}>{glanz}</span> : glanz : null}
      </span>
      <span style={{ position: fuellend ? 'absolute' : 'relative', ...(fuellend ? { inset: `${breite}px` } : {}), display: 'block', borderRadius: `${Math.max(1, radius - breite)}px`, overflow: 'hidden', ...innenStil }}>{children}</span>
    </span>
  );
}
