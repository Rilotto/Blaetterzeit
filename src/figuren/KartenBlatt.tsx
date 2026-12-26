import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Ceo, Linie } from '@/bibliothek/Symbole';
import BlattUnten from '@/buchdetails/BlattUnten';
import { MATERIAL_PFADE } from '@/assets/material-symbols/pfade';
import { abstand, figurenFarbe, tippflaeche } from '@/theme';
import { Bilderleiste, Bildstellen } from './Bilderleiste';
import Grossansicht from './Grossansicht';
import { kartenInhalt, type KartenInhalt } from './karteninhalt';
import { KARTENSTIL_BAUSTEINE } from './kartenstile';
import type { FigurenBereit, KartenZiel } from './useFiguren';

const symbolStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: tippflaeche,
  height: tippflaeche,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Herz im Umriss bzw. gefüllt. */
function Herz({ an }: { an: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 -960 960 960" width={24} height={24} style={{ display: 'block', overflow: 'visible' }}>
      <path d={MATERIAL_PFADE.herz} fill={an ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={60} strokeLinejoin="round" />
    </svg>
  );
}

/** Inhalt einer Karte im gewählten Stil, mit Bildern und Großansicht. */
function KartenAnsicht({ f, inhalt, scroll, merken }: { f: FigurenBereit; inhalt: KartenInhalt; scroll: number; merken: (scroll: () => number) => void }) {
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
  return (
    <div ref={wurzel} style={{ paddingBottom: `calc(${abstand('xl')} + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))` }}>
      <Inhalt
        inhalt={inhalt}
        bild={mitBild ? <Bilderleiste bilder={inhalt.bilder} aktiv={aktiv} onAktiv={setStelle} onAntippen={() => setGross(true)} verhaeltnis={inhalt.verhaeltnis} name={inhalt.name} laden={f.ausschnitt} /> : null}
        seitenanzeige={inhalt.bilder.length > 1 ? <Bildstellen anzahl={inhalt.bilder.length} aktiv={aktiv} /> : null}
      />
      {gross && mitBild ? <Grossansicht bilder={inhalt.bilder} aktiv={aktiv} onAktiv={setStelle} name={inhalt.name} laden={f.ganzesBild} onSchliessen={() => setGross(false)} /> : null}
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
  return (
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
      attribute={{ 'data-kartenansicht': inhalt.art, 'data-stil': f.stand.stil }}
      stil={{ paddingBottom: 0, ...stil.flaeche }}
      kopf={(schliessen) => (
        <div style={{ display: 'flex', flexShrink: 0, justifyContent: 'flex-end', margin: `calc(-1 * ${abstand('s')}) calc(-1 * ${abstand('m')}) 0 0`, color: stil.symbolfarbe ?? figurenFarbe('kopfSymbol') }}>
          {inhalt.art === 'figur' ? (
            <button type="button" data-karte-herz="" aria-label="Lieblingsfigur" aria-pressed={inhalt.liebling} onClick={() => void umschalten()} style={{ ...symbolStil, ...(inhalt.liebling ? { color: stil.herzfarbe ?? figurenFarbe('herz') } : {}) }}>
              <Herz an={inhalt.liebling} />
            </button>
          ) : null}
          <button type="button" data-karte-stift="" aria-label="Ändern" onClick={() => f.setBlatt(ziel)} style={symbolStil}>
            <Linie name="stift" groesse={24} />
          </button>
          <button type="button" data-karte-schliessen="" aria-label="Schließen" onClick={schliessen} style={symbolStil}>
            <Ceo name="x" farbe="currentColor" groesse={20} />
          </button>
        </div>
      )}
    >
      {herzFehler ? (
        <p role="alert" data-figuren-fehler="" style={{ margin: 0, textAlign: 'center' }}>
          Das ließ sich nicht speichern. Versuch es bitte noch einmal.
        </p>
      ) : null}
      <KartenAnsicht
        key={`${tiefe}:${ziel.id}`}
        f={mitStapel}
        inhalt={kartenInhalt(mitStapel, ziel) ?? inhalt}
        scroll={positionen.current[tiefe] ?? 0}
        merken={(scroll) => {
          lesen.current = scroll;
        }}
      />
    </BlattUnten>
  );
}
