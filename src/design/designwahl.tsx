import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { autorText, istAutorformat, STANDARD_AUTORFORMAT, type Autorformat, type Autorname } from '@/domain/autor';
import { tageszeit } from '@/domain/startseite';
import { systemUhr, TAKT_MS, type Uhr } from '@/plattform/uhr';
import type { EinstellungRepository } from '@/storage';
import {
  BUCHSCHATTEN_STANDARD,
  ELIXIER_UEBERSCHRIFT,
  buchschattenBereinigen,
  buchschattenVariablen,
  elixierVariablen,
  farbdesignAusGespeichert,
  farbdesigns,
  farbVariablen,
  fensterDunkel,
  fensterVariablen,
  istFensterFarbwahl,
  istFensterzeitWahl,
  istSchriftFuer,
  istStilId,
  schreibschriftVariablen,
  schriftAusAlterWahl,
  schriftVariablen,
  standardFarbdesign,
  standardSchrift,
  standardStil,
  stilRegeln,
  typografieVariablen,
  type Buchschatten,
  type FarbdesignId,
  type FensterFarbwahl,
  type Fensterzeit,
  type FensterzeitWahl,
  type SchriftBereich,
  type SchriftId,
  type StilId,
} from '@/theme';

/** Bindet das Stylesheet der Stile (REQ-071) einmal als <style data-stil-regeln> in <head> ein. */
function stilRegelnEinbinden(): void {
  if (document.head.querySelector('style[data-stil-regeln]')) return;
  const el = document.createElement('style');
  el.setAttribute('data-stil-regeln', '');
  el.textContent = stilRegeln();
  document.head.appendChild(el);
}

/** Aktuelle Wahl von Farbdesign (REQ-068, REQ-160), Schriften (REQ-158), Stil (REQ-071) und Buchschatten (REQ-157). */
export interface Designwahl {
  farbdesign: FarbdesignId;
  /** Überschriften-Schrift (REQ-158). */
  schriftUeberschrift: SchriftId;
  /** Text-Schrift (REQ-158). */
  schriftText: SchriftId;
  stil: StilId;
  /** Schatten und Ecken der Bücher (REQ-157). */
  buchschatten: Buchschatten;
  /** Stil „Fensterplatz“ (REQ-199, REQ-200): Farben, eingestellte und tatsächlich gezeigte Tageszeit. */
  fenster: { farben: FensterFarbwahl; zeitwahl: FensterzeitWahl; zeit: Fensterzeit };
}

interface DesignKontext extends Designwahl {
  /** Speicher der App-Einstellungen, auch für andere gemerkte Wahlen (z. B. Zeitraum der Statistik, REQ-079). */
  einstellungRepository?: EinstellungRepository;
  farbdesignWaehlen: (id: FarbdesignId) => void;
  /** Wählt die Schrift eines Bereichs (Überschriften bzw. Text), sofort und dauerhaft (REQ-158). */
  schriftWaehlen: (bereich: SchriftBereich, id: SchriftId) => void;
  stilWaehlen: (id: StilId) => void;
  /** Übernimmt eine Buchschatten-Einstellung sofort app-weit und speichert sie dauerhaft (REQ-157). */
  buchschattenWaehlen: (b: Buchschatten) => void;
  /** Anzeigeformat aller Autoren, Profil › „Autorennamen“ (REQ-156). */
  autorformat: Autorformat;
  /** Übernimmt das Format sofort app-weit und speichert es dauerhaft (REQ-156). */
  autorformatWaehlen: (f: Autorformat) => void;
  /** Tageszeit des Stils „Fensterplatz“: automatisch oder fest (REQ-199). */
  fensterzeitWaehlen: (z: FensterzeitWahl) => void;
  /** Eigene Farben des Stils „Fensterplatz“ oder das Farbdesign (REQ-200). */
  fensterFarbenWaehlen: (f: FensterFarbwahl) => void;
}

