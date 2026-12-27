import { useAutorText } from '@/design/designwahl';
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import iconLupe from '@/assets/icons/icon-lupe.png';
import iconBuch from '@/assets/icons/icon-offenes-buch.png';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import Icon from '@/components/Icon';
import { buchFormAttr, coverBreite, coverFlaecheStil, coverFlaecheStilFuer, coverHoehe } from '@/components/coverFlaeche';
import type { Buch } from '@/domain/buch';
import { filterAnwenden, filterAnzahl, LEERER_FILTER, ohneWarnungsangabe, type Buchfilter } from '@/domain/buchfilter';
import { alphabetisch, anzahlText, kartenzusatz, suchen, suchfeldText } from '@/domain/uebersicht';
import type { AnsichtRepository, Uebersichtsansicht } from '@/storage';
import LeeresFenster from '@/fensterplatz/LeeresFenster';
import Regalbrett from '@/fensterplatz/Regalbrett';
import { buchfilterFarbe, uebersichtFarbe, textstufe, pillenhoehe, kartenSchatten, abstand, stilRolle } from '@/theme';
import { AktiveFilter, KeinTreffer, Trichter } from './BuchfilterAnzeige';
import BlattFilter from './BlattFilter';
import type { BuchfilterStand } from './buchfilterStand';
import Filterleiste from './Filterleiste';
import type { FilterDefinition } from './filterKonfiguration';
import { seitenRand } from './layout';

/** Ansicht, solange für eine Liste noch keine gewählt wurde (Annahme des Entwicklers). */
export const STANDARD_ANSICHT: Uebersichtsansicht = 'raster';

interface Props {
  /** ID der Liste = ID des aktiven Filters (z. B. „alle“, „noch_zu_lesen“, „gerade_am_lesen“). */
  listeId: string;
  /** Name der Liste im Suchfeld „In [Liste] suchen“ (REQ-038). */
  listenname: string;
  /** Filter der Filterleiste (REQ-007). */
  filter: FilterDefinition[];
  /** Alle Bücher; `undefined`, solange sie noch geladen werden. */
  buecher: Buch[] | undefined;
  /** Frontcover je Buch-ID (REQ-020). */
  frontcover?: Record<string, string>;
  /** Speicher der gemerkten Ansicht je Liste (REQ-037). */
  ansichtRepository: AnsichtRepository;
  /** Suchbegriff (bleibt beim Wechsel in die Buchdetails und zurück erhalten). */
  suche: string;
  onSuche: (suche: string) => void;
  /** Filterpille angetippt (REQ-036, AK-11/AK-12). */
  onFilter: (filter: FilterDefinition) => void;
  /** Buch angetippt: Buchdetails (REQ-036, AK-7). */
  onBuchAntippen: (buch: Buch) => void;
  /** Kopfbereich „Deine Bücher“ mit Plus-Schaltfläche (REQ-005), vom Aufrufer gestellt. */
  kopf: ReactNode;
  /** Geöffnete Liste (REQ-098): ohne Filterleiste. */
  ohneFilterleiste?: boolean;
  /** Eigene, bereits sortierte Auswahl statt Filterlogik + A–Z (geöffnete Liste, REQ-098); die Suche wirkt danach. */
  auswahl?: (buecher: Buch[]) => Buch[];
  /** Beschriftung und Funktion des Sortierknopfs; ohne Angabe „Zuletzt“ ohne Funktion (REQ-036, AK-5). */
  sortierung?: { text: string; onAntippen?: () => void };
  /** Abschlussdatum je Buch unter Titel und Autor (Übersicht „Gelesen <Jahr>“, REQ-123); ersetzt Status bzw. Fortschritt. */
  datum?: (buch: Buch) => string;
  /** Hinweis, wenn die Liste auch ohne Suche leer ist („Wunschliste“, REQ-179 AK-3). */
  leer?: { text: string; attribute?: Record<string, string> };
  /** Buchfilter mit Trichter (REQ-187, REQ-188); ohne Angabe filtert diese Übersicht nicht. */
  buchfilter?: BuchfilterStand;
}

const zeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('s'),
  padding: `0 ${seitenRand}px`,
};

const suchzeileStil: CSSProperties = { ...zeileStil, gap: abstand('m'), marginTop: abstand('l') };

const suchfeldRahmenStil: CSSProperties = {
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: abstand('s'),
  flex: '1 1 auto',
  minWidth: 0,
  height: '46px',
  padding: `0 ${abstand('l')}`,
  borderRadius: '9999px',
  border: `1.5px solid ${uebersichtFarbe('suchfeldRahmen')}`,
  backgroundColor: uebersichtFarbe('suchfeldFlaeche'),
};

const suchfeldStil: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 'none',
  outline: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  color: uebersichtFarbe('suchfeldText'),
  // Farbe des Platzhaltertexts über die Variable in index.css (::placeholder).
  ['--bz-platzhalterfarbe' as string]: uebersichtFarbe('suchfeldPlatzhalter'),
};

const anzahlStil: CSSProperties = {
  flex: '1 1 auto',
  margin: 0,
  ...textstufe('meta'),
  fontWeight: 600,
  whiteSpace: 'nowrap',
  color: uebersichtFarbe('anzahl'),
};

const umschalterStil: CSSProperties = {
  display: 'flex',
  gap: abstand('xs'),
  padding: abstand('xs'),
  borderRadius: '9999px',
  border: `1px solid ${uebersichtFarbe('umschalterRahmen')}`,
  backgroundColor: uebersichtFarbe('umschalterFlaeche'),
};

const umschalterKnopfStil = (aktiv: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '44px',
  height: '28px',
  margin: 0,
  padding: 0,
  border: 'none',
  borderRadius: '9999px',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  backgroundColor: aktiv ? uebersichtFarbe('umschalterAktivFlaeche') : 'transparent',
  color: aktiv ? uebersichtFarbe('umschalterAktivIcon') : uebersichtFarbe('umschalterInaktivIcon'),
});

