// Suchfenster „Online suchen“ (REQ-116) mit Trefferraster (REQ-117) und gemeinsamer Rahmen für
// „Cover online suchen“ (REQ-118): Ziehgriff, Zurück-Pfeil, Sprachfilter (REQ-119), Suchzeile, Hinweise, Raster.
import type { Autorname } from '@/domain/autor';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import iconLupe from '@/assets/icons/icon-lupe.png';
import iconZurueck from '@/assets/icons/icon-zurueck.png';
import { ERGAENZEN_FRIST_MS } from '@/barcode/ergaenzen';
import type { OnlineSuche } from '@/barcode/suche';
import { QUELLEN_NAME, type Treffer } from '@/barcode/treffer';
import { blattHinweisStil } from '@/buchdetails/BlattUnten';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import type { Vorbelegung } from '@/buchanlegen/eingabe';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import Icon from '@/components/Icon';
import { useAutorText, useDesign } from '@/design/designwahl';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import type { EinstellungRepository } from '@/storage';
import Sprachfilter from './Sprachfilter';
import { fluechtigeEinstellungen, useSprachauswahl, type Sprache } from './sprache';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil } from '@/profil/blattStil';
import { abstand, barcodeFarbe, stilRolle, textstufe, uebersichtFarbe } from '@/theme';
import { buchForm } from '@/components/coverFlaeche';

/** Hinweise (REQ-116, AK-6/AK-7). */
export const KEINE_TREFFER_HINWEIS = 'Keine Bücher gefunden';
export const KEIN_INTERNET_HINWEIS = 'Keine Internetverbindung';
/** So lange bleibt ein Hinweis sichtbar. */
export const ONLINE_SUCHE_HINWEIS_MS = 2500;
/** Ladeanzeige nach dem Antippen eines Treffers (REQ-175). */
export const ERGAENZEN_TEXT = 'Ich ergänze die Angaben …';
/** Beschriftung des Suchfelds. */
export const ONLINE_SUCHFELD_TEXT = 'Titel, Autor oder ISBN';

interface Props {
  suche: OnlineSuche;
  /** Zurück-Pfeil, Android-Zurück-Taste oder Herunterziehen: eine Stufe zurück ins Menü (REQ-116, AK-8). */
  onZurueck: () => void;
  /** Treffer angetippt: weiter wie beim Barcode-Scan (REQ-117, AK-7). */
  onWahl: (vorbelegung: Vorbelegung) => void;
  /** Speicher der gemeinsamen Sprachauswahl (REQ-119); ohne Angabe der des DesignAnbieters bzw. flüchtig. */
  einstellungRepository?: EinstellungRepository;
}

/** Ergebnis einer Suche mit Nachladen (REQ-118 AK-22): erste Treffer und ggf. Funktion für die nächsten. */
export interface Trefferseite {
  treffer: Treffer[];
  /** Lädt die nächsten Treffer; fehlt, wenn es keine weiteren gibt. */
  mehr?: () => Promise<Trefferseite>;
}

/** Beschriftung der Schaltfläche unter dem Raster (REQ-118 AK-22). */
export const MEHR_LADEN_TEXT = 'Mehr laden';

type Stand =
  | { art: 'leer' }
  | { art: 'laeuft' }
  | { art: 'ergebnis'; treffer: Treffer[]; angezeigt: number; mehr?: () => Promise<Trefferseite>; laedt?: boolean };

const istSeite = (e: Treffer[] | Trefferseite): e is Trefferseite => !Array.isArray(e);

const fenster = (versatz: number): CSSProperties => ({
  ...fensterStil(versatz),
  // Feste Höhe, damit das Raster Platz hat und das Fenster beim Suchen nicht springt.
  height: 'calc(100% - 40px)',
  display: 'flex',
  flexDirection: 'column',
});

const kopfStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: abstand('s') };

const zurueckStil: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '44px',
  height: '44px',
  margin: `0 0 0 calc(-1 * ${abstand('s')})`,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const formStil: CSSProperties = { flex: '1 1 auto', minWidth: 0, margin: 0 };

const suchfeldRahmenStil: CSSProperties = {
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: abstand('s'),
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
  ['--bz-platzhalterfarbe' as string]: uebersichtFarbe('suchfeldPlatzhalter'),
};

const statusStil: CSSProperties = { ...blattHinweisStil, textAlign: 'center', marginTop: abstand('l') };

