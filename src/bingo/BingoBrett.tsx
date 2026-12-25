import { useEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { HALTEDAUER_MS, TIPP_TOLERANZ_PX } from '@/bibliothek/konstanten';
import { useDesign } from '@/design/designwahl';
import { dekoBildId, reihen, type BingoKarte } from '@/domain/bingo';
import { bingoFarbe, bingoZiehSchatten } from '@/theme';
import BingoFeld from './BingoFeld';
import { spiel, WEICH } from './bewegung';
import { useEinpassen } from './einpassen';

interface Props {
  karte: BingoKarte;
  /** Bilder der Karte je Bildkennung (useBingo). */
  bilder: Readonly<Record<string, string>>;
  /** Kurzes Antippen eines Feldes; ohne Angabe sind die Felder keine Schaltflächen. */
  onAntippen?: (index: number, feld: HTMLElement) => void;
  /** Tauschen durch langes Drücken und Ziehen bzw. Umschalt + Pfeiltasten; ohne Angabe sind die Plätze fest. */
  onTauschen?: (a: number, b: number) => void;
  /** Mini-Karte ohne Texte (REQ-185, REQ-186). */
  mini?: boolean;
  /** Gitter mit den Feldern als direkten Kindern, für Bewegungen. */
  gitterRef?: RefObject<HTMLDivElement | null>;
  /** Liegt über dem Gitter, z. B. der Stempel „BINGO!“ (REQ-184). */
  children?: ReactNode;
}

interface Ziehen {
  von: number;
  el: HTMLElement;
  x: number;
  y: number;
  /** Lage aller Felder beim Greifen; während des Ziehens bewegt sich nichts anderes. */
  lagen: DOMRect[];
  ziel: HTMLElement | null;
}

const SCHRITTE: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const FELD = '[data-bingo-feld]';
const nummer = (el: Element | null | undefined): number => Number(el?.getAttribute('data-bingo-feld') ?? NaN);

/** Karte mit allen Feldern (REQ-181 ff.); Fachlogik und Speichern liegen beim Aufrufer. */
export default function BingoBrett({ karte, bilder, onAntippen, onTauschen, mini = false, gitterRef, children }: Props) {
  const eigenesGitter = useRef<HTMLDivElement>(null);
  const gitter = gitterRef ?? eigenesGitter;
  const { schriftText } = useDesign();
  // Neu einpassen, sobald sich Felder oder Schrift ändern.
  const stand = useMemo(() => ({ felder: karte.felder, schriftText }), [karte.felder, schriftText]);
  useEinpassen(gitter, stand);
  const inReihe = useMemo(() => new Set(reihen(karte).flatMap((r) => r.felder)), [karte]);

  // Ziehen ohne React-Zustand: Das Element folgt dem Finger nur über `transform`, die Karte zeichnet nicht neu.
  const tauschen = useRef(onTauschen);
  useEffect(() => {
    tauschen.current = onTauschen;
  });
  const druck = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const zug = useRef<Ziehen | null>(null);
  const klickSperren = useRef(false);

  const druckEnde = () => {
    if (druck.current) clearTimeout(druck.current.timer);
    druck.current = null;
  };

  const druckStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    klickSperren.current = false;
    if (!onTauschen || zug.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const el = (e.target as Element).closest<HTMLElement>(FELD);
    if (!el || !gitter.current) return;
    druckEnde();
    const { clientX: x, clientY: y } = e;
    const timer = setTimeout(() => {
      druck.current = null;
      klickSperren.current = true;
      zug.current = { von: nummer(el), el, x, y, lagen: Array.from(gitter.current?.children ?? []).map((k) => k.getBoundingClientRect()), ziel: null };
      navigator.vibrate?.(15);
      Object.assign(el.style, { zIndex: '2', boxShadow: bingoZiehSchatten, transform: 'scale(1.08)' });
      el.dataset.gezogen = 'true';
    }, HALTEDAUER_MS);
    druck.current = { x, y, timer };
  };

  useEffect(() => {
    const feldBei = (z: Ziehen, e: PointerEvent): HTMLElement | null => {
      const kinder = Array.from(gitter.current?.children ?? []) as HTMLElement[];
      if (z.lagen.some((l) => l.width > 0)) {
        return kinder[z.lagen.findIndex((l) => e.clientX >= l.left && e.clientX <= l.right && e.clientY >= l.top && e.clientY <= l.bottom)] ?? null;
      }
      // Ohne messbares Layout: Element unter dem Zeiger bzw. Ziel des Ereignisses.
      const unter = (document.elementFromPoint?.(e.clientX, e.clientY) ?? (e.target instanceof Element ? e.target : null))?.closest<HTMLElement>(FELD) ?? null;
      return unter && kinder.includes(unter) ? unter : null;
    };
    const markieren = (z: Ziehen, ziel: HTMLElement | null) => {
      if (z.ziel === ziel) return;
      if (z.ziel) z.ziel.style.outline = '';
      z.ziel = ziel;
      if (ziel) ziel.style.outline = `2.5px solid ${bingoFarbe('reihenRahmen')}`;
    };
    const loslassen = (z: Ziehen) => {
      zug.current = null;
      markieren(z, null);
      Object.assign(z.el.style, { zIndex: '', boxShadow: '', transform: '' });
      delete z.el.dataset.gezogen;
      // Der Klick nach dem Loslassen öffnet kein Blatt; bleibt er aus, gilt die Sperre nicht für den nächsten.
      setTimeout(() => {
        klickSperren.current = false;
      }, 50);
    };
    const bewegt = (e: PointerEvent) => {
      const d = druck.current;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > TIPP_TOLERANZ_PX) druckEnde();
      const z = zug.current;
      if (!z) return;
      z.el.style.transform = `translate(${e.clientX - z.x}px, ${e.clientY - z.y}px) scale(1.08)`;
      const ziel = feldBei(z, e);
      markieren(z, ziel === z.el ? null : ziel);
    };
    const los = (e: PointerEvent) => {
      druckEnde();
      const z = zug.current;
      if (!z) return;
      const ziel = feldBei(z, e);
      loslassen(z);
      const nach = nummer(ziel);
      if (!ziel || ziel === z.el || !Number.isInteger(nach)) {
        spiel(z.el, [{ transform: `translate(${e.clientX - z.x}px, ${e.clientY - z.y}px) scale(1.08)` }, { transform: 'none' }], { duration: 260, easing: WEICH });
        return;
      }
      // Nach dem Tausch steht der gezogene Inhalt im Zielfeld: Es gleitet von der Zeigerposition an seinen Platz, der
      // Inhalt des Zielfelds gleitet auf den freien Platz.
      const [a, b] = [z.lagen[z.von], z.lagen[nach]];
      spiel(ziel, [{ transform: `translate(${a.left + e.clientX - z.x - b.left}px, ${a.top + e.clientY - z.y - b.top}px) scale(1.08)` }, { transform: 'none' }], { duration: 280, easing: WEICH });
      spiel(z.el, [{ transform: `translate(${b.left - a.left}px, ${b.top - a.top}px)` }, { transform: 'none' }], { duration: 320, easing: WEICH });
      tauschen.current?.(z.von, nach);
    };
    const abbruch = () => {
      druckEnde();
      if (zug.current) loslassen(zug.current);
    };
    // Während des Ziehens scrollt der Browser nicht.
    const beruehrung = (e: TouchEvent) => {
      if (zug.current) e.preventDefault();
    };
    const el = gitter.current;
    window.addEventListener('pointermove', bewegt);
    window.addEventListener('pointerup', los);
    window.addEventListener('pointercancel', abbruch);
    el?.addEventListener('touchmove', beruehrung, { passive: false });
    return () => {
      abbruch();
      window.removeEventListener('pointermove', bewegt);
      window.removeEventListener('pointerup', los);
      window.removeEventListener('pointercancel', abbruch);
      el?.removeEventListener('touchmove', beruehrung);
    };
  }, [gitter]);

  const klick = (e: MouseEvent<HTMLDivElement>) => {
    if (klickSperren.current) {
      klickSperren.current = false;
      return;
    }
    const el = (e.target as Element).closest<HTMLElement>(FELD);
    if (el) onAntippen?.(nummer(el), el);
  };

  const taste = (e: KeyboardEvent<HTMLDivElement>) => {
    const schritt = SCHRITTE[e.key];
    const von = nummer((e.target as Element).closest(FELD));
    if (!onTauschen || !e.shiftKey || !schritt || !Number.isInteger(von)) return;
    e.preventDefault();
    const spalte = (von % karte.groesse) + schritt[0];
    const zeile = Math.floor(von / karte.groesse) + schritt[1];
    if (spalte < 0 || zeile < 0 || spalte >= karte.groesse || zeile >= karte.groesse) return;
    const nach = zeile * karte.groesse + spalte;
    onTauschen(von, nach);
    (gitter.current?.children[nach] as HTMLElement | undefined)?.focus();
  };

  return (
    <div data-bingo-karte={karte.jahr} data-groesse={karte.groesse} style={brettStil}>
      <div
        ref={gitter}
        onClick={onAntippen ? klick : undefined}
        onPointerDown={onTauschen ? druckStart : undefined}
        onKeyDown={onTauschen ? taste : undefined}
        onContextMenu={onTauschen ? (e) => e.preventDefault() : undefined}
        style={gitterStil(karte.groesse, mini)}
      >
        {karte.felder.map((feld, i) => (
          // Schlüssel ist der Platz: Das Element eines Platzes bleibt bestehen, nur sein Inhalt wechselt.
          <BingoFeld key={i} index={i} feld={feld} bild={bilder[dekoBildId(feld.deko) ?? '']} inReihe={inReihe.has(i)} antippbar={onAntippen !== undefined} mini={mini} />
        ))}
      </div>
      {children}
    </div>
  );
}

const brettStil: CSSProperties = { position: 'relative', isolation: 'isolate' };
const gitterStil = (groesse: number, mini: boolean): CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${groesse}, minmax(0, 1fr))`,
  gap: mini ? '4px' : '6px',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
});