const sortierStil: CSSProperties = {
  height: pillenhoehe,
  margin: 0,
  padding: `0 ${abstand('l')}`,
  borderRadius: '9999px',
  border: `1px solid ${uebersichtFarbe('sortierRahmen')}`,
  backgroundColor: uebersichtFarbe('sortierFlaeche'),
  fontFamily: 'inherit',
  ...textstufe('meta'),
  fontWeight: 600,
  whiteSpace: 'nowrap',
  color: uebersichtFarbe('sortierSchrift'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const listeBasis: CSSProperties = { margin: `${abstand('l')} 0 0`, padding: `0 ${seitenRand}px`, listStyle: 'none' };

/** Spalten der Rasteransicht (REQ-037 AK-10, REQ-098 AK-10): immer drei, unabhängig von der Bildschirmbreite. */
export const RASTER_SPALTEN = 3;

const RASTER_LUECKE = `clamp(8px, 3.5vw, ${abstand('m')})`;

// Raster: immer drei gleich breite Spalten, die sich die verfügbare Breite teilen. Cover (2:3) und Abstände
// skalieren mit der Bildschirmbreite; kein waagerechtes Scrollen.
const rasterStil: CSSProperties = {
  ...listeBasis,
  display: 'grid',
  gridTemplateColumns: `repeat(${RASTER_SPALTEN}, minmax(0, 1fr))`,
  rowGap: abstand('l'),
  columnGap: RASTER_LUECKE,
};

/** Cover im Raster: volle Spaltenbreite, Höhe aus dem Seitenverhältnis 2:3. */
const rasterCoverStil: CSSProperties = { width: '100%', height: 'auto', aspectRatio: '2 / 3' };

const kartenListeStil: CSSProperties = { ...listeBasis, display: 'flex', flexDirection: 'column', gap: abstand('m') };

const titelStil: CSSProperties = {
  margin: 0,
  ...textstufe('titel'),
  fontWeight: 600,
  lineHeight: 1.3,
  overflowWrap: 'break-word',
  color: uebersichtFarbe('buchtitel'),
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
};

const autorZeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('xs'),
  minHeight: '18px',
  marginTop: abstand('xs'),
};

const autorStil: CSSProperties = {
  minWidth: 0,
  ...textstufe('meta'),
  fontStyle: 'italic',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  color: uebersichtFarbe('autor'),
};

const coverBildStil: CSSProperties = { ...coverFlaecheStil, display: 'block', objectFit: 'cover' };

// Listenansicht: kleineres Cover (Referenzbild ≈ 68 × 102 dp), Seitenverhältnis 2:3.
const KARTE_COVER_BREITE = 68;
const KARTE_COVER_HOEHE = Math.round((KARTE_COVER_BREITE * coverHoehe) / coverBreite);

const karteStil: CSSProperties = {
  display: 'flex',
  gap: abstand('m'),
  padding: abstand('m'),
  borderRadius: '18px',
  // Weicher, warmer Schatten statt hartem Rahmen (REQ-065 AK-11).
  border: 'none',
  boxShadow: kartenSchatten,
  backgroundColor: uebersichtFarbe('kartenFlaeche'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const karteCoverStil: CSSProperties = {
  ...coverBildStil,
  ...coverFlaecheStilFuer(KARTE_COVER_BREITE, KARTE_COVER_HOEHE),
};

const balkenStil: CSSProperties = {
  position: 'relative',
  height: '6px',
  marginTop: abstand('s'),
  overflow: 'hidden',
  borderRadius: '3px',
  backgroundColor: uebersichtFarbe('balkenLeer'),
};

const fortschrittTextStil: CSSProperties = {
  margin: `${abstand('s')} 0 0`,
  ...textstufe('meta'),
  color: uebersichtFarbe('fortschrittText'),
};

const leerStil: CSSProperties = {
  margin: `${abstand('l')} 0 0`,
  padding: `0 ${seitenRand}px`,
  ...textstufe('text'),
  color: uebersichtFarbe('fortschrittText'),
};

/** Hinweis direkt unter der Anzahlzeile (REQ-188). */
const hinweisStil: CSSProperties = {
  margin: `${abstand('s')} 0 0`,
  padding: `0 ${seitenRand}px`,
  ...textstufe('meta'),
  lineHeight: 1.3,
  color: buchfilterFarbe('hinweis'),
};

const datumStil: CSSProperties = {
  margin: `${abstand('xs')} 0 0`,
  ...textstufe('meta'),
  color: uebersichtFarbe('autor'),
};

/** Abschlussdatum (REQ-123, AK-5). */
function Datumszeile({ text }: { text: string }) {
  return (
    <p data-beendet-am="" style={datumStil}>
      {text}
    </p>
  );
}

const statuschipStil: CSSProperties = {
  display: 'inline-block',
  marginTop: abstand('s'),
  padding: `${abstand('xs')} ${abstand('m')}`,
  borderRadius: '9999px',
  ...textstufe('meta'),
  fontWeight: 600,
  backgroundColor: uebersichtFarbe('statuschipFlaeche'),
  color: uebersichtFarbe('statuschipSchrift'),
};

/** Raster-Symbol (vier Quadrate), Farbe über `currentColor` aus der Farbrolle des Knopfs. */
function RasterSymbol() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="1.5" y="1.5" width="6" height="6" rx="1" />
      <rect x="10.5" y="1.5" width="6" height="6" rx="1" />
      <rect x="1.5" y="10.5" width="6" height="6" rx="1" />
      <rect x="10.5" y="10.5" width="6" height="6" rx="1" />
    </svg>
  );
}

/** Listen-Symbol (drei Zeilen mit Punkt), Farbe über `currentColor`. */
function ListenSymbol() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
      <circle cx="2.5" cy="4" r="1.5" />
      <circle cx="2.5" cy="9" r="1.5" />
      <circle cx="2.5" cy="14" r="1.5" />
      <rect x="6" y="3" width="11" height="2" rx="1" />
      <rect x="6" y="8" width="11" height="2" rx="1" />
      <rect x="6" y="13" width="11" height="2" rx="1" />
    </svg>
  );
}

