import Lesebrett, { BRETT_BUECHER } from '@/elixier/Lesebrett';
import StartKopf from '@/elixier/StartKopf';
import { Fragment, useCallback, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { Bildquelle } from '@/bild/bildquelle';
import BingoSeite from '@/bingo/BingoSeite';
import BingoStart from '@/bingo/BingoStart';
import { useBingo } from '@/bingo/useBingo';
import BlattAktuelleSeite from '@/buchdetails/BlattAktuelleSeite';
import BlattBuchlaenge from '@/buchdetails/BlattBuchlaenge';
import BlattFeld from '@/buchdetails/BlattFeld';
import Ansicht3d, { UNSCHAERFE, backdropUnterstuetzt } from '@/buchdetails/ansicht3d/Ansicht3d';
import type { Bilder } from '@/buchdetails/ansicht3d/modell';
import Flamme from '@/buchdetails/Flamme';
import Fortschritt from '@/buchdetails/Fortschritt';
import { ZitatQuelle } from '@/buchdetails/reiter/Notizbuch';
import type { ReiterId } from '@/buchdetails/reiter/rezension';
import { alleAnsehenStil, Bucheintrag, buchreiheStil } from '@/buecher/AbschnittNochZuLesen';
import { geradeAmLesenTitel, WUNSCHLISTE_FILTER_ID } from '@/buecher/filterKonfiguration';
import { seitenRand } from '@/buecher/layout';
import {
  standardAnsichtRepository,
  standardBildspeicher,
  standardBingoRepository,
  standardProfilRepository,
  standardRepository,
  standardZitatRepository,
} from '@/buecher/buchQuelle';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { buchForm, buchFormAttr, coverFlaecheStilFuer } from '@/components/coverFlaeche';
import { useAutorText, useDesign, useElixier, useFensterplatz } from '@/design/designwahl';
import Fensterbank from '@/fensterplatz/Fensterbank';
import { SerienKerze } from '@/fensterplatz/Kerze';
import StartFenster from '@/fensterplatz/StartFenster';
import type { Buch, Fortschrittsmodus } from '@/domain/buch';
import { fortschrittEntfernen, fortschrittSichernAm, gespeicherteEingabe, hatSeitenanzahl, istNachtrag, modusVon, sitzungstage } from '@/domain/fortschritt';
import {
  beendeteBuecherImJahr,
  beendeteImJahr,
  datumKopfText,
  gelesenSortiert,
  jahreszielAnteil,
  geradeAmLesen,
  grussText,
  jahreszielPruefen,
  jahreszielText,
  regalLeerHinweis,
  regalSichtbar,
  tageszeit,
  uhrzeitText,
} from '@/domain/startseite';
import { sichtbareStartbereiche, type StartbereichId } from '@/domain/startbereiche';
import { STANDARD_WUNSCH_SORTIERUNG, WUNSCHLISTE_LEER, WUNSCHLISTE_NAME, wunschbuecher, wunschlisteSortiert } from '@/domain/wunschliste';
import { kalender, serie, serieZustand, zeitraumartSpeichern, zeitraumFuer } from '@/domain/statistik';
import { STANDARD_ZITAT, tagesnummer, wahlAlsText, wahlAusText, zitatAnzeige, zitatDesTagesWaehlen, type Zitat } from '@/domain/zitat';
import type { MenuePunktId, NavigationsZiel } from '@/navigation/menu';
import { useMinutentakt, useUhr } from '@/plattform/uhr';
import { KalenderKarte } from '@/statistik/Kalender';
import Regal from '@/regal/Regal';
import { regalBuecher, regalVarianteLaden, STANDARD_REGAL_VARIANTE, type RegalBuch, type RegalVariante } from '@/regal/regal';
import type { AnsichtRepository, BingoRepository, BookRepository, EinstellungRepository, ImageStore, ListenRepository, ProfilRepository, ZitatRepository } from '@/storage';
import { abstand, bildschirmrand, kartenSchatten, rubrikFarbe, startFarbe, stilRolle, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';
import BuchDetails, { ladeBilder } from '@/views/BuchDetails';
import { startEinstellungenLaden, type StartEinstellungen } from './startEinstellungen';
import GelesenUebersicht from './GelesenUebersicht';
import TageszeitIcon from './TageszeitIcon';

export interface StartAnsichtProps {
  /** Wechsel des Menüpunkts (z. B. „Diese Woche“ → „Statistik“, REQ-103 AK-2); kommt von der App. */
  navigieren?: (id: MenuePunktId, ziel?: NavigationsZiel) => void;
  /** Buchspeicher; ohne Angabe der der App. In Tests ersetzbar. */
  repository?: BookRepository;
  /** Bildspeicher (Cover); ohne Angabe der der App. In Tests ersetzbar. */
  bildspeicher?: ImageStore;
  /** Bildquelle der Buchdetails; in Tests ersetzbar. */
  bildquelle?: Bildquelle;
  /** Listenspeicher der Buchdetails; in Tests ersetzbar. */
  listenRepository?: ListenRepository;
  /** Zitatspeicher (REQ-105, REQ-106); in Tests ersetzbar. */
  zitatRepository?: ZitatRepository;
  /** Name und Jahresziel (REQ-107, REQ-104); in Tests ersetzbar. */
  profilRepository?: ProfilRepository;
  /** Gemerkte Zeitraum-Pille der Statistik (REQ-103 AK-2); ohne Angabe die der App (DesignAnbieter). */
  einstellungRepository?: EinstellungRepository;
  /** Gemerkte Ansicht Raster/Liste der Übersicht „Gelesen <Jahr>“ (REQ-123); in Tests ersetzbar. */
  ansichtRepository?: AnsichtRepository;
  /** Bingokarten (REQ-181 ff.); in Tests ersetzbar. */
  bingoRepository?: BingoRepository;
  /** Uhr; ohne Angabe die des UhrAnbieters bzw. die Systemzeit. In Tests ersetzbar. */
  jetzt?: () => Date;
}

type Blatt = null | { art: 'aktuelleSeite' | 'buchlaenge'; buchId: string } | { art: 'jahresziel' };
type Ansicht =
  | { art: 'start' }
  | { art: 'gelesen' }
  | { art: 'bingo'; jahr: number }
  // `zurueck`: wohin der Zurück-Pfeil der Buchdetails führt (Startseite bzw. Übersicht „Gelesen <Jahr>“, REQ-123 AK-6).
  | { art: 'details'; buch: Buch; reiter?: ReiterId; zurueck?: 'start' | 'gelesen' };

// Die Startseite ist nie breiter als der Bildschirm und scrollt nicht waagerecht (REQ-124, AK-11).
const seiteStil: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: '100%',
  overflowX: 'clip',
  padding: `${abstand('xl')} ${bildschirmrand} ${abstand('xl')}`,
};

const kopfStil: CSSProperties = { display: 'flex', flexDirection: 'column', gap: abstand('xs') };
const datumStil: CSSProperties = { margin: 0, ...textstufe('meta'), color: startFarbe('datum') };
const grussZeileStil: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: abstand('m') };
const grussStil: CSSProperties = {
  margin: 0,
  minWidth: 0,
  ...ueberschrift('seite'),
  fontWeight: 700,
  lineHeight: 1.2,
  overflowWrap: 'break-word',
  color: startFarbe('gruss'),
};

