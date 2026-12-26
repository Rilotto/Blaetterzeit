import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Bildquelle } from '@/bild/bildquelle';
import { standardBildquelle } from '@/bild/bildquelle';
import { ausschneiden, bildVerkleinern } from '@/bild/bildverarbeitung';
import Auswahlmenue, { eintragStil, hintergrundStil, menueFlaecheStil } from '@/buchdetails/Auswahlmenue';
import { blattHinweisStil } from '@/buchdetails/BlattUnten';
import KameraAnsicht from '@/buchdetails/KameraAnsicht';
import type { KartenBild } from '@/domain/figuren';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import HintergrundZuschnitt from '@/profil/HintergrundZuschnitt';
import { abstand, figurenFarbe, stilRolle, textstufe } from '@/theme';
import { Ausschnitt, kachelStil } from './bausteine';

/** Längste Seite gespeicherter Bilder in px (REQ-191). */
export const BILD_MAX = 1600;
export const AUSSCHNITT_MAX = 800;
const BILD_FEHLER = 'Das Bild lässt sich nicht verwenden. Probier ein anderes.';

/** Bild im Entwurf: gespeichert (`bild`), neu (`ganz` und `ausschnitt`) oder gespeichert mit neuem Ausschnitt. */
export interface BildEntwurf {
  bild?: KartenBild;
  ganz?: string;
  ausschnitt?: string;
}
export interface BilderEntwurf {
  liste: BildEntwurf[];
  /** Stelle des Hauptfotos in `liste`. */
  haupt: number;
}
export const bilderEntwurf = (bilder: readonly KartenBild[] = []): BilderEntwurf => ({ liste: bilder.map((bild) => ({ bild })), haupt: 0 });

/** Reihenfolge in der Karte: das Hauptfoto zuerst. */
const kartenReihenfolge = ({ liste, haupt }: BilderEntwurf): BildEntwurf[] => [...liste.slice(haupt, haupt + 1), ...liste.filter((_, i) => i !== haupt)];

/** `aktuell` nach dem Sichern von `gesichert` als `bilder`; was währenddessen geändert wurde, bleibt Entwurf. */
export function bilderNachSichern(aktuell: BilderEntwurf, gesichert: BilderEntwurf, bilder: readonly KartenBild[]): BilderEntwurf {
  if (aktuell === gesichert) return bilderEntwurf(bilder);
  const reihenfolge = kartenReihenfolge(gesichert);
  return {
    ...aktuell,
    liste: aktuell.liste.map((b) => {
      const i = reihenfolge.indexOf(b);
      return i < 0 ? b : { bild: bilder[i] };
    }),
  };
}

/** Legt neue Bilder und Ausschnitte ab und liefert die Bilder der Karte, das Hauptfoto zuerst. */
export async function bilderAblegen(entwurf: BilderEntwurf, ablegen: (bild: string) => Promise<string>): Promise<KartenBild[]> {
  const bilder: KartenBild[] = [];
  for (const b of kartenReihenfolge(entwurf)) {
    const id = b.bild?.id ?? (await ablegen(b.ganz!));
    bilder.push({ id, ausschnittId: b.ausschnitt === undefined ? b.bild!.ausschnittId : await ablegen(b.ausschnitt) });
  }
  return bilder;
}

/** Kameraansicht der App über dem Blatt, das offen bleibt. */
function KameraFenster({ onEnde }: { onEnde: (bild: string | null) => void }) {
  const verlassen = useZurueckTaste(() => {
    onEnde(null);
    return false;
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-kamera-fenster', '');
    return () => document.documentElement.removeAttribute('data-kamera-fenster');
  }, []);
  const ende = (bild: string | null) => {
    verlassen();
    onEnde(bild);
  };
  return (
    <div data-kamera-ueberlagerung="" style={{ position: 'fixed', inset: 0, zIndex: 45 }}>
      <KameraAnsicht onFoto={ende} onZurueck={() => ende(null)} />
    </div>
  );
}

const AKTIONEN = [
  { id: 'haupt', text: 'Als Hauptfoto' },
  { id: 'ausschnitt', text: 'Ausschnitt ändern' },
  { id: 'loeschen', text: 'Bild löschen' },
] as const;

const neuStil: CSSProperties = {
  ...kachelStil,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '12px',
  border: `1.5px dashed ${figurenFarbe('neuRahmen')}`,
  backgroundColor: figurenFarbe('neuFlaeche'),
  color: figurenFarbe('neuSchrift'),
  ...textstufe('text'),
  fontStyle: 'italic',
};

/**
 * Bilder in einem Blatt (REQ-191): Hauptfoto umrandet, Antippen bietet Hauptfoto, Ausschnitt und Löschen, „+ Bild“ das
 * vorhandene Auswahlmenü. Alles bleibt Entwurf, bis der Aufrufer sichert. Liefert das Feld und die Fenster (Kamera,
 * Zuschnitt), die der Aufrufer neben das Blatt stellt: Im Blatt würde dessen auslaufender Rand sie abschneiden.
 */