const inhaltStil: CSSProperties = { flex: '1 1 auto', overflowY: 'auto', marginTop: abstand('l') };

const rasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: `${abstand('l')} ${abstand('m')}`,
  paddingBottom: abstand('l'),
};

const mehrLadenStil: CSSProperties = {
  display: 'block',
  margin: `0 auto ${abstand('l')}`,
  padding: `0 ${abstand('l')}`,
  height: '40px',
  borderRadius: '9999px',
  border: `1.5px solid ${uebersichtFarbe('suchfeldRahmen')}`,
  backgroundColor: uebersichtFarbe('suchfeldFlaeche'),
  color: uebersichtFarbe('suchfeldText'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

export const trefferStil: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

// Cover im Seitenverhältnis 2:3 wie die Coverflächen der Seite „Bücher“.
export const coverRahmenStil: CSSProperties = {
  position: 'relative',
  width: '100%',
  aspectRatio: '2 / 3',
  overflow: 'hidden',
  // Ecken und Schatten nach „Buchschatten“ (REQ-157); Breite im Raster etwa die einer Coverfläche.
  ...buchForm(112),
};

export const coverBildStil: CSSProperties = { display: 'block', width: '100%', height: '100%', objectFit: 'cover' };

const titelStil: CSSProperties = {
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  marginTop: abstand('s'),
  ...textstufe('meta'),
  fontWeight: 600,
  lineHeight: 1.25,
  color: barcodeFarbe('trefferTitel'),
};

const einzeilig: CSSProperties = { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

const autorStil: CSSProperties = { ...einzeilig, marginTop: '2px', ...textstufe('meta'), lineHeight: 1.3, color: barcodeFarbe('trefferText') };

export const quelleStil: CSSProperties = {
  ...einzeilig,
  marginTop: '2px',
  ...textstufe('meta'),
  fontStyle: 'italic',
  lineHeight: 1.3,
  color: barcodeFarbe('quelle'),
};

/** Art des Fensters; bestimmt die Kennzeichen `data-<art>-…` (z. B. `data-online-suche`, `data-cover-suche`). */
export type SuchfensterArt = 'online' | 'cover';

export interface SuchblattProps {
  art: SuchfensterArt;
  /** Name des Fensters (Dialog-Beschriftung). */
  titel: string;
  /**
   * Suche mit Suchtext und gewählten Sprachen; leere Liste = nichts gefunden, Fehler = keine Verbindung. Eine
   * {@link Trefferseite} erlaubt Nachladen über „Mehr laden“.
   */
  suchen: (text: string, sprachen: readonly Sprache[]) => Promise<Treffer[] | Trefferseite>;
  /** Treffer seitenweise zeigen (REQ-118: 15) mit „Mehr laden“; ohne Angabe alle auf einmal. */
  seitengroesse?: number;
  /** Hinweis ohne Ergebnis. */
  keineTrefferHinweis: string;
  /** Anzeigedauer der Hinweise; ohne Angabe bleiben sie bis zur nächsten Suche. */
  hinweisMs?: number;
  /** Vorbelegung der Suchzeile; nicht leer: Suche startet beim Öffnen automatisch (REQ-118). */
  vorbelegung?: string;
  einstellungRepository?: EinstellungRepository;
  /** Beschriftung des Rasters (Bedienhilfen). */
  rasterName: string;
  /** Inhalt einer Kachel. */
  kachel: (t: Treffer) => ReactNode;
  /** Bedienhilfen-Name einer Kachel; ohne Angabe ihr Text. */
  kachelName?: (t: Treffer) => string;
  onZurueck: () => void;
  onWahl: (t: Treffer) => void;
  /**
   * Ergänzt den angetippten Treffer vor `onWahl` (REQ-175), mit Ladeanzeige und höchstens
   * {@link ERGAENZEN_FRIST_MS}; danach und bei Fehlern geht es mit dem Treffer selbst weiter.
   */
  ergaenzen?: (t: Treffer) => Promise<Treffer>;
}

/**
 * Gemeinsames Suchfenster (REQ-116, REQ-118): Blatt von unten mit Ziehgriff, Zurück-Pfeil, Sprachfilter (REQ-119) und
 * Suchzeile. Gesucht wird mit der Such-Taste, bei Vorbelegung sofort beim Öffnen, und nach einer Änderung der
 * Sprachauswahl erneut, sofern im Fenster schon gesucht wurde. Treffer erscheinen im 3-Spalten-Raster.
 */
export function Suchblatt({
  art,
  titel,
  suchen,
  keineTrefferHinweis,
  hinweisMs,
  vorbelegung = '',
  einstellungRepository,
  rasterName,
  kachel,
  kachelName,
  onZurueck,
  onWahl,
  ergaenzen,
  seitengroesse,
}: SuchblattProps) {
  const design = useDesign();
  const [ersatz] = useState(fluechtigeEinstellungen);
  const [sprachen, sprachenSetzen] = useSprachauswahl(einstellungRepository ?? design.einstellungRepository ?? ersatz);
  const [text, setText] = useState(vorbelegung);
  const [stand, setStand] = useState<Stand>({ art: 'leer' });
  const [hinweis, setHinweis] = useState<{ text: string; n: number } | null>(null);
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const feld = useRef<HTMLInputElement>(null);
  const aktiv = useRef(true);
  const lauf = useRef(0);
  // Suchtext, der auf das Laden der Sprachauswahl wartet (Autostart bzw. sehr schnelle Such-Taste).
  const wartet = useRef<string | null>(null);
  const gesucht = useRef(false);
  // Ein Treffer ist angetippt und wird ergänzt; bis dahin wirkt nur „Zurück“ (REQ-175 AK-7).
  const gewaehlt = useRef(false);
  const [ergaenzt, setErgaenzt] = useState(false);

  useEffect(() => {
    aktiv.current = true;
    // Tastatur nur bei leerer Suchzeile (REQ-116, AK-2; REQ-118: bei Vorbelegung nicht).
    if (vorbelegung.trim() === '') feld.current?.focus();
    // Automatischer Start mit der Vorbelegung (REQ-118, AK-2/AK-3/AK-12).
    else wartet.current = vorbelegung;
    return () => {
      aktiv.current = false;
    };
    // Nur beim Öffnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hinweis || hinweisMs === undefined) return;
    const t = setTimeout(() => setHinweis(null), hinweisMs);
    return () => clearTimeout(t);
  }, [hinweis, hinweisMs]);

  const verlassen = useZurueckTaste(() => {
    aktiv.current = false;
    onZurueck();
    return false;
  });

  const zurueck = () => {
    if (!aktiv.current) return;
    aktiv.current = false;
    verlassen();
    onZurueck();
  };

  const uebernehmen = (t: Treffer) => {
    if (!aktiv.current) return;
    aktiv.current = false;
    verlassen();
    onWahl(t);
  };

  const waehlen = (t: Treffer) => {
    if (!aktiv.current || gewaehlt.current) return;
    if (!ergaenzen) {
      uebernehmen(t);
      return;
    }
    gewaehlt.current = true;
    setErgaenzt(true);
    setHinweis(null);
    feld.current?.blur();
    const ende = setTimeout(() => uebernehmen(t), ERGAENZEN_FRIST_MS);
    void ergaenzen(t)
      .catch((fehler: unknown) => {
        console.warn('Angaben nicht ergänzt:', fehler);
        return t;
      })
      .then((voll) => {
        clearTimeout(ende);
        uebernehmen(voll);
      });
  };

  const hinweisZeigen = (h: string) => setHinweis((alt) => ({ text: h, n: (alt?.n ?? 0) + 1 }));

  const ausfuehren = (suchtext: string, spr: readonly Sprache[]) => {
    if (!aktiv.current) return;
    gesucht.current = true;
    const nr = ++lauf.current;
    setHinweis(null);
    setStand({ art: 'laeuft' });
    void suchen(suchtext, spr).then(
      (ergebnis) => {
        if (!aktiv.current || nr !== lauf.current) return;
        const seite = istSeite(ergebnis) ? ergebnis : { treffer: ergebnis };
        setStand({ art: 'ergebnis', treffer: seite.treffer, angezeigt: seitengroesse ?? Infinity, mehr: seite.mehr });
        if (seite.treffer.length === 0) hinweisZeigen(keineTrefferHinweis);
      },
      (fehler: unknown) => {
        if (!aktiv.current || nr !== lauf.current) return;
        console.warn('Online-Suche fehlgeschlagen:', fehler);
        setStand({ art: 'ergebnis', treffer: [], angezeigt: 0 });
        hinweisZeigen(KEIN_INTERNET_HINWEIS);
      },
    );
  };

  // Sprachauswahl geladen: wartende Suche ausführen.
  useEffect(() => {
    if (!sprachen || wartet.current === null) return;
    const t = wartet.current;
    wartet.current = null;
    ausfuehren(t, sprachen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprachen]);

  const starten = () => {
    // Leere Suchzeile bzw. nur Leerzeichen: nichts (REQ-116, AK-5).
    if (text.trim() === '' || !aktiv.current || gewaehlt.current) return;
    // Tastatur schließen, damit die Treffer sichtbar sind.
    feld.current?.blur();
    if (!sprachen) {
      wartet.current = text;
      setHinweis(null);
      setStand({ art: 'laeuft' });
      return;
    }
    ausfuehren(text, sprachen);
  };

  // Änderung der Sprachauswahl: nach einer Suche sofort neu suchen (REQ-119, AK-6).
  const sprachenAendern = (neu: Sprache[]) => {
    if (gewaehlt.current) return;
    sprachenSetzen(neu);
    if (gesucht.current && text.trim() !== '') ausfuehren(text, neu);
  };

  // „Mehr laden“ (REQ-118 AK-22): nächste Seite aus dem Vorrat, sonst nachladen; Angezeigtes bleibt an seinem Platz.
  const mehrLaden = () => {
    if (stand.art !== 'ergebnis' || stand.laedt || gewaehlt.current || seitengroesse === undefined) return;
    const ziel = stand.angezeigt + seitengroesse;
    if (stand.treffer.length >= ziel || !stand.mehr) {
      setStand({ ...stand, angezeigt: ziel });
      return;
    }
    const nr = lauf.current;
    const { mehr } = stand;
    setStand({ ...stand, laedt: true });
    void mehr().then(
      (seite) => {
        if (!aktiv.current || nr !== lauf.current) return;
        setStand((alt) => (alt.art === 'ergebnis' ? { art: 'ergebnis', treffer: [...alt.treffer, ...seite.treffer], angezeigt: ziel, mehr: seite.mehr } : alt));
      },
      (fehler: unknown) => {
        if (!aktiv.current || nr !== lauf.current) return;
        console.warn('Nachladen fehlgeschlagen:', fehler);
        setStand((alt) => (alt.art === 'ergebnis' ? { ...alt, laedt: false } : alt));
        hinweisZeigen(KEIN_INTERNET_HINWEIS);
      },
    );
  };

  const zugStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    zug.current = { start: e.clientY, strecke: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const zugBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    zug.current.strecke = Math.max(0, e.clientY - zug.current.start);
    setVersatz(zug.current.strecke);
  };
  const zugEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    const strecke = Math.max(zug.current.strecke, e.clientY - zug.current.start);
    zug.current = null;
    if (Number.isFinite(strecke) && strecke >= SCHREIBFENSTER_ZUG_SCHWELLE) {
      zurueck();
      return;
    }
    setVersatz(0);
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };

  const treffer = stand.art === 'ergebnis' ? stand.treffer.slice(0, stand.angezeigt) : [];
  const mehrSichtbar = stand.art === 'ergebnis' && treffer.length > 0 && (stand.treffer.length > stand.angezeigt || !!stand.mehr);
  const kennung = (name: string) => ({ [`data-${art}-${name}`]: '' });

  return (
    <>
      <div {...kennung('suche-hintergrund')} onClick={zurueck} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label={titel} {...kennung('suche')} {...stilRolle('blatt')} style={fenster(versatz)}>
        <div
          data-ziehgriff=""
          onPointerDown={zugStart}
          onPointerMove={zugBewegen}
          onPointerUp={zugEnde}
          onPointerCancel={zugAbbrechen}
          style={griffBereichStil}
        >
          <span style={griffStil} />
        </div>
        <Sprachfilter auswahl={sprachen ?? []} onAendern={sprachenAendern} />
        <div style={kopfStil}>
          <button type="button" aria-label="Zurück" {...kennung('suche-zurueck')} onClick={zurueck} style={zurueckStil}>
            <Icon datei="icon-zurueck.png" url={iconZurueck} farbe={barcodeFarbe('zurueckIcon')} groesse={24} />
          </button>
          <form
            role="search"
            action=""
            onSubmit={(e) => {
              e.preventDefault();
              starten();
            }}
            style={formStil}
          >
            <label style={suchfeldRahmenStil}>
              <Icon datei="icon-lupe.png" url={iconLupe} farbe={uebersichtFarbe('suchfeldIcon')} groesse={20} />
              <input
                ref={feld}
                type="search"
                enterKeyHint="search"
                inputMode="search"
                autoComplete="off"
                {...kennung('suchfeld')}
                data-bz-eingabe=""
                aria-label={ONLINE_SUCHFELD_TEXT}
                placeholder={ONLINE_SUCHFELD_TEXT}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  // Such-Taste der Tastatur (Enter); verhindert zugleich das doppelte Absenden des Formulars.
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    starten();
                  }
                }}
                style={suchfeldStil}
              />
            </label>
          </form>
        </div>

        {stand.art === 'laeuft' ? (
          <p role="status" {...kennung('suche-laeuft')} style={statusStil}>
            Ich suche …
          </p>
        ) : null}
        {ergaenzt ? (
          <p role="status" data-ergaenzen="" style={statusStil}>
            {ERGAENZEN_TEXT}
          </p>
        ) : null}
        {hinweis ? (
          <p role="status" key={hinweis.n} {...kennung('suche-hinweis')} style={statusStil}>
            {hinweis.text}
          </p>
        ) : null}

        <div style={inhaltStil}>
          {treffer.length > 0 ? (
            <div role="list" aria-label={rasterName} {...kennung('treffer-raster')} aria-busy={ergaenzt || undefined} style={ergaenzt ? { ...rasterStil, opacity: 0.45 } : rasterStil}>
              {treffer.map((t, i) => (
                <button
                  key={`${t.quelle}-${i}`}
                  type="button"
                  role="listitem"
                  {...{ [`data-${art}-treffer`]: i }}
                  data-quelle={t.quelle}
                  aria-label={kachelName?.(t)}
                  onClick={() => waehlen(t)}
                  style={trefferStil}
                >
                  {kachel(t)}
                </button>
              ))}
            </div>
          ) : null}
          {mehrSichtbar ? (
            <button
              type="button"
              {...kennung('mehr-laden')}
              disabled={stand.art === 'ergebnis' && stand.laedt}
              aria-busy={stand.art === 'ergebnis' && stand.laedt ? true : undefined}
              onClick={mehrLaden}
              {...stilRolle('chip')}
              style={mehrLadenStil}
            >
              {MEHR_LADEN_TEXT}
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}

/** Kachel eines Buch-Treffers: Cover (sonst Platzhalter), Titel, Autor, Quelle (REQ-117, AK-4/AK-5). */
function buchKachel(t: Treffer, autorText: (a: Autorname) => string | undefined) {
  const autor = autorText(t.angaben);
  return (
    <>
      <span data-buch-form="112" style={coverRahmenStil}>
        {t.angaben.cover ? <img src={t.angaben.cover} alt="" data-treffer-cover="" style={coverBildStil} /> : <CoverPlatzhalter fuellen />}
      </span>
      <span data-treffer-titel="" style={titelStil}>
        {t.angaben.titel}
      </span>
      {autor ? (
        <span data-treffer-autor="" style={autorStil}>
          {autor}
        </span>
      ) : null}
      <span data-treffer-quelle="" style={quelleStil}>
        {QUELLEN_NAME[t.quelle]}
      </span>
    </>
  );
}

/**
 * Suchfenster „Online suchen“ (REQ-116): Blatt von unten mit Sprachfilter (REQ-119), Zurück-Pfeil und Suchfeld
 * (Fokus beim Öffnen). Gesucht wird erst mit der Such-Taste; Treffer erscheinen im 3-Spalten-Raster (REQ-117).
 */
export default function Suchfenster({ suche, onZurueck, onWahl, einstellungRepository }: Props) {
  const autorText = useAutorText();
  return (
    <Suchblatt
      art="online"
      titel="Online suchen"
      suchen={(text, sprachen) => suche.suchen(text, sprachen)}
      keineTrefferHinweis={KEINE_TREFFER_HINWEIS}
      hinweisMs={ONLINE_SUCHE_HINWEIS_MS}
      einstellungRepository={einstellungRepository}
      rasterName="Gefundene Bücher"
      kachel={(t) => buchKachel(t, autorText)}
      onZurueck={onZurueck}
      onWahl={(t) => onWahl(t.angaben)}
      ergaenzen={suche.ergaenzen ? (t) => suche.ergaenzen!(t) : undefined}
    />
  );
}