const standardWahl: Designwahl = {
  farbdesign: standardFarbdesign,
  schriftUeberschrift: standardSchrift,
  schriftText: standardSchrift,
  stil: standardStil,
  buchschatten: BUCHSCHATTEN_STANDARD,
  fenster: { farben: 'eigene', zeitwahl: 'auto', zeit: 'tag' },
};

/** Schlüssel der Schriftwahl je Bereich (REQ-158); „schrift“ ist die Wahl bis 0.16.1 (nur noch gelesen, Migration). */
export const SCHRIFT_SCHLUESSEL = { ueberschrift: 'schriftUeberschrift', text: 'schriftText' } as const;

/** Buchschatten als JSON speichern bzw. lesen (REQ-157); Ungültiges gilt als „nicht gewählt“. */
export const buchschattenAusGespeichert = (wert: string | undefined): Buchschatten | undefined => {
  if (wert === undefined) return undefined;
  try {
    const roh = JSON.parse(wert) as Partial<Buchschatten> | null;
    if (!roh || typeof roh !== 'object' || !Number.isFinite(Number(roh.schatten)) || !Number.isFinite(Number(roh.ecken))) return undefined;
    return buchschattenBereinigen(roh);
  } catch {
    return undefined;
  }
};

/** Ist die Oberfläche dunkel? „Elixier“ immer (REQ-204), „Fensterplatz“ mit eigenen Farben nach der Tageszeit (REQ-199). */
const istDunkel = (w: Pick<Designwahl, 'stil' | 'farbdesign' | 'fenster'>): boolean =>
  w.stil === 'elixier' || (w.stil === 'fensterplatz' ? fensterDunkel(w.farbdesign, w.fenster) : farbdesigns[w.farbdesign].dunkel);

/** Alle CSS-Variablen der Designwahl (Farben, Schriften, Buchschatten) für <html>, App-Wurzel und Vorschauen. */
export function designVariablen(w: Designwahl): Record<string, string> {
  return {
    ...schriftVariablen(w.schriftText, w.schriftUeberschrift),
    ...schreibschriftVariablen(w.schriftUeberschrift),
    ...buchschattenVariablen(w.buchschatten, istDunkel(w)),
  };
}

/** Farb-CSS-Variablen der Designwahl: das Farbdesign, im Stil „Fensterplatz“ die Farben der Tageszeit (REQ-199, REQ-200). */
export const designFarbVariablen = (w: Designwahl): Record<string, string> =>
  w.stil === 'elixier' ? elixierVariablen() : w.stil === 'fensterplatz' ? fensterVariablen(w.farbdesign, w.fenster) : farbVariablen(w.farbdesign);

/** Schriften des Stils „Fensterplatz“, solange der Nutzer keine eigene gewählt hat (REQ-202). */
export const FENSTERPLATZ_SCHRIFTEN: Record<SchriftBereich, SchriftId> = { ueberschrift: 'fraunces', text: 'worksans' };
/** Schriften des Stils „Elixier“, solange der Nutzer keine eigene gewählt hat (REQ-204). */
export const ELIXIER_SCHRIFTEN: Record<SchriftBereich, SchriftId> = { ueberschrift: ELIXIER_UEBERSCHRIFT, text: 'ebgaramond' };
const stilSchriften: Partial<Record<StilId, Record<SchriftBereich, SchriftId>>> = { fensterplatz: FENSTERPLATZ_SCHRIFTEN, elixier: ELIXIER_SCHRIFTEN };

/** Aktuelle Tageszeit nach der Uhr; prüft nur, solange `aktiv`, und rendert nur bei einem Wechsel neu. */
function useTageszeit(uhr: Uhr, aktiv: boolean): Fensterzeit {
  const [zeit, setZeit] = useState<Fensterzeit>(() => tageszeit(uhr()));
  useEffect(() => {
    if (!aktiv) return;
    const pruefen = () => setZeit(tageszeit(uhr()));
    pruefen();
    const t = setInterval(pruefen, TAKT_MS);
    document.addEventListener('visibilitychange', pruefen);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', pruefen);
    };
  }, [uhr, aktiv]);
  return zeit;
}

