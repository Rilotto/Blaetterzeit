import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Ceo } from '@/bibliothek/Symbole';
import { DOPPELTIPP_MS } from '@/buchdetails/doppeltipp';
import { bewegungReduziert, GESTE_BEWEGT_PX, wischrichtung } from '@/buchdetails/wenden';
import type { KartenBild } from '@/domain/figuren';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abstand, bildschirmrand, grossansichtFarben, pillenhoehe, textstufe } from '@/theme';
import { Bildstellen, BLAETTERN } from './Bilderleiste';

const ZOOM_DOPPELTIPP = 2.5;
const ZOOM_MAX = 5;

interface Lage {
  zoom: number;
  x: number;
  y: number;
}
const GANZ: Lage = { zoom: 1, x: 0, y: 0 };

const ansichtStil: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 45,
  overflow: 'hidden',
  backgroundColor: grossansichtFarben.grund,
  color: grossansichtFarben.schrift,
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
};
const kopfStil: CSSProperties = {
  position: 'absolute',
  zIndex: 1,
  top: `calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + ${abstand('m')})`,
  left: bildschirmrand,
  right: bildschirmrand,
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  minHeight: '44px',
};
const fussStil: CSSProperties = {
  position: 'absolute',
  zIndex: 1,
  left: bildschirmrand,
  right: bildschirmrand,
  bottom: `calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + ${abstand('xl')})`,
  pointerEvents: 'none',
};