const abschnittStil: CSSProperties = { marginTop: abstand('xl') };
const ueberschriftStil: CSSProperties = {
  margin: `0 0 ${abstand('s')}`,
  ...ueberschrift('label'),
  fontWeight: 700,
  color: startFarbe('abschnittsueberschrift'),
};

const wunschKopfStil: CSSProperties = { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: abstand('m'), marginBottom: abstand('s') };
// Bücher waagerecht scrollbar bis an den Bildschirmrand wie „Noch zu lesen“ (REQ-009); nur die Reihe scrollt, nicht die Seite.
const wunschReiheStil: CSSProperties = { ...buchreiheStil, margin: `0 -${seitenRand}px` };

const karteStil: CSSProperties = {
  boxSizing: 'border-box',
  padding: abstand('m'),
  borderRadius: '18px',
  border: 'none',
  boxShadow: kartenSchatten,
  backgroundColor: startFarbe('karteFlaeche'),
};

// REQ-102 (Mini-Änderung 2026-11-25): Cover 1,5-fach in Breite und Höhe (vorher 68 × 102), Seitenverhältnis gleich.
const COVER_BREITE = 102;
const COVER_HOEHE = 153;
const lesekartenStil: CSSProperties = { display: 'flex', flexDirection: 'column', gap: abstand('m'), margin: 0, padding: 0, listStyle: 'none' };
// Raster: Cover links über alle Zeilen, rechts Titel, Autor, Fortschritt (alle direkt in der Karte).
const lesekarteStil: CSSProperties = {
  ...karteStil,
  display: 'grid',
  gridTemplateColumns: `${COVER_BREITE}px minmax(0, 1fr)`,
  gridTemplateRows: 'auto auto 1fr',
  columnGap: abstand('m'),
  alignItems: 'start',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
const rechts: CSSProperties = { gridColumn: 2, minWidth: 0 };

const coverStil: CSSProperties = { ...coverFlaecheStilFuer(COVER_BREITE, COVER_HOEHE), display: 'block', objectFit: 'cover' };

const buchtitelStil: CSSProperties = {
  margin: 0,
  ...textstufe('titel'),
  fontWeight: 600,
  lineHeight: 1.3,
  overflowWrap: 'break-word',
  color: startFarbe('buchtitel'),
};
const autorStil: CSSProperties = {
  margin: `${abstand('xs')} 0 0`,
  ...textstufe('meta'),
  fontStyle: 'italic',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  color: startFarbe('autor'),
};
// Stil „Fensterplatz“ (REQ-198): Das erste gelesene Buch steht im Fenster, darunter nur Titel, Stand und „Weiterlesen“.
const fensterLesezeileStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: abstand('l'), cursor: 'pointer', WebkitTapHighlightColor: 'transparent' };
const weiterlesenStil: CSSProperties = {
  flex: '0 0 auto',
  height: '48px',
  padding: `0 ${abstand('l')}`,
  border: 'none',
  borderRadius: '24px',
  backgroundColor: startFarbe('jahreszielLinie'),
  color: rubrikFarbe('hintergrund'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
};
const fensterCoverStil: CSSProperties = { display: 'block', width: '100%', aspectRatio: '2 / 3', objectFit: 'cover', ...buchForm(COVER_BREITE) };

const leerStil: CSSProperties = { margin: 0, ...textstufe('text'), color: startFarbe('leerText') };

const wocheStil: CSSProperties = { ...karteStil, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' };
const wocheKopfStil: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: abstand('s') };
const straehneStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: abstand('s'), ...textstufe('meta'), color: startFarbe('autor') };

