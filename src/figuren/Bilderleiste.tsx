import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { bewegungReduziert, GESTE_BEWEGT_PX, wischrichtung } from '@/buchdetails/wenden';
import { abstand } from '@/theme';
import { Ausschnitt, kachelStil } from './bausteine';
import type { KartenBild } from '@/domain/figuren';

export const BLAETTERN = 'transform 260ms cubic-bezier(0.25, 0.8, 0.3, 1)';

/** Durchwischbare Bilder einer Karte (REQ-192); Antippen öffnet die Großansicht. Geladen werden nur die Nachbarn. */
export function Bilderleiste({ bilder, aktiv, onAktiv, onAntippen, verhaeltnis, name, laden }: {
  bilder: readonly KartenBild[];
  aktiv: number;
  onAktiv: (stelle: number) => void;
  onAntippen: () => void;
  verhaeltnis: number;
  name: string;
  laden: (id: string) => Promise<string | undefined>;
}) {
  const [zug, setZug] = useState(0);
  const geste = useRef<{ id: number; x: number; y: number } | null>(null);
  const bewegt = useRef(false);

  const start = (e: ReactPointerEvent) => {
    if (geste.current) return;
    geste.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    bewegt.current = false;
  };
  const bewegen = (e: ReactPointerEvent) => {
    const g = geste.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (Math.hypot(dx, e.clientY - g.y) >= GESTE_BEWEGT_PX) bewegt.current = true;
    // Am ersten und letzten Bild gibt der Streifen nur wenig nach.
    const rand = (dx > 0 && aktiv === 0) || (dx < 0 && aktiv === bilder.length - 1);
    setZug(Math.abs(dx) > Math.abs(e.clientY - g.y) ? (rand ? dx / 4 : dx) : 0);
  };
  const ende = (e: ReactPointerEvent, abgebrochen = false) => {
    const g = geste.current;
    if (!g || g.id !== e.pointerId) return;
    geste.current = null;
    setZug(0);
    const richtung = abgebrochen ? null : wischrichtung(e.clientX - g.x, e.clientY - g.y);
    if (richtung) onAktiv(Math.min(bilder.length - 1, Math.max(0, aktiv + (richtung === 'links' ? 1 : -1))));
    // Ein Klick direkt nach dem Wischen ist kein Antippen.
    if (bewegt.current) setTimeout(() => (bewegt.current = false), 30);
  };

  return (
    <div
      onPointerDown={start}
      onPointerMove={bewegen}
      onPointerUp={ende}
      onPointerCancel={(e) => ende(e, true)}
      style={{ overflow: 'hidden', width: '100%', aspectRatio: String(verhaeltnis), borderRadius: 'inherit', touchAction: 'pan-y' }}
    >
      <div style={{ display: 'flex', height: '100%', transform: `translateX(calc(${-100 * aktiv}% + ${zug}px))`, transition: zug !== 0 || bewegungReduziert() ? 'none' : BLAETTERN }}>
        {bilder.map((b, i) => (
          <button
            key={b.id}
            type="button"
            data-karte-bild={i}
            data-aktiv={i === aktiv ? 'true' : 'false'}
            aria-hidden={i === aktiv ? undefined : true}
            tabIndex={i === aktiv ? undefined : -1}
            aria-label={`Bild ${i + 1} von ${bilder.length} groß ansehen`}
            onClick={() => {
              if (!bewegt.current) onAntippen();
            }}
            style={{ ...kachelStil, flex: '0 0 100%' }}
          >
            {Math.abs(i - aktiv) <= 1 ? <Ausschnitt bild={b} name={name} laden={laden} verhaeltnis={verhaeltnis} radius={0} schatten={false} /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Stellen unter den Bildern, die aktive als Pille wie bei der Seitenanzeige des Buches; Farbe über `color`. */
export function Bildstellen({ anzahl, aktiv }: { anzahl: number; aktiv: number }) {
  return (
    <div data-karte-seitenanzeige="" role="img" aria-label={`Bild ${aktiv + 1} von ${anzahl}`} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: abstand('s') }}>
      {Array.from({ length: anzahl }, (_, i) => (
        <span key={i} aria-current={i === aktiv ? 'true' : undefined} style={{ width: i === aktiv ? '18px' : '6px', height: '6px', borderRadius: '3px', backgroundColor: 'currentColor', opacity: i === aktiv ? 1 : 0.4 }} />
      ))}
    </div>
  );
}