const Kontext = createContext<DesignKontext>({
  ...standardWahl,
  farbdesignWaehlen: () => {},
  schriftWaehlen: () => {},
  stilWaehlen: () => {},
  buchschattenWaehlen: () => {},
  autorformat: STANDARD_AUTORFORMAT,
  autorformatWaehlen: () => {},
  fensterzeitWaehlen: () => {},
  fensterFarbenWaehlen: () => {},
});

/** Zugriff auf die aktuelle Designwahl und die Wahlfunktionen. */
export const useDesign = (): DesignKontext => useContext(Kontext);

/** Gezeigte Tageszeit, wenn der Stil „Fensterplatz“ aktiv ist, sonst `null` (REQ-198): nur dann zeigen Seiten ihre Fensterszenen. */
export function useFensterplatz(): Fensterzeit | null {
  const { stil, fenster } = useContext(Kontext);
  return stil === 'fensterplatz' ? fenster.zeit : null;
}

/** Ist der Stil „Elixier“ aktiv (REQ-204)? Nur dann zeigen Seiten ihre Szenen der Alchemistennische. */
export const useElixier = (): boolean => useContext(Kontext).stil === 'elixier';

/** Ist die Oberfläche gerade dunkel? Im Stil „Fensterplatz“ entscheidet mit eigenen Farben die Tageszeit (REQ-199). */
export function useDunkleOberflaeche(): boolean {
  return istDunkel(useContext(Kontext));
}

/** Autor eines Buches im gewählten Format „Autorennamen“ (REQ-156); ohne Autor undefined. */
export function useAutorText(): (a: Autorname) => string | undefined {
  const { autorformat } = useContext(Kontext);
  return useCallback((a: Autorname) => autorText(a, autorformat), [autorformat]);
}

/** Schlüssel der Einstellung „Autorennamen“ (REQ-156). */
export const AUTORFORMAT_SCHLUESSEL = 'autorennamen' as const;

/**
 * Hält die Designwahl, lädt sie beim Start aus dem EinstellungRepository und speichert jede Änderung
 * dauerhaft (REQ-068 AK-4, REQ-158 AK-6, REQ-071 AK-5, REQ-157 AK-6). Ungültige gespeicherte Werte gelten als „nicht gewählt“.
 * Beim Laden werden Wahlen aus 0.16.x migriert (REQ-158 AK-3, REQ-160 AK-4); gespeichert wird erst bei einer neuen Wahl.
 * Zusätzlich setzt er Farb-, Schrift- und Typografie-Variablen an <html>, damit auch html/body
 * (Hintergrund) und Bereiche außerhalb der App-Wurzel sofort dem Design folgen (REQ-068 AK-3).
 */
