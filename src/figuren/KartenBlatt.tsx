import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ceo, Linie } from '@/bibliothek/Symbole';
import BlattUnten from '@/buchdetails/BlattUnten';
import { useDesign } from '@/design/designwahl';
import { abstand } from '@/theme';
import { Ausschnitt } from './bausteine';
import { Bilderleiste, Bildstellen } from './Bilderleiste';
import Grossansicht from './Grossansicht';
import { kartenInhalt, type KartenInhalt } from './karteninhalt';
import { inhaltStil, KARTENSTIL_BAUSTEINE } from './kartenstile';
import { Goldrand } from './Schimmer';
import { HerzKnopf, kartenAkzent, symbolStil } from './stile/gemeinsam';
import type { FigurenBereit, KartenZiel } from './useFiguren';

/** Breite des Goldrands um das Blatt einer Lieblingsfigur (REQ-196). */
const GOLDRAND = 3;

/** Inhalt einer Karte im gewählten Stil, mit Bildern und Großansicht. */
function KartenAnsicht({ f, inhalt, scroll, merken, umschalten, ueberlagerung }: {
  f: FigurenBereit;
  inhalt: KartenInhalt;
  scroll: number;
  merken: (scroll: () => number) => void;
  umschalten: () => void;
  /** Hier entsteht die Großansicht, damit sie über dem ganzen Blatt liegt. */
  ueberlagerung: Element | null;
}) {
  const { farbdesign } = useDesign();
  const [stelle, setStelle] = useState(0);
  const [gross, setGross] = useState(false);
  const wurzel = useRef<HTMLDivElement>(null);
  const aktiv = Math.min(stelle, Math.max(0, inhalt.bilder.length - 1));
  const { Inhalt } = KARTENSTIL_BAUSTEINE[f.stand.stil];

  // Zurück zur vorigen Karte zeigt sie dort, wo sie verlassen wurde; neue Karten beginnen oben.
  useLayoutEffect(() => {
    const bereich = wurzel.current?.closest<HTMLElement>('[data-blatt-inhalt]');
    if (!bereich) return;
    bereich.scrollTop = scroll;
    merken(() => bereich.scrollTop);
    // Nur beim Öffnen der Karte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mitBild = inhalt.bilder.length > 0;
  const weiteres = inhalt.bilder.length > 1 ? inhalt.bilder[(aktiv + 1) % inhalt.bilder.length] : undefined;
  return (
    <div ref={wurzel} style={{ paddingBottom: `calc(${abstand('xl')} + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))` }}>
      <Inhalt
        inhalt={inhalt}
        bild={mitBild ? <Bilderleiste bilder={inhalt.bilder} aktiv={aktiv} onAktiv={setStelle} onAntippen={() => setGross(true)} verhaeltnis={inhalt.verhaeltnis} name={inhalt.name} laden={f.ausschnitt} /> : null}
        seitenanzeige={inhalt.bilder.length > 1 ? <Bildstellen anzahl={inhalt.bilder.length} aktiv={aktiv} /> : null}
        weiteresBild={weiteres ? <Ausschnitt bild={weiteres} name={inhalt.name} laden={f.ausschnitt} verhaeltnis={inhalt.verhaeltnis} radius={0} schatten={false} /> : undefined}
        akzent={kartenAkzent(f.stand.stil, farbdesign)}
        farbdesign={farbdesign}
        herz={inhalt.art === 'figur' ? { an: inhalt.liebling, umschalten } : undefined}
      />
      {gross && mitBild && ueberlagerung
        ? createPortal(<Grossansicht bilder={inhalt.bilder} aktiv={aktiv} onAktiv={setStelle} name={inhalt.name} laden={f.ganzesBild} onSchliessen={() => setGross(false)} />, ueberlagerung)
        : null}
    </div>
  );
}

/**
 * Geöffnete Karte als Blatt von unten (REQ-192, REQ-194). Verweise legen weitere Karten auf den Stapel, Android-Zurück
 * führt zur vorigen, „✕“ schließt alle.
 */
export default function KartenBlatt({ f }: { f: FigurenBereit }) {
  const tiefe = f.stapel.length;
  const ziel: KartenZiel = f.stapel[tiefe - 1];
  const inhalt = kartenInhalt(f, ziel);
  const positionen = useRef<number[]>([]);
  const lesen = useRef<() => number>(() => 0);
  const schaltet = useRef(false);
  const [herzFehler, setHerzFehler] = useState(false);
  const [ueberlagerung, setUeberlagerung] = useState<Element | null>(null);
  const { farbdesign } = useDesign();
  if (!inhalt) return null;

  const oeffnen = (z: KartenZiel) => {
    positionen.current[tiefe] = lesen.current();
    positionen.current[tiefe + 1] = 0;
    f.oeffnen(z);
  };
  const mitStapel: FigurenBereit = { ...f, oeffnen };
  const umschalten = async () => {
    if (schaltet.current) return;
    schaltet.current = true;
    setHerzFehler(false);
    try {
      await f.lieblingUmschalten(inhalt.id);
    } catch (fehler) {
      console.warn('Lieblingsfigur konnte nicht gespeichert werden:', fehler);
      setHerzFehler(true);
    } finally {
      schaltet.current = false;
    }
  };

  const stil = KARTENSTIL_BAUSTEINE[f.stand.stil];
  // Ohne Polaroid liegt der Goldschimmer auch im Reisetagebuch um das Blatt.
  const goldrand = inhalt.liebling && (f.stand.stil === 'filmplakat' || (f.stand.stil === 'reisetagebuch' && inhalt.bilder.length === 0)) ? GOLDRAND : 0;
  return (
    <>
      <BlattUnten
        titel={inhalt.name}
        onSchliessen={f.schliessen}
        vorSchliessen={(weg) => {
          if (weg === 'schliessen' || tiefe <= 1) return true;
          f.zurueck();
          return false;
        }}
        ziehbar
        nurInhaltScrollt
        hoch
        attribute={{ 'data-kartenansicht': inhalt.art, 'data-stil': f.stand.stil, ...(stil.aufFlaeche ? { 'data-karte-grund': '' } : {}) }}
        stil={{ paddingBottom: 0, ...stil.flaeche, ...(goldrand ? { overflowY: 'visible' } : {}) }}
        griffFarbe={stil.symbolfarbe}
        inhaltStil={inhaltStil(stil.randlos, goldrand)}
        hintergrund={
          goldrand ? <Goldrand schimmer="blatt" lang radius={28} breite={goldrand} fuellend stil={{ position: 'absolute', inset: 0, zIndex: -1, borderRadius: '28px 28px 0 0' }} innenStil={{ ...stil.flaeche, borderRadius: '25px 25px 0 0' }} /> : null
        }
        kopf={(schliessen) => (
          <div style={{ position: 'relative', zIndex: 1, flexShrink: 0, color: stil.symbolfarbe }}>
            <div style={{ display: 'flex', margin: `calc(-1 * ${abstand('s')}) calc(-1 * ${abstand('m')}) 0` }}>
              {inhalt.art === 'figur' && stil.herzfarbe !== null ? (
                <HerzKnopf an={inhalt.liebling} umschalten={() => void umschalten()} stil={inhalt.liebling ? { color: stil.herzfarbe ?? kartenAkzent(f.stand.stil, farbdesign) } : undefined} />
              ) : null}
              <span style={{ flex: '1 1 auto' }} />
              <button type="button" data-karte-stift="" aria-label="Ändern" onClick={() => f.setBlatt(ziel)} style={symbolStil}>
                <Linie name="stift" groesse={24} />
              </button>
              <button type="button" data-karte-schliessen="" aria-label="Schließen" onClick={schliessen} style={symbolStil}>
                <Ceo name="x" farbe="currentColor" groesse={20} />
              </button>
            </div>
            {herzFehler ? (
              <p role="alert" data-figuren-fehler="" style={{ margin: 0, textAlign: 'center' }}>
                Das ließ sich nicht speichern. Versuch es bitte noch einmal.
              </p>
            ) : null}
          </div>
        )}
      >
        <KartenAnsicht
          key={`${tiefe}:${ziel.id}`}
          f={mitStapel}
          inhalt={kartenInhalt(mitStapel, ziel) ?? inhalt}
          scroll={positionen.current[tiefe] ?? 0}
          merken={(scroll) => {
            lesen.current = scroll;
          }}
          umschalten={() => void umschalten()}
          ueberlagerung={ueberlagerung}
        />
      </BlattUnten>
      <div ref={setUeberlagerung} />
    </>
  );
}