/** Autorzeile: Icon und Autor im gewählten Format (REQ-156); ohne Autor nur das Icon (REQ-037). */
function Autorzeile({ buch }: { buch: Buch }) {
  const autor = useAutorText()(buch);
  return (
    <div data-autorzeile="" style={autorZeileStil}>
      <Icon datei="icon-offenes-buch.png" url={iconBuch} farbe={uebersichtFarbe('autorIcon')} groesse={14} />
      {autor ? (
        <span data-autor="" style={autorStil}>
          {autor}
        </span>
      ) : null}
    </div>
  );
}

function Rastereintrag({ buch, cover, onAntippen, datum }: { buch: Buch; cover?: string; onAntippen: (b: Buch) => void; datum?: string }) {
  return (
    <li data-rastereintrag={buch.id} style={{ minWidth: 0, cursor: 'pointer' }} onClick={() => onAntippen(buch)}>
      {cover ? <img src={cover} alt={buch.titel} {...buchFormAttr(coverBreite)} style={{ ...coverBildStil, ...rasterCoverStil }} /> : <CoverPlatzhalter fuellend buchfarbe={buch.buchfarbe} />}
      <Regalbrett abstand={RASTER_LUECKE} />
      <p data-buchtitel="" {...stilRolle('buchtitel')} style={{ ...titelStil, marginTop: abstand('s') }}>
        {buch.titel}
      </p>
      <Autorzeile buch={buch} />
      {datum !== undefined ? <Datumszeile text={datum} /> : null}
    </li>
  );
}

function Listenkarte({ buch, cover, onAntippen, datum }: { buch: Buch; cover?: string; onAntippen: (b: Buch) => void; datum?: string }) {
  const zusatz = kartenzusatz(buch);
  return (
    <li data-listenkarte={buch.id} {...stilRolle('eintrag')} style={karteStil} onClick={() => onAntippen(buch)}>
      {cover ? (
        <img src={cover} alt={buch.titel} {...buchFormAttr(KARTE_COVER_BREITE)} style={karteCoverStil} />
      ) : (
        <CoverPlatzhalter breite={KARTE_COVER_BREITE} hoehe={KARTE_COVER_HOEHE} buchfarbe={buch.buchfarbe} />
      )}
      <div style={{ flex: '1 1 auto', minWidth: 0, paddingTop: abstand('xs') }}>
        <p data-buchtitel="" {...stilRolle('buchtitel')} style={titelStil}>
          {buch.titel}
        </p>
        <Autorzeile buch={buch} />
        {datum !== undefined ? (
          <Datumszeile text={datum} />
        ) : zusatz.art === 'fortschritt' ? (
          <>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={zusatz.exakt}
              data-fortschrittsbalken=""
              {...stilRolle('balken')}
              style={balkenStil}
            >
              <span
                {...stilRolle('balkenfuellung')}
                style={{
                  display: 'block',
                  width: `${zusatz.exakt}%`,
                  height: '100%',
                  borderRadius: '3px',
                  backgroundColor: uebersichtFarbe('balkenFuellung'),
                }}
              />
            </div>
            <p data-fortschrittstext="" style={fortschrittTextStil}>
              {zusatz.text}
            </p>
          </>
        ) : zusatz.art === 'status' ? (
          <span data-statuschip={buch.status} {...stilRolle('chip')} style={statuschipStil}>
            {zusatz.text}
          </span>
        ) : null}
      </div>
    </li>
  );
}

/** Gemerkte Ansicht der Liste laden (REQ-037, AK-3); `undefined`, solange sie geladen wird. */
function useAnsicht(repo: AnsichtRepository, listeId: string): [Uebersichtsansicht | undefined, (a: Uebersichtsansicht) => void] {
  const [stand, setStand] = useState<{ liste: string; ansicht: Uebersichtsansicht } | undefined>(undefined);
  useEffect(() => {
    let aktiv = true;
    void repo.lesen(listeId).then(
      (a) => {
        if (aktiv) setStand({ liste: listeId, ansicht: a ?? STANDARD_ANSICHT });
      },
      () => {
        if (aktiv) setStand({ liste: listeId, ansicht: STANDARD_ANSICHT });
      },
    );
    return () => {
      aktiv = false;
    };
  }, [repo, listeId]);
  const waehlen = (ansicht: Uebersichtsansicht) => {
    setStand({ liste: listeId, ansicht });
    void repo.speichern(listeId, ansicht).catch((fehler: unknown) => console.warn('Ansicht nicht gespeichert:', fehler));
  };
  return [stand?.liste === listeId ? stand.ansicht : undefined, waehlen];
}