const kachelStil: CSSProperties = {
  ...karteStil,
  display: 'block',
  width: '100%',
  maxWidth: '100%',
  minWidth: 0,
  margin: 0,
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
const linieStil: CSSProperties = {
  display: 'block',
  height: '4px',
  marginTop: abstand('s'),
  overflow: 'hidden',
  borderRadius: '2px',
  backgroundColor: startFarbe('jahreszielLinieRest'),
};
const regalBereichStil: CSSProperties = { marginTop: abstand('m'), minWidth: 0, maxWidth: '100%' };
const jahreszielStil = (mitZiel: boolean): CSSProperties => ({
  ...textstufe('titel'),
  fontWeight: 600,
  color: mitZiel ? startFarbe('jahreszielText') : startFarbe('jahreszielFestlegen'),
});
const zitatTextStil: CSSProperties = {
  display: 'block',
  ...textstufe('titel'),
  fontStyle: 'italic',
  lineHeight: 1.4,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'break-word',
  color: startFarbe('zitatText'),
};

/** Fallback ohne DesignAnbieter: Wahl nur für die Sitzung. */
const fluechtig = (): EinstellungRepository => {
  const m = new Map<string, string>();
  return { lesen: (s) => Promise.resolve(m.get(s)), speichern: (s, w) => Promise.resolve(void m.set(s, w)) };
};

/**
 * Startseite (REQ-101 bis REQ-104, REQ-106) im Menüpunkt „Start“: Kopf mit Datum, Uhrzeit, Gruß und Tageszeit-Icon,
 * „Gerade am Lesen“ mit Fortschritt zum direkten Eintragen, Wunschliste (REQ-179), „Diese Woche“ mit Lesesträhne,
 * Jahresziel, Jahresbingo (REQ-185) und „Zitat des Tages“, sortier- und ausblendbar (REQ-178). Fachlogik in src/domain/startseite.ts und src/domain/zitat.ts; Speicher nur über Repositories.
 */
export default function StartAnsicht({
  navigieren,
  repository,
  bildspeicher,
  bildquelle,
  listenRepository,
  zitatRepository,
  profilRepository,
  einstellungRepository,
  ansichtRepository,
  bingoRepository,
  jetzt,
}: StartAnsichtProps) {
  const kontextUhr = useUhr();
  const uhr = jetzt ?? kontextUhr;
  const heute = useMinutentakt(uhr);
  const jahr = heute.getFullYear();
  const design = useDesign();
  const fensterplatz = useFensterplatz();
  const elixier = useElixier();
  const autorText = useAutorText();
  const [ersatz] = useState(fluechtig);
  const einstellungen = einstellungRepository ?? design.einstellungRepository ?? ersatz;
  const speicher = useMemo(() => bildspeicher ?? standardBildspeicher(), [bildspeicher]);
  const zitatRepo = useMemo(() => zitatRepository ?? standardZitatRepository(), [zitatRepository]);
  const profil = useMemo(() => profilRepository ?? standardProfilRepository(), [profilRepository]);
  const bingoRepo = useMemo(() => bingoRepository ?? standardBingoRepository(), [bingoRepository]);
  // Startseite und Bingo-Seite teilen denselben Stand der Karten.
  const bingo = useBingo(bingoRepo, uhr);
  const buchRepo = useCallback(async () => repository ?? (await standardRepository()), [repository]);

  const [ansicht, setAnsicht] = useState<Ansicht>({ art: 'start' });
  const [blatt, setBlatt] = useState<Blatt>(null);
  const [buecher, setBuecher] = useState<Buch[] | undefined>(undefined);
  const [frontcover, setFrontcover] = useState<Record<string, string>>({});
  const [zitate, setZitate] = useState<Zitat[] | undefined>(undefined);
  // undefined = noch nicht bestimmt, null = kein eigenes Zitat → Standard-Zitat (REQ-106, AK-1).
  const [zitatHeute, setZitatHeute] = useState<Zitat | null | undefined>(undefined);
  // Name aus dem Profil; `null` = keiner hinterlegt, `undefined` = noch nicht gelesen (kein kurzes „Hallo“ ohne Namen).
  const [name, setName] = useState<string | null | undefined>(undefined);
  const [ziel, setZiel] = useState<number | undefined>(undefined);
  const [variante, setVariante] = useState<RegalVariante>(STANDARD_REGAL_VARIANTE);
  const [gelesenSuche, setGelesenSuche] = useState('');
  // 3D-Ansicht aus dem Regal (REQ-124, AK-7) über der verschwommenen Startseite.
  const [ansicht3d, setAnsicht3d] = useState<{ buch: Buch; bilder: Bilder } | null>(null);
  const [backdrop] = useState(backdropUnterstuetzt);
  const ansichtSpeicher = useMemo(() => ansichtRepository ?? standardAnsichtRepository(), [ansichtRepository]);
  // Reihenfolge und Auswahl der Bereiche sowie Sortierung der Wunschliste (REQ-178, REQ-179); `undefined` = noch nicht geladen.
  const [anpassung, setAnpassung] = useState<StartEinstellungen | undefined>(undefined);
  const [stand, setStand] = useState(0);
  const neuLaden = () => setStand((n) => n + 1);

  // Bücher, Cover, Zitate und Name über die Repository-Schnittstellen (ADR-0002); nach jeder Rückkehr neu.
  useEffect(() => {
    if (ansicht.art === 'details') return;
    let aktiv = true;
    void (async () => {
      try {
        const liste = await (await buchRepo()).list();
        if (!aktiv) return;
        setBuecher(liste);
        const paare = await Promise.all(liste.map(async (b) => [b.id, await speicher.get(b.id, 'cover').catch(() => undefined)] as const));
        if (!aktiv) return;
        const neu: Record<string, string> = {};
        for (const [id, bild] of paare) if (bild) neu[id] = bild;
        setFrontcover(neu);
      } catch (f) {
        console.warn('Bücher konnten nicht geladen werden:', f);
        if (aktiv) setBuecher([]);
      }
    })();
    zitatRepo.alle().then(
      (z) => aktiv && setZitate(z),
      (f: unknown) => console.warn('Zitate konnten nicht geladen werden:', f),
    );
    profil.nameLesen().then(
      (n) => aktiv && setName(n ?? null),
      (f: unknown) => {
        console.warn('Name nicht lesbar:', f);
        if (aktiv) setName(null);
      },
    );
    return () => {
      aktiv = false;
    };
  }, [ansicht.art, buchRepo, speicher, zitatRepo, profil, stand]);

  // Jahresziel des laufenden Jahres (REQ-104, AK-5: im neuen Jahr zunächst keines).
  useEffect(() => {
    let aktiv = true;
    profil.jahreszielLesen(jahr).then(
      (z) => aktiv && setZiel(z),
      (f: unknown) => console.warn('Jahresziel nicht lesbar:', f),
    );
    return () => {
      aktiv = false;
    };
  }, [profil, jahr, stand]);

  // Gewählte Variante des Regalbretts „Bücherziel“ (REQ-125); ohne Wahl „Schlicht“.
  useEffect(() => {
    let aktiv = true;
    void regalVarianteLaden(einstellungen).then((v) => aktiv && setVariante(v));
    return () => {
      aktiv = false;
    };
  }, [einstellungen, stand]);

  useEffect(() => {
    let aktiv = true;
    void startEinstellungenLaden(einstellungen).then((a) => aktiv && setAnpassung(a));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);

  // Zitat des Tages (REQ-106): gemerkte Wahl lesen, ggf. neu wählen und merken; bei Tageswechsel neu.
  const tag = tagesnummer(heute);
  useEffect(() => {
    if (!buecher || !zitate) return;
    let aktiv = true;
    const ids = new Set(buecher.map((b) => b.id));
    const vorhanden = zitate.filter((z) => ids.has(z.buchId));
    void (async () => {
      const gemerkt = wahlAusText(await einstellungen.lesen('zitatDesTages').catch(() => undefined));
      const { zitat, merken } = zitatDesTagesWaehlen(vorhanden, uhr(), gemerkt);
      if (!aktiv) return;
      setZitatHeute(zitat ?? null);
      if (merken) await einstellungen.speichern('zitatDesTages', wahlAlsText(merken)).catch((f: unknown) => console.warn('Zitat des Tages nicht gemerkt:', f));
    })();
    return () => {
      aktiv = false;
    };
  }, [buecher, zitate, einstellungen, uhr, tag]);

  const alle = buecher ?? [];
  const lesend = geradeAmLesen(alle);

  /** Buch speichern und sofort anzeigen (REQ-102 AK-4). */
  const buchSpeichern = (neu: Buch) => {
    setBuecher((alt) => alt?.map((b) => (b.id === neu.id ? neu : b)));
    void buchRepo()
      .then((r) => r.save(neu))
      .catch((f: unknown) => console.warn('Buch konnte nicht gespeichert werden:', f));
  };
  const blattBuch = blatt && blatt.art !== 'jahresziel' ? alle.find((b) => b.id === blatt.buchId) : undefined;

  const fortschrittOeffnen = (buch: Buch) => setBlatt({ art: hatSeitenanzahl(buch) ? 'aktuelleSeite' : 'buchlaenge', buchId: buch.id });

  const statistikOeffnen = async () => {
    // „Wöchentlich“ mit der laufenden Woche (REQ-103 AK-2): gemerkte Pille vorher auf „Wöchentlich“ setzen.
    await zeitraumartSpeichern(einstellungen, 'woche').catch((f: unknown) => console.warn('Zeitraum nicht gespeichert:', f));
    navigieren?.('statistik');
  };

  const jahreszielSichern = (wert: string) => {
    const neu = wert === '' ? undefined : Number(wert);
    setZiel(neu);
    setBlatt(null);
    void profil.jahreszielSpeichern(jahr, neu).catch((f: unknown) => console.warn('Jahresziel nicht gespeichert:', f));
  };

  const beendet = gelesenSortiert(beendeteBuecherImJahr(alle, jahr));

  /** Kachel außerhalb des Regals: mit Ziel die Übersicht „Gelesen <Jahr>“ (REQ-123), ohne Ziel das Blatt (REQ-104). */
  const kachelAntippen = () => {
    if (ziel === undefined) {
      setBlatt({ art: 'jahresziel' });
      return;
    }
    setGelesenSuche('');
    setAnsicht({ art: 'gelesen' });
  };
  const kachelTaste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) kachelAntippen();
  };

  /** Buch im Regal: 3D-Ansicht, bei Hörbüchern die Buchdetails (REQ-124, AK-7/AK-8). */
  const regalBuchAntippen = (r: RegalBuch) => {
    const b = alle.find((x) => x.id === r.id);
    if (!b) return;
    if (r.hoerbuch) {
      setAnsicht({ art: 'details', buch: b, zurueck: 'start' });
      return;
    }
    void ladeBilder(speicher, b.id)
      .catch(() => ({}) as Bilder)
      .then((bilder) => setAnsicht3d({ buch: b, bilder }));
  };

  if (ansicht.art === 'gelesen') {
    return (
      <GelesenUebersicht
        jahr={jahr}
        buecher={buecher}
        frontcover={frontcover}
        ansichtRepository={ansichtSpeicher}
        suche={gelesenSuche}
        onSuche={setGelesenSuche}
        onBuchAntippen={(b) => setAnsicht({ art: 'details', buch: b, zurueck: 'gelesen' })}
        onZurueck={() => {
          setAnsicht({ art: 'start' });
          neuLaden();
        }}
      />
    );
  }

  if (ansicht.art === 'bingo') {
    return (
      <BingoSeite
        jahr={ansicht.jahr}
        bingo={bingo}
        buecher={alle}
        frontcover={frontcover}
        heute={heute}
        bildquelle={bildquelle}
        onZurueck={() => {
          setAnsicht({ art: 'start' });
          neuLaden();
        }}
      />
    );
  }

  if (ansicht.art === 'details') {
    const rueckweg = ansicht.zurueck ?? 'start';
    return (
      <BuchDetails
        buchId={ansicht.buch.id}
        buch={ansicht.buch}
        startReiter={ansicht.reiter}
        zitateVorab={zitate?.filter((z) => z.buchId === ansicht.buch.id)}
        repository={repository}
        bildspeicher={speicher}
        bildquelle={bildquelle}
        listenRepository={listenRepository}
        zitatRepository={zitatRepo}
        jetzt={uhr}
        onZurueck={() => {
          setAnsicht({ art: rueckweg });
          neuLaden();
        }}
      />
    );
  }

  const zeit = tageszeit(heute);
  const reihenfolge = anpassung ? sichtbareStartbereiche(anpassung.reihenfolge, anpassung.ausgeblendet) : [];
  // Ist „Gerade am Lesen“ ausgeblendet (REQ-178), steht auch kein Buch im Fenster.
  const fensterbuch = fensterplatz && reihenfolge.includes('lesen') ? lesend[0] : undefined;
  // Stil „Elixier“ (REQ-205): bis zu drei Bücher stehen auf dem Lesebrett, weitere folgen als Zeilen.
  const brettbuecher = elixier ? lesend.slice(0, BRETT_BUECHER) : [];
  const serieTage = serie(alle, heute);
  const wuensche = wunschlisteSortiert(wunschbuecher(alle), anpassung?.sortierung ?? STANDARD_WUNSCH_SORTIERUNG);
  /** Darstellung je Bereich aus src/domain/startbereiche.ts; ein neuer Bereich braucht hier genau einen Eintrag. */
  const darstellungen: Record<StartbereichId, () => ReactNode> = {
    lesen: () => (
      <section aria-label={geradeAmLesenTitel} data-start-abschnitt="lesen" style={abschnittStil}>
        {/* Direkt unter dem Fenster mit dem Buch erklärt sich der Bereich selbst. */}
        {fensterbuch && reihenfolge[0] === 'lesen' ? null : <h2 {...ueberschriftAttr} style={ueberschriftStil}>{geradeAmLesenTitel}</h2>}
        {brettbuecher.length > 0 ? (
          <Lesebrett buecher={brettbuecher} frontcover={frontcover} onBuch={(b) => setAnsicht({ art: 'details', buch: b })} onFortschritt={fortschrittOeffnen} />
        ) : null}
        {buecher === undefined ? null : lesend.length === 0 ? (
          <p data-start-leer="" style={leerStil}>
            Gerade kein Buch offen
          </p>
        ) : elixier && brettbuecher.length === lesend.length ? null : (
          <ul style={lesekartenStil}>
            {fensterbuch ? (
              <li data-start-lesekarte={fensterbuch.id} style={fensterLesezeileStil} onClick={() => setAnsicht({ art: 'details', buch: fensterbuch })}>
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <p data-buchtitel="" {...stilRolle('buchtitel')} style={buchtitelStil}>
                    {fensterbuch.titel}
                  </p>
                  {autorText(fensterbuch) ? (
                    <p data-autor="" style={autorStil}>
                      {autorText(fensterbuch)}
                    </p>
                  ) : null}
                  <div onClick={(e) => e.stopPropagation()}>
                    <Fortschritt buch={fensterbuch} anordnung="zeile" onAktuelleSeite={() => fortschrittOeffnen(fensterbuch)} onBuchlaenge={() => fortschrittOeffnen(fensterbuch)} />
                  </div>
                </div>
                <button
                  type="button"
                  data-start-weiterlesen=""
                  onClick={(e) => {
                    e.stopPropagation();
                    fortschrittOeffnen(fensterbuch);
                  }}
                  style={weiterlesenStil}
                >
                  Weiterlesen
                </button>
              </li>
            ) : null}
            {lesend.filter((b) => b !== fensterbuch && !brettbuecher.includes(b)).map((b) => (
              <li key={b.id} data-start-lesekarte={b.id} {...stilRolle('karte')} style={lesekarteStil} onClick={() => setAnsicht({ art: 'details', buch: b })}>
                <div style={{ gridColumn: 1, gridRow: '1 / span 3' }}>
                  {frontcover[b.id] ? (
                    <img src={frontcover[b.id]} alt={b.titel} data-start-cover="" {...buchFormAttr(COVER_BREITE)} style={coverStil} />
                  ) : (
                    <CoverPlatzhalter breite={COVER_BREITE} hoehe={COVER_HOEHE} buchfarbe={b.buchfarbe} />
                  )}
                </div>
                <p data-buchtitel="" {...stilRolle('buchtitel')} style={{ ...buchtitelStil, ...rechts }}>
                  {b.titel}
                </p>
                {autorText(b) ? (
                  <p data-autor="" style={{ ...autorStil, ...rechts }}>
                    {autorText(b)}
                  </p>
                ) : null}
                {/* Fortschritt antippen öffnet das Menü hier auf der Startseite, nicht die Buchdetails (REQ-102). */}
                <div onClick={(e) => e.stopPropagation()} style={{ ...rechts, gridRow: 3 }}>
                  <Fortschritt buch={b} anordnung="zeile" onAktuelleSeite={() => fortschrittOeffnen(b)} onBuchlaenge={() => fortschrittOeffnen(b)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    ),
    wunschliste: () => (
      <section aria-label={WUNSCHLISTE_NAME} data-start-abschnitt="wunschliste" style={abschnittStil}>
        <div style={wunschKopfStil}>
          <h2 {...ueberschriftAttr} style={{ ...ueberschriftStil, margin: 0 }}>{WUNSCHLISTE_NAME}</h2>
          {wuensche.length > 0 ? (
            <button
              type="button"
              data-wunschliste-alle=""
              onClick={() => navigieren?.('buecher', { uebersicht: WUNSCHLISTE_FILTER_ID })}
              style={alleAnsehenStil}
            >
              Alle ansehen ›
            </button>
          ) : null}
        </div>
        {buecher === undefined ? null : wuensche.length === 0 ? (
          <p data-wunschliste-leer="" style={leerStil}>
            {WUNSCHLISTE_LEER}
          </p>
        ) : (
          <div style={fensterplatz || elixier ? { margin: `0 -${seitenRand}px` } : undefined}>
            <Fensterbank>
              <ul aria-label={WUNSCHLISTE_NAME} style={fensterplatz || elixier ? buchreiheStil : wunschReiheStil}>
                {wuensche.map((b) => (
                  <Bucheintrag key={b.id} buch={b} cover={frontcover[b.id] ?? b.cover} onAntippen={(x) => setAnsicht({ art: 'details', buch: x })} />
                ))}
              </ul>
            </Fensterbank>
          </div>
        )}
      </section>
    ),
    woche: () => (
      <section aria-label="Diese Woche" data-start-abschnitt="woche" style={abschnittStil}>
        <div
          role="button"
          tabIndex={0}
          aria-label="Diese Woche"
          data-start-woche=""
          onClick={() => void statistikOeffnen()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') void statistikOeffnen();
          }}
          {...stilRolle('karte')}
          style={wocheStil}
        >
          <div style={wocheKopfStil}>
            <h2 {...ueberschriftAttr} style={{ ...ueberschriftStil, margin: 0 }}>Diese Woche</h2>
            <span data-start-straehne={serieTage} style={straehneStil}>
              {fensterplatz ? (
                <>
                  {serieTage > 0 ? <span data-start-serientext="">{serieTage === 1 ? '1 Tag' : `${serieTage} Tage in Folge`}</span> : null}
                  <SerienKerze zustand={serieTage > 0 ? serieZustand(alle, heute) : 'inaktiv'} />
                </>
              ) : (
              <span style={{ display: 'block', width: '20px', height: '27px' }}>
                <span style={{ display: 'block', transform: 'scale(0.7)', transformOrigin: 'top left' }}>
                  <Flamme zahl={serieTage} zustand={serieZustand(alle, heute)} />
                </span>
              </span>
              )}
            </span>
          </div>
          <KalenderKarte kalender={kalender(alle, zeitraumFuer('woche', heute), heute)} art="woche" frontcover={frontcover} alsFenster />
        </div>
      </section>
    ),
    jahresziel: () => (
      <section aria-label="Jahresziel" data-start-abschnitt="jahresziel" style={abschnittStil}>
        <div
          role="button"
          tabIndex={0}
          aria-label="Jahresziel"
          data-start-jahresziel=""
          data-ziel={ziel ?? ''}
          onClick={kachelAntippen}
          onKeyDown={kachelTaste}
          {...stilRolle('karte')}
          style={kachelStil}
        >
          <span data-jahresziel-text="" style={{ ...jahreszielStil(ziel !== undefined), display: 'block' }}>
            {jahreszielText(beendeteImJahr(alle, jahr), ziel, jahr)}
          </span>
          {/* Im Stil „Elixier“ zeigt das Jahreselixier oben den Stand (REQ-205). */}
          {ziel !== undefined && !elixier ? (
            <span
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={ziel}
              aria-valuenow={beendet.length}
              data-jahresziel-linie=""
              data-anteil={jahreszielAnteil(beendet.length, ziel)}
              style={linieStil}
            >
              <span
                data-jahresziel-fuellung=""
                style={{
                  display: 'block',
                  width: `${jahreszielAnteil(beendet.length, ziel) * 100}%`,
                  height: '100%',
                  borderRadius: '2px',
                  backgroundColor: startFarbe('jahreszielLinie'),
                }}
              />
            </span>
          ) : null}
          {buecher !== undefined && regalSichtbar(ziel, beendet.length) ? (
            <div style={regalBereichStil}>
              <Regal
                buecher={regalBuecher(beendet, frontcover)}
                variante={variante}
                onBuch={regalBuchAntippen}
                leerHinweis={regalLeerHinweis(jahr)}
                kennung={{ 'data-start-regal': '' }}
              />
            </div>
          ) : null}
        </div>
      </section>
    ),
    bingo: () =>
      bingo.karten || bingo.ladefehler ? (
        <section aria-label="Bingo" data-start-abschnitt="bingo" data-ansicht={anpassung?.bingoAnsicht} style={abschnittStil}>
          <BingoStart
            bingo={bingo}
            ansicht={anpassung?.bingoAnsicht ?? 'kompakt'}
            buecher={alle}
            frontcover={frontcover}
            heute={heute}
            onOeffnen={(j) => setAnsicht({ art: 'bingo', jahr: j })}
            stil={kachelStil}
          />
        </section>
      ) : null,
    zitat: () =>
      zitatHeute ? (
        <section aria-label="Zitat des Tages" data-start-abschnitt="zitat" style={abschnittStil}>
          <button
            type="button"
            data-start-zitat={zitatHeute.id}
            onClick={() => {
              const b = alle.find((x) => x.id === zitatHeute.buchId);
              if (b) setAnsicht({ art: 'details', buch: b, reiter: 'notizbuch' });
            }}
            {...stilRolle('karte')}
            {...(elixier ? { 'data-pergament': '' } : {})}
            style={kachelStil}
          >
            <span data-zitat-titel="" style={{ ...ueberschriftStil, display: 'block' }}>Zitat des Tages</span>
            <span data-zitat-text="" style={zitatTextStil}>
              {zitatAnzeige(zitatHeute.text)}
            </span>
            <ZitatQuelle zitat={zitatHeute} buchtitel={alle.find((b) => b.id === zitatHeute.buchId)?.titel} />
          </button>
        </section>
      ) : zitatHeute === null ? (
        // Standard-Zitat ohne eigene Zitate (REQ-106, AK-1/AK-6): keine Schaltfläche, Antippen öffnet nichts.
        <section aria-label="Zitat des Tages" data-start-abschnitt="zitat" style={abschnittStil}>
          <div data-start-zitat="standard" data-standard-zitat="true" {...(elixier ? { 'data-pergament': '' } : {})} {...stilRolle('karte')} style={{ ...kachelStil, cursor: 'default' }}>
            <span data-zitat-titel="" style={{ ...ueberschriftStil, display: 'block' }}>Zitat des Tages</span>
            <span data-zitat-text="" style={zitatTextStil}>
              {zitatAnzeige(STANDARD_ZITAT.text)}
            </span>
            <ZitatQuelle
              zitat={{ id: 'standard', buchId: '', angelegtAm: '', text: STANDARD_ZITAT.text, sprecher: STANDARD_ZITAT.sprecher }}
              buchtitel={STANDARD_ZITAT.buchtitel}
            />
          </div>
        </section>
      ) : null,
  };
  return (
    <>
    <div data-startseite="" style={{ ...seiteStil, ...(fensterplatz || elixier ? { paddingTop: 0 } : {}), ...(ansicht3d && !backdrop ? { filter: UNSCHAERFE } : {}) }}>
      {fensterplatz ? (
        <StartFenster
          zeit={fensterplatz}
          datum={
            <>
              <span data-start-tag="">{datumKopfText(heute)}</span>
              {' · '}
              <span data-start-uhrzeit="">{uhrzeitText(heute)}</span>
            </>
          }
          gruss={name === undefined ? '' : grussText(heute, name ?? undefined)}
          grussAttribute={{ 'data-tageszeit': zeit }}
          buch={
            fensterbuch ? (
              <button
                type="button"
                aria-label={`${fensterbuch.titel} öffnen`}
                onClick={() => setAnsicht({ art: 'details', buch: fensterbuch })}
                style={{ display: 'block', width: '100%', padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
              >
                {frontcover[fensterbuch.id] ? (
                  <img src={frontcover[fensterbuch.id]} alt="" data-start-cover="" {...buchFormAttr(COVER_BREITE)} style={fensterCoverStil} />
                ) : (
                  <CoverPlatzhalter breite={COVER_BREITE} hoehe={COVER_HOEHE} buchfarbe={fensterbuch.buchfarbe} />
                )}
              </button>
            ) : undefined
          }
        />
      ) : elixier ? (
        <StartKopf
          datum={
            <>
              <span data-start-tag="">{datumKopfText(heute)}</span>
              {' · '}
              <span data-start-uhrzeit="">{uhrzeitText(heute)}</span>
            </>
          }
          gruss={name === undefined ? '' : grussText(heute, name ?? undefined)}
          grussAttribute={{ 'data-tageszeit': zeit }}
          jahr={buecher !== undefined && reihenfolge.includes('jahresziel') ? { gelesen: beendet.length, ziel, jahr, onAntippen: kachelAntippen } : undefined}
        />
      ) : (
      <header data-start-kopf="" style={kopfStil}>
        <p data-start-datum="" style={datumStil}>
          <span data-start-tag="">{datumKopfText(heute)}</span>
          {' · '}
          <span data-start-uhrzeit="">{uhrzeitText(heute)}</span>
        </p>
        <div style={grussZeileStil}>
          <h1 data-start-gruss="" data-tageszeit={zeit} {...ueberschriftAttr} {...stilRolle('seitentitel')} style={grussStil}>
            {name === undefined ? '' : grussText(heute, name ?? undefined)}
          </h1>
          <TageszeitIcon tageszeit={zeit} />
        </div>
      </header>
      )}

      {/* Bereiche in der Reihenfolge des Nutzers (REQ-178); vor dem Laden der Anpassung keine, damit nichts umspringt. */}
      {reihenfolge.map((id) => (
        <Fragment key={id}>{darstellungen[id]()}</Fragment>
      ))}

      {blattBuch && blatt?.art === 'buchlaenge' ? (
        <BlattBuchlaenge
          onSichern={(seitenanzahl) => {
            buchSpeichern({ ...blattBuch, seitenanzahl });
            setBlatt({ art: 'aktuelleSeite', buchId: blattBuch.id });
          }}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {blattBuch && blatt?.art === 'aktuelleSeite' && hatSeitenanzahl(blattBuch) ? (
        <BlattAktuelleSeite
          seitenanzahl={blattBuch.seitenanzahl!}
          startModus={modusVon(blattBuch)}
          startWert={gespeicherteEingabe(blattBuch)}
          heute={uhr()}
          sitzungstage={sitzungstage(blattBuch)}
          onSichern={(modus: Fortschrittsmodus, wert: number, tag: string) => {
            // „Gelesen am“ (REQ-149): Nachtrag außerhalb der Grenzen → nichts speichern, Menü bleibt offen.
            const ergebnis = fortschrittSichernAm(blattBuch, modus, wert, tag, uhr());
            if (!ergebnis.ok) return false;
            buchSpeichern(ergebnis.buch);
            setBlatt(null);
            return true;
          }}
          onLeeren={(tag: string) => {
            if (!istNachtrag(blattBuch, tag, uhr())) buchSpeichern(fortschrittEntfernen(blattBuch));
            setBlatt(null);
          }}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {blatt?.art === 'jahresziel' ? (
        <BlattFeld
          titel="Jahresziel"
          kennung="jahresziel"
          startWert={ziel !== undefined ? String(ziel) : ''}
          platzhalter="20"
          inputMode="numeric"
          maxLength={5}
          pruefen={jahreszielPruefen}
          onSichern={jahreszielSichern}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
    </div>
    {ansicht3d ? (
      <Ansicht3d
        buch={ansicht3d.buch}
        bilder={ansicht3d.bilder}
        onSchliessen={() => setAnsicht3d(null)}
        onBearbeiten={() => {
          const b = ansicht3d.buch;
          setAnsicht3d(null);
          setAnsicht({ art: 'details', buch: b, reiter: 'details', zurueck: 'start' });
        }}
      />
    ) : null}
    </>
  );
}
