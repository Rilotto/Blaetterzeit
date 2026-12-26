import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { neuPilleStil, Pille, pillenStil } from '@/auswahl/bausteine';
import { Linie } from '@/bibliothek/Symbole';
import { blattEingabeStil, blattHinweisStil } from '@/buchdetails/BlattUnten';
import { fehlerRahmen, feldBeschriftungStil, loeschenStil } from '@/buchdetails/blattFelder';
import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import { bandText } from '@/domain/buch';
import { refAktuell, refVon, type BuchAngabe, type BuchRef, type Figur, type KartenBild } from '@/domain/figuren';
import { abstand, figurenFarbe, kartenSchatten, textstufe, ueberschriftSchrift, zeilenabstand, type Schriftstufe } from '@/theme';
import type { FigurenStand } from './useFiguren';

// Bausteine der Blätter und Karten von „Figuren & Orte“ (REQ-190 bis REQ-197).

/** Seitenverhältnis (Breite/Höhe) der Bilder: Figuren 2:3, Orte und Szenen 3:2. */
export const HOCH = 2 / 3;
export const QUER = 3 / 2;

type LadeBild = (id: string) => Promise<string | undefined>;

/** Ausschnitt eines Bildes in voller Breite; ohne Bild der Anfangsbuchstabe auf Ghost (REQ-190). */
export function Ausschnitt({ bild, url, name, laden, verhaeltnis, radius = 14, buchstabe = 'seite', schatten = true }: {
  bild?: KartenBild;
  /** Noch nicht gespeicherter Ausschnitt; hat Vorrang vor `bild`. */
  url?: string;
  name: string;
  laden: LadeBild;
  /** Ohne Angabe füllt das Bild auch die Höhe des Elternelements. */
  verhaeltnis?: number;
  radius?: number;
  buchstabe?: Schriftstufe;
  schatten?: boolean;
}) {
  const id = url === undefined ? bild?.ausschnittId : undefined;
  const [geladen, setGeladen] = useState<{ id: string; url: string | undefined } | undefined>(undefined);
  useEffect(() => {
    if (id === undefined) return;
    let aktiv = true;
    void laden(id).then((u) => {
      if (aktiv) setGeladen({ id, url: u });
    });
    return () => {
      aktiv = false;
    };
  }, [id, laden]);
  const fertig = id !== undefined && geladen?.id === id;
  const quelle = url ?? (fertig ? geladen.url : undefined);
  return (
    <span
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        ...(verhaeltnis === undefined ? { height: '100%' } : { aspectRatio: String(verhaeltnis) }),
        borderRadius: `${radius}px`,
        overflow: 'hidden',
        backgroundColor: figurenFarbe('bildFlaeche'),
        color: figurenFarbe('bildBuchstabe'),
        boxShadow: schatten ? kartenSchatten : 'none',
        fontFamily: ueberschriftSchrift,
        ...textstufe(buchstabe),
        textTransform: 'none',
        letterSpacing: 'normal',
        fontWeight: 600,
        lineHeight: 1,
      }}
    >
      {quelle ? (
        <img src={quelle} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', userSelect: 'none' }} />
      ) : id === undefined || fertig ? (
        <span aria-hidden="true">{([...name.trim()][0] ?? '').toLocaleUpperCase('de')}</span>
      ) : null}
    </span>
  );
}

// ---------- Felder ----------

const eingabeStil: CSSProperties = { ...blattEingabeStil, marginTop: abstand('xs'), textAlign: 'left', fontWeight: 400 };
const mehrzeiligStil: CSSProperties = { ...eingabeStil, height: 'auto', minHeight: '86px', padding: `${abstand('m')} ${abstand('l')}`, lineHeight: zeilenabstand, resize: 'vertical' };

