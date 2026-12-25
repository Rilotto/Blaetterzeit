import { memo, useCallback, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { eingabeStil, feldRahmenStil, kopfzeileStil, Pille, pillenStil, textKnopfStil, ueberschriftStil } from '@/auswahl/bausteine';
import { Linie } from '@/bibliothek/Symbole';
import BlattUnten, { sichernStil } from '@/buchdetails/BlattUnten';
import Symbolbild from '@/components/Symbolbild';
import { useAutorText } from '@/design/designwahl';
import type { Buch } from '@/domain/buch';
import {
  filterAnzahl,
  filteroptionen,
  filterUmschalten,
  istGewaehlt,
  LEERER_FILTER,
  type Buchfilter,
  type Filteroption,
  type Filterwert,
  type Listenfeld,
} from '@/domain/buchfilter';
import { anzahlText } from '@/domain/uebersicht';
import { abstand, auswahlFarbe, textstufe } from '@/theme';
import { plaketteStil } from './BuchfilterAnzeige';
import type { Kataloge } from './buchfilterStand';

interface Abschnitt {
  /** Kennung `data-filter-abschnitt`. */
  id: string;
  name: string;
  /** Eigenschaft mit wählbaren Werten; ohne Angabe die Seitenzahl. */
  feld?: Listenfeld;
}

const HAUPTABSCHNITTE: readonly Abschnitt[] = [
  { id: 'status', name: 'Lesestatus', feld: 'status' },
  { id: 'genres', name: 'Genre', feld: 'genres' },
  { id: 'tropes', name: 'Tropes', feld: 'tropes' },
  { id: 'format', name: 'Format', feld: 'formate' },
  { id: 'sterne', name: 'Sterne', feld: 'sterne' },
];
const WEITERE_ABSCHNITTE: readonly Abschnitt[] = [
  { id: 'warnungen', name: 'Inhaltswarnungen ausschließen', feld: 'ohneWarnungen' },
  { id: 'seiten', name: 'Seitenzahl' },
  { id: 'beendet', name: 'Beendet im Jahr', feld: 'beendetJahre' },
  { id: 'autor', name: 'Autor', feld: 'autoren' },
  { id: 'erschienen', name: 'Erscheinungsjahr', feld: 'erscheinungsjahre' },
  { id: 'verlag', name: 'Verlag', feld: 'verlage' },
  { id: 'sonderausgabe', name: 'Sonderausgabe', feld: 'sonderausgaben' },
];
const WEITERE_ID = 'weitere';
/** Beim Öffnen immer aufgeklappt (REQ-187); die übrigen nur, wenn darin etwas gewählt ist. */
const IMMER_OFFEN = ['status', 'genres', 'format', 'sterne'];

const nurSeiten = ({ seitenVon, seitenBis }: Buchfilter): Buchfilter => ({ ...LEERER_FILTER, seitenVon, seitenBis });
const anzahlIn = (filter: Buchfilter, a: Abschnitt): number => (a.feld ? filter[a.feld].length : filterAnzahl(nurSeiten(filter)));
const anzahlWeitere = (filter: Buchfilter): number => WEITERE_ABSCHNITTE.reduce((n, a) => n + anzahlIn(filter, a), 0);

const klappKnopfStil: CSSProperties = {
  ...textKnopfStil,
  ...ueberschriftStil,
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  maxWidth: '100%',
  minHeight: '40px',
  textAlign: 'left',
};

function KlappAbschnitt({ id, name, anzahl, offen, onUmschalten, children }: { id: string; name: string; anzahl: number; offen: boolean; onUmschalten: (id: string) => void; children: ReactNode }) {
  return (
    <section data-filter-abschnitt={id} style={offen ? { paddingBottom: abstand('m') } : undefined}>
      <button type="button" aria-expanded={offen} onClick={() => onUmschalten(id)} style={klappKnopfStil}>
        <span style={{ minWidth: 0 }}>{name}</span>
        {anzahl > 0 ? (
          <span data-filter-abschnitt-anzahl="" style={{ ...plaketteStil, flex: '0 0 auto' }}>
            {anzahl}
          </span>
        ) : null}
        <Linie name="chev" groesse={16} stil={{ strokeWidth: 2.2, ...(offen ? { transform: 'rotate(180deg)' } : {}) }} />
      </button>
      {offen ? children : null}
    </section>
  );
}

type Antippen = (feld: Listenfeld, wert: Filterwert) => void;

/** Ein Wert; eigene Memo-Stufe, weil es Hunderte Autoren sein können. */
const Wert = memo(function Wert({ feld, wert, text, an, onAntippen }: Filteroption & { feld: Listenfeld; an: boolean; onAntippen: Antippen }) {
  return (
    <Pille an={an} ausschluss={feld === 'ohneWarnungen'} attribute={{ 'data-filter-wert': String(wert) }} onAntippen={() => onAntippen(feld, wert)}>
      {feld === 'sterne' ? (
        <>
          {text}
          <Symbolbild name="stern" farbe="currentColor" groesse={16} />
        </>
      ) : (
        <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{text}</span>
      )}
    </Pille>
  );
});

/** Wählbare Werte einer Eigenschaft; zeichnet nur neu, wenn sich diese Eigenschaft ändert. */
const Werte = memo(function Werte({ feld, optionen, gewaehlt, onAntippen }: { feld: Listenfeld; optionen: readonly Filteroption[]; gewaehlt: Buchfilter[Listenfeld]; onAntippen: Antippen }) {
  const stand: Buchfilter = { ...LEERER_FILTER, [feld]: gewaehlt };
  return (
    <div style={{ ...pillenStil, marginTop: abstand('xs') }}>
      {optionen.map(({ wert, text }) => (
        <Wert key={wert} feld={feld} wert={wert} text={text} an={istGewaehlt(stand, feld, wert)} onAntippen={onAntippen} />
      ))}
    </div>
  );
});

/** Nur Ziffern, höchstens fünf; leer oder 0 = keine Grenze. */
const seitenzahlAusText = (text: string): number | undefined => Number(text.replace(/\D/g, '').slice(0, 5)) || undefined;

function Seitenfeld({ grenze, wert, onWert }: { grenze: 'von' | 'bis'; wert: number | undefined; onWert: (w: number | undefined) => void }) {
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      enterKeyHint="done"
      data-bz-eingabe=""
      data-filter-seiten={grenze}
      aria-label={`Seitenzahl ${grenze}`}
      placeholder={grenze}
      value={wert ?? ''}
      onChange={(e) => onWert(seitenzahlAusText(e.target.value))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      style={{ ...eingabeStil, ...feldRahmenStil, flex: '1 1 0', padding: `0 ${abstand('l')}` }}
    />
  );
}

const hinweisStil: CSSProperties = { margin: `0 0 ${abstand('s')}`, ...textstufe('meta'), lineHeight: 1.3, color: auswahlFarbe('zaehler') };

interface Props {
  /** Aktiver Filterstand; das Blatt ändert nur eine Kopie. */
  filter: Buchfilter;
  /** Alle Bücher, aus denen die Werte stammen (nicht nur die der Übersicht). */
  buecher: readonly Buch[];
  kataloge: Kataloge;
  /** Anzahl der Treffer in der aktuellen Übersicht einschließlich Suchtext. */
  zaehlen: (filter: Buchfilter) => number;
  onAnwenden: (filter: Buchfilter) => void;
  onSchliessen: () => void;
}

/** Blatt „Filter“ (REQ-187): Erst der Knopf übernimmt die Auswahl, jeder andere Weg verwirft sie. */
export default function BlattFilter({ filter, buecher, kataloge, zaehlen, onAnwenden, onSchliessen }: Props) {
  const autor = useAutorText();
  const [entwurf, setEntwurf] = useState(filter);
  const [offen, setOffen] = useState<ReadonlySet<string>>(
    () =>
      new Set([
        ...IMMER_OFFEN,
        ...[...HAUPTABSCHNITTE, ...WEITERE_ABSCHNITTE].filter((a) => anzahlIn(filter, a) > 0).map((a) => a.id),
        ...(anzahlWeitere(filter) > 0 ? [WEITERE_ID] : []),
      ]),
  );
  // Aus dem Stand beim Öffnen: Ein dort gewählter Wert ohne Buch verschwindet beim Abwählen nicht unter dem Finger.
  const optionen = useMemo(() => filteroptionen(buecher, filter, kataloge, autor), [buecher, filter, kataloge, autor]);
  const mitSeitenzahl = useMemo(() => buecher.some((b) => b.seitenanzahl !== undefined) || filterAnzahl(nurSeiten(filter)) > 0, [buecher, filter]);
  const treffer = useMemo(() => zaehlen(entwurf), [zaehlen, entwurf]);

  const umschalten = useCallback((id: string) => {
    setOffen((alt) => {
      const neu = new Set(alt);
      if (!neu.delete(id)) neu.add(id);
      return neu;
    });
  }, []);
  const antippen = useCallback((feld: Listenfeld, wert: Filterwert) => setEntwurf((alt) => filterUmschalten(alt, feld, wert)), []);

  const abschnitt = (a: Abschnitt): ReactNode => {
    if (a.feld ? optionen[a.feld].length === 0 : !mitSeitenzahl) return null;
    return (
      <KlappAbschnitt key={a.id} id={a.id} name={a.name} anzahl={anzahlIn(entwurf, a)} offen={offen.has(a.id)} onUmschalten={umschalten}>
        {a.feld === 'ohneWarnungen' ? <p style={hinweisStil}>Bücher mit diesen Warnungen werden ausgeblendet.</p> : null}
        {a.feld ? (
          <Werte feld={a.feld} optionen={optionen[a.feld]} gewaehlt={entwurf[a.feld]} onAntippen={antippen} />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: abstand('m'), marginTop: abstand('xs') }}>
            <Seitenfeld grenze="von" wert={entwurf.seitenVon} onWert={(w) => setEntwurf((alt) => ({ ...alt, seitenVon: w }))} />
            <span aria-hidden="true" style={{ color: auswahlFarbe('zaehler') }}>
              –
            </span>
            <Seitenfeld grenze="bis" wert={entwurf.seitenBis} onWert={(w) => setEntwurf((alt) => ({ ...alt, seitenBis: w }))} />
          </div>
        )}
      </KlappAbschnitt>
    );
  };
  const weitere = WEITERE_ABSCHNITTE.map(abschnitt).filter((a) => a !== null);

  return (
    <BlattUnten
      titel="Filter"
      onSchliessen={onSchliessen}
      ziehbar
      nurInhaltScrollt
      hoch
      attribute={{ 'data-blatt-filter': '' }}
      fuss={
        <>
          <div style={{ ...kopfzeileStil, marginTop: abstand('s') }}>
            <span data-filter-aktiv="" aria-live="polite" style={{ ...textstufe('text'), lineHeight: 1.3, color: auswahlFarbe('zaehler') }}>
              {`${filterAnzahl(entwurf)} Filter aktiv`}
            </span>
            <button type="button" data-filter-zuruecksetzen="" onClick={() => setEntwurf(LEERER_FILTER)} style={textKnopfStil}>
              Zurücksetzen
            </button>
          </div>
          <button type="button" data-filter-anwenden="" onClick={() => onAnwenden(entwurf)} style={{ ...sichernStil, height: '46px', margin: `${abstand('m')} 0 ${abstand('xs')}` }}>
            {`${anzahlText(treffer)} anzeigen`}
          </button>
        </>
      }
    >
      {HAUPTABSCHNITTE.map(abschnitt)}
      {weitere.length > 0 ? (
        <div style={{ marginTop: abstand('s'), paddingTop: abstand('s'), borderTop: `1px solid ${auswahlFarbe('trennlinie')}` }}>
          <KlappAbschnitt id={WEITERE_ID} name="Weitere Filter" anzahl={anzahlWeitere(entwurf)} offen={offen.has(WEITERE_ID)} onUmschalten={umschalten}>
            {weitere}
          </KlappAbschnitt>
        </div>
      ) : null}
    </BlattUnten>
  );
}