/** Großansicht der ganzen Bilder (REQ-192): wischen, mit zwei Fingern oder Doppeltipp vergrößern, vergrößert verschieben. */
export default function Grossansicht({ bilder, aktiv, onAktiv, name, laden, onSchliessen }: {
  bilder: readonly KartenBild[];
  aktiv: number;
  onAktiv: (stelle: number) => void;
  name: string;
  laden: (id: string) => Promise<string | undefined>;
  onSchliessen: () => void;
}) {
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const [lage, setLage] = useState<Lage>(GANZ);
  const [zug, setZug] = useState(0);
  const [greift, setGreift] = useState(false);
  const wurzel = useRef<HTMLDivElement>(null);
  const zeiger = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ x: 0, y: 0, mehrere: false, bewegt: false });
  const letzterTipp = useRef(0);
  const umgeschaltet = useRef(0);
  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });

  // Das sichtbare Bild zuerst, dann seine Nachbarn; weiter entfernte werden wieder freigegeben.
  useEffect(() => {
    let laeuft = true;
    void (async () => {
      for (const i of [aktiv, aktiv + 1, aktiv - 1]) {
        const b = bilder[i];
        if (!b || !laeuft) continue;
        const url = await laden(b.id).catch(() => undefined);
        if (laeuft) setUrls((alt) => (alt[b.id] ? alt : { ...alt, [b.id]: url ?? null }));
      }
      const nah = new Set(bilder.filter((_, i) => Math.abs(i - aktiv) <= 1).map((b) => b.id));
      if (laeuft) setUrls((alt) => Object.fromEntries(Object.entries(alt).filter(([id]) => nah.has(id))));
    })();
    return () => {
      laeuft = false;
    };
  }, [aktiv, bilder, laden]);

  /** Vergrößert höchstens so weit verschoben, dass das Bild den Bildschirm nicht verlässt. */
  const begrenzt = (l: Lage): Lage => {
    const zoom = Math.min(ZOOM_MAX, Math.max(1, l.zoom));
    const r = wurzel.current?.getBoundingClientRect();
    const [mx, my] = [((zoom - 1) * (r?.width ?? 0)) / 2, ((zoom - 1) * (r?.height ?? 0)) / 2];
    return { zoom, x: Math.min(mx, Math.max(-mx, l.x)), y: Math.min(my, Math.max(-my, l.y)) };
  };
  /** Zoomt um einen Punkt des Bildschirms, der dabei stehen bleibt. */
  const zoomenUm = (l: Lage, faktor: number, px: number, py: number): Lage => {
    const zoom = Math.min(ZOOM_MAX, Math.max(1, l.zoom * faktor));
    const r = wurzel.current?.getBoundingClientRect();
    const [dx, dy] = [px - (r ? r.left + r.width / 2 : 0), py - (r ? r.top + r.height / 2 : 0)];
    return begrenzt({ zoom, x: dx - ((dx - l.x) * zoom) / l.zoom, y: dy - ((dy - l.y) * zoom) / l.zoom });
  };

  const druecken = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('button')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.current.size === 1) start.current = { x: e.clientX, y: e.clientY, mehrere: false, bewegt: false };
    else {
      start.current.mehrere = true;
      setZug(0);
    }
    setGreift(true);
  };
  const bewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    const alt = zeiger.current.get(e.pointerId);
    if (!alt) return;
    const neu = { x: e.clientX, y: e.clientY };
    const s = start.current;
    if (Math.hypot(neu.x - s.x, neu.y - s.y) >= GESTE_BEWEGT_PX) s.bewegt = true;
    const andere = [...zeiger.current].find(([id]) => id !== e.pointerId)?.[1];
    zeiger.current.set(e.pointerId, neu);
    if (andere) {
      const [vorher, nachher] = [Math.hypot(alt.x - andere.x, alt.y - andere.y), Math.hypot(neu.x - andere.x, neu.y - andere.y)];
      if (vorher > 0) setLage((l) => zoomenUm(l, nachher / vorher, (neu.x + andere.x) / 2, (neu.y + andere.y) / 2));
    } else if (lage.zoom > 1) setLage((l) => begrenzt({ ...l, x: l.x + neu.x - alt.x, y: l.y + neu.y - alt.y }));
    else if (!s.mehrere) {
      const dx = neu.x - s.x;
      setZug((dx > 0 && aktiv === 0) || (dx < 0 && aktiv === bilder.length - 1) ? dx / 4 : dx);
    }
  };
  const loslassen = (e: ReactPointerEvent<HTMLDivElement>, abgebrochen = false) => {
    if (!zeiger.current.delete(e.pointerId) || zeiger.current.size > 0) return;
    setGreift(false);
    setZug(0);
    const s = start.current;
    if (abgebrochen || s.mehrere || lage.zoom > 1) return;
    const richtung = wischrichtung(e.clientX - s.x, e.clientY - s.y);
    if (richtung) onAktiv(Math.min(bilder.length - 1, Math.max(0, aktiv + (richtung === 'links' ? 1 : -1))));
  };

  const umschalten = (e: ReactMouseEvent) => {
    umgeschaltet.current = Date.now();
    letzterTipp.current = 0;
    setLage((l) => (l.zoom > 1 ? GANZ : zoomenUm(l, ZOOM_DOPPELTIPP, e.clientX, e.clientY)));
  };
  const tippen = (e: ReactMouseEvent) => {
    if ((e.target as Element).closest('button') || start.current.bewegt || start.current.mehrere) return;
    if (Date.now() - letzterTipp.current <= DOPPELTIPP_MS) umschalten(e);
    else letzterTipp.current = Date.now();
  };

  const uebergang = greift || bewegungReduziert() ? 'none' : BLAETTERN;
  return (
    <div
      ref={wurzel}
      role="dialog"
      aria-modal="true"
      aria-label={`Bilder: ${name}`}
      data-bild-gross=""
      onPointerDown={druecken}
      onPointerMove={bewegen}
      onPointerUp={loslassen}
      onPointerCancel={(e) => loslassen(e, true)}
      onClick={tippen}
      // Manche Browser melden den zweiten Tipp nur als Doppelklick.
      onDoubleClick={(e) => {
        if (Date.now() - umgeschaltet.current > 500 && !(e.target as Element).closest('button')) umschalten(e);
      }}
      style={ansichtStil}
    >
      <div style={{ position: 'absolute', inset: 0, display: 'flex', transform: `translateX(calc(${-100 * aktiv}% + ${zug}px))`, transition: uebergang }}>
        {bilder.map((b, i) => {
          const da = i === aktiv;
          const url = urls[b.id];
          return (
            <div
              key={b.id}
              {...(da ? { 'data-zoom': String(lage.zoom) } : { 'aria-hidden': true })}
              style={{ flex: '0 0 100%', display: 'flex', alignItems: 'center', justifyContent: 'center', ...(da ? { transform: `translate(${lage.x}px, ${lage.y}px) scale(${lage.zoom})`, transition: uebergang } : {}) }}
            >
              {url && Math.abs(i - aktiv) <= 1 ? <img src={url} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} /> : null}
              {da && url === null ? <span style={textstufe('text')}>Das Bild lässt sich gerade nicht laden.</span> : null}
            </div>
          );
        })}
      </div>
      <div style={kopfStil}>
        <span style={{ flex: '1 1 auto', minWidth: 0, paddingLeft: `calc(${pillenhoehe} + ${abstand('m')})`, ...textstufe('text'), fontWeight: 600, textAlign: 'center', overflowWrap: 'break-word' }}>{name}</span>
        <button
          type="button"
          aria-label="Schließen"
          onClick={() => {
            verlassen();
            onSchliessen();
          }}
          style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', width: pillenhoehe, height: pillenhoehe, margin: 0, padding: 0, border: 'none', background: 'none', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
        >
          <Ceo name="x" farbe={grossansichtFarben.schrift} groesse={20} />
        </button>
      </div>
      <div style={fussStil}>
        {bilder.length > 1 ? <Bildstellen anzahl={bilder.length} aktiv={aktiv} /> : null}
        <p data-bild-gross-zaehler="" style={{ margin: `${abstand('l')} 0 0`, ...textstufe('text'), textAlign: 'center', color: grossansichtFarben.zaehler }}>
          {aktiv + 1} von {bilder.length}
        </p>
      </div>
    </div>
  );
}