/** Beschriftetes Textfeld mit Kennung `data-feld`. */
export function Feld({ name, titel, wert, onWert, zeilen, fehler = false, zahl = false, platzhalter }: {
  name: string;
  titel: string;
  wert: string;
  onWert: (wert: string) => void;
  /** Mehrzeilig mit so vielen Zeilen. */
  zeilen?: number;
  fehler?: boolean;
  zahl?: boolean;
  platzhalter?: string;
}) {
  const basis = { 'data-feld': name, 'aria-label': titel, 'aria-invalid': fehler || undefined, 'data-fehler': fehler ? 'true' : undefined, placeholder: platzhalter, value: wert };
  return (
    <label style={feldBeschriftungStil}>
      {titel}
      {zeilen ? (
        <textarea {...basis} rows={zeilen} onChange={(e) => onWert(e.target.value)} style={{ ...mehrzeiligStil, ...fehlerRahmen(fehler) }} />
      ) : (
        <input {...basis} type="text" inputMode={zahl ? 'numeric' : undefined} autoComplete="off" onChange={(e) => onWert(e.target.value)} style={{ ...eingabeStil, ...fehlerRahmen(fehler) }} />
      )}
    </label>
  );
}

/** Beschriftete Gruppe, z. B. Pillen; mit `fehler` hervorgehoben. */
export function Gruppe({ titel, fehler = false, children }: { titel: string; fehler?: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={titel} data-fehler={fehler ? 'true' : undefined} style={fehler ? { padding: abstand('m'), outline: `2px solid ${figurenFarbe('fehler')}`, outlineOffset: '-2px', borderRadius: '18px', marginTop: abstand('m') } : undefined}>
      <span style={{ ...feldBeschriftungStil, ...(fehler ? { marginTop: 0, color: figurenFarbe('fehler') } : {}) }}>{titel}</span>
      {children}
    </div>
  );
}

/** Genau eine bzw. (mit `abwaehlbar`) höchstens eine Pille; „+ Eigene“ nimmt freien Text. Kennung `attribut`. */
export function EinfachWahl({ titel, attribut, optionen, wert, onWert, abwaehlbar = false, eigenesFeld, fehler }: {
  titel: string;
  attribut: `data-${string}`;
  optionen: readonly string[];
  wert: string;
  onWert: (wert: string) => void;
  abwaehlbar?: boolean;
  /** Kennung des Feldes für freien Text; ohne Angabe gibt es „+ Eigene“ nicht. */
  eigenesFeld?: string;
  fehler?: boolean;
}) {
  /** Offenes Feld für freien Text mit der bisherigen Wahl, die bei leerem Text wieder gilt. */
  const [offen, setOffen] = useState<{ vorher: string } | null>(null);
  // Eine einmal eingetragene eigene Angabe bleibt als Pille stehen, auch wenn eine andere gewählt wird.
  const [eigene, setEigene] = useState(optionen.includes(wert) ? '' : wert);
  const fertig = () => {
    if (!offen) return;
    setOffen(null);
    const text = wert.trim();
    if (text === '') onWert(offen.vorher);
    else if (text !== wert) onWert(text);
    if (text && !optionen.includes(text)) setEigene(text);
  };
  const waehlen = (o: string) => {
    setOffen(null);
    onWert(o === wert && abwaehlbar ? '' : o);
  };
  return (
    <Gruppe titel={titel} fehler={fehler}>
      <div style={pillenStil}>
        {[...optionen, ...(eigene && !offen ? [eigene] : [])].map((o) => (
          <Pille key={o} an={o === wert} attribute={{ [attribut]: o }} onAntippen={() => waehlen(o)}>
            {o}
          </Pille>
        ))}
        {eigenesFeld && !offen ? (
          <button
            type="button"
            {...{ [attribut]: 'eigene' }}
            onClick={() => {
              setOffen({ vorher: wert });
              onWert('');
            }}
            style={neuPilleStil}
          >
            + Eigene
          </button>
        ) : null}
      </div>
      {eigenesFeld && offen ? (
        <input
          type="text"
          data-feld={eigenesFeld}
          aria-label={`Eigene Angabe: ${titel}`}
          autoComplete="off"
          enterKeyHint="done"
          autoFocus
          value={wert}
          onChange={(e) => onWert(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') fertig();
          }}
          onBlur={fertig}
          style={{ ...eingabeStil, marginTop: abstand('s') }}
        />
      ) : null}
    </Gruppe>
  );
}