export function useBilderFeld({ wert, onWert, verhaeltnis, name, laden, ganzLaden, bildquelle }: {
  wert: BilderEntwurf;
  onWert: (aendern: (alt: BilderEntwurf) => BilderEntwurf) => void;
  verhaeltnis: number;
  name: string;
  laden: (id: string) => Promise<string | undefined>;
  ganzLaden: (id: string) => Promise<string | undefined>;
  bildquelle?: Bildquelle;
}): { feld: ReactNode; fenster: ReactNode } {
  const [menue, setMenue] = useState<'neu' | number | null>(null);
  const [kamera, setKamera] = useState(false);
  const [zuschnitt, setZuschnitt] = useState<{ ganz: string; stelle?: number } | null>(null);
  const [fehler, setFehler] = useState(false);
  const [holt, setHolt] = useState(false);
  const kameraErgebnis = useRef<((bild: string | null) => void) | null>(null);
  const aktiv = useRef(true);
  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
      kameraErgebnis.current?.(null);
    };
  }, []);
  const quelle = useMemo(
    () =>
      bildquelle ??
      standardBildquelle(
        () =>
          new Promise((fertig) => {
            kameraErgebnis.current = fertig;
            setKamera(true);
          }),
      ),
    [bildquelle],
  );

  const holen = async (laedt: () => Promise<string | null | undefined>, stelle?: number) => {
    if (holt) return;
    setHolt(true);
    setMenue(null);
    setFehler(false);
    try {
      const bild = await laedt();
      if (aktiv.current && bild) setZuschnitt({ ganz: bild, stelle });
      else if (bild === undefined) setFehler(true);
    } catch {
      setFehler(true);
    } finally {
      setHolt(false);
    }
  };
  const neu = async (art: 'scannen' | 'galerie') => {
    const bild = await (art === 'scannen' ? quelle.scannen() : (quelle.galerieOriginal ?? quelle.galerie).call(quelle));
    return bild === null ? null : bildVerkleinern(bild, BILD_MAX);
  };

  const aktion = (stelle: number, id: (typeof AKTIONEN)[number]['id']) => {
    if (id === 'ausschnitt') {
      const b = wert.liste[stelle];
      void holen(async () => b.ganz ?? ganzLaden(b.bild!.id), stelle);
      return;
    }
    setMenue(null);
    if (id === 'haupt') onWert((w) => ({ ...w, haupt: stelle }));
    else
      onWert(({ liste, haupt }) => {
        const rest = liste.filter((_, i) => i !== stelle);
        // Nach dem Löschen des Hauptfotos rückt das nächste nach, am Ende das erste.
        return { liste: rest, haupt: stelle < haupt ? haupt - 1 : haupt < rest.length ? haupt : 0 };
      });
  };

  const breite = verhaeltnis < 1 ? 78 : 128;
  const feld = (
    <div style={{ position: 'relative', padding: '5px 5px 0' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: abstand('m') }}>
        {wert.liste.map((b, i) => {
          const haupt = i === wert.haupt;
          return (
            <button
              key={i}
              type="button"
              data-bild={i}
              data-haupt={haupt ? 'true' : undefined}
              aria-label={haupt ? `Bild ${i + 1}, Hauptfoto` : `Bild ${i + 1}`}
              onClick={() => setMenue(i)}
              style={{ ...kachelStil, width: `${breite}px`, borderRadius: '12px', ...(haupt ? { outline: `2.5px solid ${figurenFarbe('gewaehlt')}`, outlineOffset: '2px' } : {}) }}
            >
              <Ausschnitt bild={b.bild} url={b.ausschnitt} name={name} laden={laden} verhaeltnis={verhaeltnis} radius={12} />
            </button>
          );
        })}
        <button type="button" data-bild-neu="" disabled={holt} onClick={() => setMenue('neu')} style={{ ...neuStil, width: `${breite}px`, aspectRatio: String(verhaeltnis) }}>
          + Bild
        </button>
      </div>
      {wert.liste.length > 1 ? <p style={{ margin: `${abstand('s')} 0 0`, ...textstufe('meta'), color: figurenFarbe('nebentext') }}>Umrandet ist das Hauptfoto.</p> : null}
      {fehler ? (
        <p role="alert" data-bild-fehler="" style={blattHinweisStil}>
          {BILD_FEHLER}
        </p>
      ) : null}
      {menue === 'neu' ? (
        <Auswahlmenue
          oben={24}
          mitEntfernen={false}
          mitOnline={false}
          onAktion={(a) => {
            if (a === 'scannen' || a === 'galerie') void holen(() => neu(a));
          }}
          onSchliessen={() => setMenue(null)}
        />
      ) : null}
      {typeof menue === 'number' ? (
        <>
          <div data-menue-hintergrund="" onClick={() => setMenue(null)} style={hintergrundStil} />
          <div role="menu" aria-label="Bild" {...stilRolle('blatt')} style={{ ...menueFlaecheStil, position: 'absolute', zIndex: 11, top: '24px', left: '50%', transform: 'translateX(-50%)' }}>
            {AKTIONEN.filter((a) => a.id !== 'haupt' || menue !== wert.haupt).map((a) => (
              <button key={a.id} type="button" role="menuitem" data-bild-aktion={a.id} onClick={() => aktion(menue, a.id)} style={eintragStil}>
                {a.text}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
  const fenster = (
    <>
      {kamera ? (
        <KameraFenster
          onEnde={(bild) => {
            setKamera(false);
            kameraErgebnis.current?.(bild);
            kameraErgebnis.current = null;
          }}
        />
      ) : null}
      {zuschnitt ? (
        <HintergrundZuschnitt
          bild={zuschnitt.ganz}
          verhaeltnis={verhaeltnis}
          ausschneiden={(bild, ecken, v) => ausschneiden(bild, ecken, v, AUSSCHNITT_MAX)}
          onAbbrechen={() => setZuschnitt(null)}
          onUebernehmen={(ausschnitt) => {
            const { ganz, stelle } = zuschnitt;
            setZuschnitt(null);
            onWert((w) => ({
              ...w,
              liste: stelle === undefined ? [...w.liste, { ganz, ausschnitt }] : w.liste.map((b, i) => (i === stelle ? { ...b, ausschnitt } : b)),
            }));
          }}
        />
      ) : null}
    </>
  );
  return { feld, fenster };
}