/** Bücher der Liste vor Buchfilter und Suche: Filterlogik der Pille bzw. eigene Auswahl (REQ-036, REQ-040, REQ-042). */
function buecherDerListe(filter: FilterDefinition | undefined, auswahl: Props['auswahl'], buecher: Buch[]): Buch[] {
  if (auswahl) return auswahl(buecher);
  const ergebnis = filter?.logik?.(buecher);
  return Array.isArray(ergebnis) ? ergebnis : [];
}

/**
 * Übersicht einer Liste im Reiter „Bücher“ (REQ-036 bis REQ-038, REQ-040, REQ-042): Kopf, Filterleiste mit
 * aktivem Filter, Suchfeld, Anzahl, Umschalter Raster/Liste, Sortierknopf „Zuletzt“ (ohne Funktion) und die Bücher.
 */
export default function Uebersicht({
  listeId,
  listenname,
  filter,
  buecher,
  frontcover,
  ansichtRepository,
  suche,
  onSuche,
  onFilter,
  onBuchAntippen,
  kopf,
  ohneFilterleiste = false,
  auswahl,
  sortierung,
  datum,
  leer,
  buchfilter,
}: Props) {
  const [ansicht, ansichtWaehlen] = useAnsicht(ansichtRepository, listeId);
  const definition = filter.find((f) => f.id === listeId);
  const aktiverFilter = buchfilter?.filter ?? LEERER_FILTER;
  const mitFilter = filterAnzahl(aktiverFilter) > 0;
  const alle = useMemo(() => (buecher === undefined ? undefined : buecherDerListe(definition, auswahl, buecher)), [buecher, definition, auswahl]);
  const gefiltert = useMemo(() => alle && (mitFilter ? filterAnwenden(alle, aktiverFilter) : alle), [alle, mitFilter, aktiverFilter]);
  const liste = useMemo(() => {
    if (gefiltert === undefined) return undefined;
    const treffer = suchen(gefiltert, suche);
    // Eine eigene Auswahl ist schon sortiert, sonst A–Z (REQ-036).
    return auswahl ? treffer : alphabetisch(treffer);
  }, [gefiltert, suche, auswahl]);
  const istLeer = leer !== undefined && alle?.length === 0;
  const keinTreffer = mitFilter && !!alle?.length && gefiltert?.length === 0;
  const ohneAngabe = useMemo(() => (liste && aktiverFilter.ohneWarnungen.length > 0 ? ohneWarnungsangabe(liste) : 0), [liste, aktiverFilter]);
  // Trefferzahl im Blatt „Filter“: in dieser Übersicht einschließlich Suchtext (REQ-187).
  const zaehlen = useCallback((f: Buchfilter) => suchen(filterAnwenden(alle ?? [], f), suche).length, [alle, suche]);
  const [blattOffen, setBlattOffen] = useState(false);
  // Ohne Bücher kein Trichter; solange sie laden, bleibt sein Platz schon belegt.
  const trichter = buchfilter !== undefined && buecher?.length !== 0;
  const beschriftung = suchfeldText(listenname);

  return (
    <div data-uebersicht={listeId} data-ansicht={ansicht ?? ''} style={{ paddingBottom: abstand('xl') }}>
      {kopf}
      {ohneFilterleiste ? null : <Filterleiste filter={filter} buecher={buecher ?? []} aktivId={listeId} onAntippen={onFilter} />}
      <div style={suchzeileStil}>
        <label style={suchfeldRahmenStil}>
          <Icon datei="icon-lupe.png" url={iconLupe} farbe={uebersichtFarbe('suchfeldIcon')} groesse={20} />
          <input
            type="search"
            data-suchfeld=""
            data-bz-eingabe=""
            aria-label={beschriftung}
            placeholder={beschriftung}
            value={suche}
            onChange={(e) => onSuche(e.target.value)}
            style={suchfeldStil}
          />
        </label>
        {trichter ? <Trichter anzahl={filterAnzahl(aktiverFilter)} onAntippen={() => buecher && setBlattOffen(true)} /> : null}
      </div>
      {trichter && mitFilter ? <AktiveFilter filter={aktiverFilter} buecher={buecher ?? []} onFilter={buchfilter.onFilter} /> : null}
      <div style={{ ...zeileStil, marginTop: abstand('l') }}>
        <p data-buecherzahl="" style={anzahlStil}>
          {liste === undefined ? '' : anzahlText(liste.length)}
        </p>
        <div role="group" aria-label="Ansicht" data-umschalter="" {...stilRolle('leiste')} style={umschalterStil}>
          <button
            type="button"
            aria-label="Rasteransicht"
            aria-pressed={ansicht === 'raster'}
            data-ansicht-wahl="raster"
            onClick={() => ansichtWaehlen('raster')}
            {...stilRolle('reiter')}
            style={umschalterKnopfStil(ansicht === 'raster')}
          >
            <RasterSymbol />
          </button>
          <button
            type="button"
            aria-label="Listenansicht"
            aria-pressed={ansicht === 'liste'}
            data-ansicht-wahl="liste"
            onClick={() => ansichtWaehlen('liste')}
            {...stilRolle('reiter')}
            style={umschalterKnopfStil(ansicht === 'liste')}
          >
            <ListenSymbol />
          </button>
        </div>
        {/* REQ-036, AK-5: ohne Funktion (To-do: nach Eintragungsdatum sortieren/filtern); in Sagas (REQ-098) und „Wunschliste“ (REQ-179) umschaltbar. */}
        <button type="button" data-sortierknopf="" onClick={sortierung?.onAntippen} style={sortierStil}>
          {sortierung?.text ?? 'Zuletzt'}
        </button>
      </div>
      {ohneAngabe > 0 ? (
        <p data-filter-hinweis="" style={hinweisStil}>
          {`${ohneAngabe} davon ohne Angabe zu Inhaltswarnungen`}
        </p>
      ) : null}
      {keinTreffer ? <KeinTreffer onZuruecksetzen={() => buchfilter?.onFilter(LEERER_FILTER)} /> : null}
      {alle?.length === 0 ? <LeeresFenster /> : null}
      {istLeer ? (
        <p {...leer.attribute} style={leerStil}>
          {leer.text}
        </p>
      ) : null}
      {liste === undefined || ansicht === undefined || liste.length === 0 ? null : ansicht === 'raster' ? (
        <ul data-buecher="" data-raster-spalten={RASTER_SPALTEN} aria-label={listenname} style={rasterStil}>
          {liste.map((b) => (
            <Rastereintrag key={b.id} buch={b} cover={frontcover?.[b.id] ?? b.cover} onAntippen={onBuchAntippen} datum={datum?.(b)} />
          ))}
        </ul>
      ) : (
        <ul data-buecher="" aria-label={listenname} style={kartenListeStil}>
          {liste.map((b) => (
            <Listenkarte key={b.id} buch={b} cover={frontcover?.[b.id] ?? b.cover} onAntippen={onBuchAntippen} datum={datum?.(b)} />
          ))}
        </ul>
      )}
      {blattOffen && buchfilter && buecher ? (
        <BlattFilter
          filter={aktiverFilter}
          buecher={buecher}
          kataloge={buchfilter.kataloge}
          zaehlen={zaehlen}
          onAnwenden={(neu) => {
            buchfilter.onFilter(neu);
            setBlattOffen(false);
          }}
          onSchliessen={() => setBlattOffen(false)}
        />
      ) : null}
    </div>
  );
}