/** Bücher einer Saga nach Band, ohne Bandnummer am Schluss; ohne Saga keine. */
export function sagaBuecher(sagaId: string | undefined, stand: FigurenStand): BuchAngabe[] {
  if (sagaId === undefined) return [];
  const drin = new Set(stand.zugehoerigkeiten.filter((z) => z.listeId === sagaId).map((z) => z.buchId));
  return stand.buecher
    .filter((b) => drin.has(b.id))
    .sort((a, b) => (a.bandnummer ?? 1e9) - (b.bandnummer ?? 1e9) || a.titel.localeCompare(b.titel, 'de'));
}

const buchText = (r: BuchRef): string => (r.band === undefined ? r.titel : `Band ${bandText(r.band)}`);

/** Wahl eines Buches der Saga („Erstes Auftreten“, „Seit“, „Buch“); ohne Saga ausgeblendet. */
export function BuchWahl({ titel, attribut, sagaId, stand, wert, onWert }: {
  titel: string;
  attribut: `data-${string}`;
  sagaId: string | undefined;
  stand: FigurenStand;
  wert: BuchRef;
  onWert: (wert: BuchRef) => void;
}) {
  const buecher = sagaBuecher(sagaId, stand).map(refVon);
  if (buecher.length === 0) return null;
  // Ein Buch, das gelöscht oder nicht mehr in der Saga ist, bleibt gewählt, bis der Nutzer ein anderes wählt.
  const alle = buecher.some((b) => b.buchId === wert.buchId) ? buecher : [refAktuell(wert, stand.buecher), ...buecher];
  return (
    <Gruppe titel={titel}>
      <div style={pillenStil}>
        {alle.map((b) => (
          <Pille key={b.buchId} an={b.buchId === wert.buchId} attribute={{ [attribut]: b.buchId }} onAntippen={() => onWert(b)}>
            {buchText(b)}
          </Pille>
        ))}
      </div>
    </Gruppe>
  );
}

/** Figuren als Bilder 2:3 zur Auswahl; Gewählte sind umrandet. */
export function FigurenWahl({ titel, attribut, figuren, gewaehlt, onAntippen, laden, fehler }: {
  titel: string;
  attribut: `data-${string}`;
  figuren: readonly Figur[];
  gewaehlt: readonly string[];
  onAntippen: (id: string) => void;
  laden: LadeBild;
  fehler?: boolean;
}) {
  const blass = gewaehlt.length > 0;
  return (
    <Gruppe titel={titel} fehler={fehler}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', alignItems: 'start', gap: abstand('l'), padding: `${abstand('s')} 5px 0` }}>
        {figuren.map((f) => {
          const an = gewaehlt.includes(f.id);
          return (
            <button key={f.id} type="button" {...{ [attribut]: f.id }} aria-pressed={an} onClick={() => onAntippen(f.id)} style={{ ...kachelStil, ...(blass && !an ? { opacity: 0.55 } : {}) }}>
              <span style={{ display: 'block', borderRadius: '10px', ...(an ? { outline: `2.5px solid ${figurenFarbe('gewaehlt')}`, outlineOffset: '2px' } : {}) }}>
                <Ausschnitt bild={f.bilder[0]} name={f.name} laden={laden} verhaeltnis={HOCH} radius={10} buchstabe="titel" />
              </span>
              <span style={{ display: 'block', marginTop: abstand('s'), ...textstufe('meta'), fontWeight: an ? 600 : 400, lineHeight: 1.25, overflowWrap: 'break-word' }}>{f.name}</span>
            </button>
          );
        })}
      </div>
    </Gruppe>
  );
}