export function DesignAnbieter({ repository, jetzt = systemUhr, children }: { repository: EinstellungRepository; jetzt?: Uhr; children: ReactNode }) {
  const [gespeicherteWahl, setWahl] = useState<Designwahl>(standardWahl);
  // Selbst gewählte Schriften; ohne Wahl schlägt der Stil „Fensterplatz“ seine eigenen vor (REQ-202).
  const [eigeneSchrift, setEigeneSchrift] = useState({ ueberschrift: false, text: false });
  const uhrzeit = useTageszeit(jetzt, gespeicherteWahl.stil === 'fensterplatz');
  const wahl = useMemo<Designwahl>(() => {
    const w = gespeicherteWahl;
    const vorschlag = stilSchriften[w.stil];
    if (!vorschlag) return w;
    return {
      ...w,
      schriftUeberschrift: eigeneSchrift.ueberschrift ? w.schriftUeberschrift : vorschlag.ueberschrift,
      schriftText: eigeneSchrift.text ? w.schriftText : vorschlag.text,
      fenster: { ...w.fenster, zeit: w.fenster.zeitwahl === 'auto' ? uhrzeit : w.fenster.zeitwahl },
    };
  }, [gespeicherteWahl, eigeneSchrift, uhrzeit]);
  const [autorformat, setAutorformat] = useState<Autorformat>(STANDARD_AUTORFORMAT);
  const autorGewaehlt = useRef(false);
  // Was der Nutzer schon vor dem Ende des Ladens gewählt hat, überschreibt das Laden nicht.
  const gewaehlt = useRef({ farbdesign: false, ueberschrift: false, text: false, stil: false, buchschatten: false, fensterzeit: false, fensterfarben: false });

  useEffect(() => {
    let aktiv = true;
    void Promise.all([
      repository.lesen('farbdesign'),
      repository.lesen('schrift'),
      repository.lesen(SCHRIFT_SCHLUESSEL.ueberschrift),
      repository.lesen(SCHRIFT_SCHLUESSEL.text),
      repository.lesen('stil'),
      repository.lesen('buchschatten'),
      repository.lesen('fensterplatzZeit'),
      repository.lesen('fensterplatzFarben'),
    ])
      .then(([farbdesign, schriftAlt, ueberschrift, text, stil, buchschatten, fensterzeit, fensterfarben]) => {
        if (!aktiv) return;
        // Migration 0.16.x → 0.17.0: alte Farbdesign-Kennungen (REQ-160 AK-4) und alte Schriftwahl (REQ-158 AK-3).
        const migriert = schriftAusAlterWahl(schriftAlt);
        setEigeneSchrift((e) => ({
          ueberschrift: e.ueberschrift || istSchriftFuer('ueberschrift', ueberschrift) || migriert !== standardSchrift,
          text: e.text || istSchriftFuer('text', text) || migriert !== standardSchrift,
        }));
        setWahl((w) => ({
          farbdesign: gewaehlt.current.farbdesign ? w.farbdesign : (farbdesignAusGespeichert(farbdesign) ?? w.farbdesign),
          schriftUeberschrift: gewaehlt.current.ueberschrift
            ? w.schriftUeberschrift
            : istSchriftFuer('ueberschrift', ueberschrift)
              ? ueberschrift
              : migriert,
          schriftText: gewaehlt.current.text ? w.schriftText : istSchriftFuer('text', text) ? text : migriert,
          stil: gewaehlt.current.stil ? w.stil : istStilId(stil) ? stil : w.stil,
          buchschatten: gewaehlt.current.buchschatten ? w.buchschatten : (buchschattenAusGespeichert(buchschatten) ?? w.buchschatten),
          fenster: {
            ...w.fenster,
            zeitwahl: !gewaehlt.current.fensterzeit && istFensterzeitWahl(fensterzeit) ? fensterzeit : w.fenster.zeitwahl,
            farben: !gewaehlt.current.fensterfarben && istFensterFarbwahl(fensterfarben) ? fensterfarben : w.fenster.farben,
          },
        }));
      })
      .catch((fehler: unknown) => console.warn('Designwahl nicht lesbar:', fehler));
    void repository
      .lesen(AUTORFORMAT_SCHLUESSEL)
      .then((f) => aktiv && !autorGewaehlt.current && istAutorformat(f) && setAutorformat(f))
      .catch((fehler: unknown) => console.warn('Autorennamen nicht lesbar:', fehler));
    return () => {
      aktiv = false;
    };
  }, [repository]);

  // Regeln aller Stile einmal in <head>; sie greifen nur unter [data-stil="…"] bzw. [data-stil-skizze="…"] (REQ-071).
  useLayoutEffect(() => stilRegelnEinbinden(), []);

  useEffect(() => {
    const html = document.documentElement;
    for (const [name, wert] of Object.entries(designFarbVariablen(wahl))) html.style.setProperty(name, wert);
    for (const [name, wert] of Object.entries(designVariablen(wahl))) html.style.setProperty(name, wert);
    for (const [name, wert] of Object.entries(typografieVariablen())) html.style.setProperty(name, wert);
    html.dataset.farbdesign = wahl.farbdesign;
    html.dataset.schrift = wahl.schriftText;
    html.dataset.schriftUeberschrift = wahl.schriftUeberschrift;
    html.dataset.schriftText = wahl.schriftText;
    html.dataset.stil = wahl.stil;
    if (wahl.stil === 'fensterplatz') html.dataset.tageszeit = wahl.fenster.zeit;
    else delete html.dataset.tageszeit;
  }, [wahl]);

  const farbdesignWaehlen = useCallback(
    (id: FarbdesignId) => {
      gewaehlt.current.farbdesign = true;
      setWahl((w) => ({ ...w, farbdesign: id }));
      void repository.speichern('farbdesign', id).catch((f: unknown) => console.warn('Farbdesign nicht gespeichert:', f));
    },
    [repository],
  );
  const schriftWaehlen = useCallback(
    (bereich: SchriftBereich, id: SchriftId) => {
      if (!istSchriftFuer(bereich, id)) return;
      gewaehlt.current[bereich] = true;
      setEigeneSchrift((e) => ({ ...e, [bereich]: true }));
      setWahl((w) => (bereich === 'ueberschrift' ? { ...w, schriftUeberschrift: id } : { ...w, schriftText: id }));
      void repository.speichern(SCHRIFT_SCHLUESSEL[bereich], id).catch((f: unknown) => console.warn('Schrift nicht gespeichert:', f));
    },
    [repository],
  );

  const stilWaehlen = useCallback(
    (id: StilId) => {
      gewaehlt.current.stil = true;
      setWahl((w) => ({ ...w, stil: id }));
      void repository.speichern('stil', id).catch((f: unknown) => console.warn('Stil nicht gespeichert:', f));
    },
    [repository],
  );

  const buchschattenWaehlen = useCallback(
    (b: Buchschatten) => {
      const wert = buchschattenBereinigen(b);
      gewaehlt.current.buchschatten = true;
      setWahl((w) => ({ ...w, buchschatten: wert }));
      void repository.speichern('buchschatten', JSON.stringify(wert)).catch((f: unknown) => console.warn('Buchschatten nicht gespeichert:', f));
    },
    [repository],
  );

  const fensterzeitWaehlen = useCallback(
    (z: FensterzeitWahl) => {
      gewaehlt.current.fensterzeit = true;
      setWahl((w) => ({ ...w, fenster: { ...w.fenster, zeitwahl: z } }));
      void repository.speichern('fensterplatzZeit', z).catch((f: unknown) => console.warn('Tageszeit nicht gespeichert:', f));
    },
    [repository],
  );
  const fensterFarbenWaehlen = useCallback(
    (farben: FensterFarbwahl) => {
      gewaehlt.current.fensterfarben = true;
      setWahl((w) => ({ ...w, fenster: { ...w.fenster, farben } }));
      void repository.speichern('fensterplatzFarben', farben).catch((f: unknown) => console.warn('Farben nicht gespeichert:', f));
    },
    [repository],
  );

  const autorformatWaehlen = useCallback(
    (f: Autorformat) => {
      autorGewaehlt.current = true;
      setAutorformat(f);
      void repository.speichern(AUTORFORMAT_SCHLUESSEL, f).catch((x: unknown) => console.warn('Autorennamen nicht gespeichert:', x));
    },
    [repository],
  );

  const wert = useMemo(
    () => ({ ...wahl, einstellungRepository: repository, farbdesignWaehlen, schriftWaehlen, stilWaehlen, buchschattenWaehlen, autorformat, autorformatWaehlen, fensterzeitWaehlen, fensterFarbenWaehlen }),
    [wahl, repository, farbdesignWaehlen, schriftWaehlen, stilWaehlen, buchschattenWaehlen, autorformat, autorformatWaehlen, fensterzeitWaehlen, fensterFarbenWaehlen],
  );
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