/** Fläche ohne eigene Gestaltung für antippbare Bilder und Zeilen. */
export const kachelStil: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  textAlign: 'center',
  color: figurenFarbe('name'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Aufklappbarer Bereich eines Blatts mit Trennlinie, rechts die Anzahl des Ausgefüllten (REQ-191). */
export function Aufklappen({ id, titel, anzahl, children }: { id: string; titel: string; anzahl?: string; children: ReactNode }) {
  const [offen, setOffen] = useState(false);
  return (
    <div style={{ borderTop: `1.5px solid ${figurenFarbe('trennlinie')}`, ...(offen ? { paddingBottom: abstand('l') } : {}) }}>
      <button
        type="button"
        data-aufklappen={id}
        aria-expanded={offen}
        onClick={() => setOffen((o) => !o)}
        style={{ ...kachelStil, display: 'flex', alignItems: 'center', gap: abstand('s'), minHeight: '48px', textAlign: 'left', ...textstufe('text') }}
      >
        <span style={{ flex: '1 1 auto', fontWeight: 600 }}>{titel}</span>
        {anzahl !== undefined ? <span style={{ ...textstufe('meta'), color: figurenFarbe('nebentext') }}>{anzahl}</span> : null}
        <span style={{ color: figurenFarbe('nebentext') }}>
          <Linie name="chev" groesse={16} stil={{ strokeWidth: 2.2, ...(offen ? { transform: 'rotate(180deg)' } : {}) }} />
        </span>
      </button>
      {offen ? children : null}
    </div>
  );
}

/** Textknopf „… löschen“ ganz unten in einem Blatt. */
export function LoeschKnopf({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button type="button" data-loeschen="" onClick={onClick} style={{ ...loeschenStil, marginTop: abstand('l') }}>
      {text}
    </button>
  );
}

// ---------- Rückfragen und Speichern ----------

/** Rückfrage „… löschen?“. */
export function LoeschFrage({ text, gesperrt, onLoeschen, onAbbrechen }: { text: string; gesperrt: boolean; onLoeschen: () => void; onAbbrechen: () => void }) {
  return (
    <Rueckfragefenster name="Löschen" kennung="figuren-loeschen" onSchliessen={onAbbrechen}>
      <p style={rueckfrageTextStil}>{text}</p>
      <button type="button" data-loeschen-bestaetigen="" disabled={gesperrt} onClick={onLoeschen} style={hauptKnopfStil}>
        Löschen
      </button>
      <button type="button" data-loeschen-abbrechen="" onClick={onAbbrechen} style={nebenKnopfStil}>
        Abbrechen
      </button>
    </Rueckfragefenster>
  );
}

const VERWERFEN_FRAGE = 'Änderungen verwerfen?';
export const SPEICHER_FEHLER = 'Das ließ sich nicht speichern. Deine Eingaben sind noch da, versuch es bitte noch einmal.';
export const LOESCH_FEHLER = 'Das ließ sich nicht löschen. Versuch es bitte noch einmal.';

/**
 * Ablauf eines Blatts: Speichern und Löschen laufen höchstens einmal zugleich (Doppeltipp), Fehler erscheinen als Hinweis,
 * und Schließen fragt bei Änderungen nach (REQ-191).
 */
export function useBlattAblauf(geaendert: () => boolean, onSchliessen: () => void) {
  const laeuft = useRef(false);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [frage, setFrage] = useState(false);
  /** Führt die Arbeit aus; `false`, wenn schon etwas läuft oder sie scheitert. */
  const ausfuehren = async (arbeit: () => Promise<void>, meldung = SPEICHER_FEHLER): Promise<boolean> => {
    if (laeuft.current) return false;
    laeuft.current = true;
    setBeschaeftigt(true);
    setFehler(null);
    try {
      await arbeit();
      return true;
    } catch (f) {
      console.warn(meldung, f);
      setFehler(meldung);
      return false;
    } finally {
      laeuft.current = false;
      setBeschaeftigt(false);
    }
  };
  return {
    beschaeftigt,
    ausfuehren,
    vorSchliessen: (): boolean => {
      if (laeuft.current) return false;
      if (!geaendert()) return true;
      setFrage(true);
      return false;
    },
    /** Hinweis, dass etwas nicht geklappt hat. */
    hinweis: fehler ? (
      <p role="alert" data-figuren-fehler="" style={{ ...blattHinweisStil, textAlign: 'center' }}>
        {fehler}
      </p>
    ) : null,
    fenster: frage ? (
      <Rueckfragefenster name={VERWERFEN_FRAGE} kennung="verwerfen" onSchliessen={() => setFrage(false)}>
        <p style={rueckfrageTextStil}>{VERWERFEN_FRAGE}</p>
        <button
          type="button"
          data-verwerfen=""
          onClick={() => {
            setFrage(false);
            onSchliessen();
          }}
          style={hauptKnopfStil}
        >
          Verwerfen
        </button>
        <button type="button" data-verwerfen-abbrechen="" onClick={() => setFrage(false)} style={nebenKnopfStil}>
          Weiter bearbeiten
        </button>
      </Rueckfragefenster>
    ) : null,
  };
}
