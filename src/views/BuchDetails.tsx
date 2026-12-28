import { Messingschild } from '@/elixier/Messingschild';
import { DETAILS_UNTEN } from '@/elixier/Szenenkopf';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import AuswahlFenster from '@/auswahl/AuswahlFenster';
import { buecherAendern } from '@/auswahl/buecherAendern';
import Ansicht3d, { UNSCHAERFE, backdropUnterstuetzt } from '@/buchdetails/ansicht3d/Ansicht3d';
import { doppeltippErkennen, type Doppeltipp } from '@/buchdetails/doppeltipp';
import iconMehr from '@/assets/icons/icon-mehr.png';
import { ausgangsbild, zuschneiden } from '@/bild/bildverarbeitung';
import { standardBildquelle, type Bildquelle } from '@/bild/bildquelle';
import { standardCoverSuche, type CoverSuche } from '@/barcode/suche';
import CoverSuchfenster, { coverSuchtext } from '@/onlinesuche/CoverSuchfenster';
import type { Ecken } from '@/bild/entzerren';
import { figurenRepositoryFuer, standardBildspeicher, standardEinstellungRepository, standardListenRepository, standardRepository, standardZitatRepository } from '@/buecher/buchQuelle';
import Auswahlmenue, { type MenueAktion } from '@/buchdetails/Auswahlmenue';
import BlattAktuelleSeite from '@/buchdetails/BlattAktuelleSeite';
import BlattBuchlaenge from '@/buchdetails/BlattBuchlaenge';
import { BlattAutor, BlattBand, BlattBeendet, BlattErschienen, BlattHinzugefuegt, BlattIsbn, BlattTitel, BlattVerlag } from '@/buchdetails/BlattFeld';
import BlattPreis from '@/buchdetails/BlattPreis';
import BeendetAbfrage, { type BeendetSchritt } from '@/buchdetails/BeendetAbfrage';
import { bildAenderungEinreihen } from '@/buchdetails/bildWarteschlange';
import Buchdarstellung, { type Bilder } from '@/buchdetails/Buchdarstellung';
import Fortschritt from '@/buchdetails/Fortschritt';
import KameraAnsicht from '@/buchdetails/KameraAnsicht';
import Himmelskopf, { FENSTERBANK_HOEHE } from '@/fensterplatz/Himmelskopf';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import Statistik from '@/buchdetails/Statistik';
import Statuspille from '@/buchdetails/Statuspille';
import { kopfSchaltflaecheStil } from '@/buchdetails/stile';
import { bilderNeuZuschneiden, geaenderteBereiche, onlineCoverZuschneiden } from '@/buchdetails/automatischerZuschnitt';
import type { Buchseite } from '@/buchdetails/wenden';
import { KOPF_ICON, KOPF_SCHALTFLAECHE, RAND, SEITENANZEIGE_HOEHE, darstellungsMasse, seitenverhaeltnis } from '@/buchdetails/masse';
import BlattMasse from '@/buchdetails/BlattMasse';
import type { Buchtextfeld } from '@/buchdetails/reiter/Buchtext';
import Notizbuch from '@/buchdetails/reiter/Notizbuch';
import BlattBewertungskriterien from '@/buchdetails/reiter/BlattBewertungskriterien';
import ReiterBereich from '@/buchdetails/reiter/ReiterBereich';
import Reiterleiste from '@/buchdetails/reiter/Reiterleiste';
import { START_REITER, type ReiterId } from '@/buchdetails/reiter/rezension';
import FensterFormat from '@/buchdetails/reiter/FensterFormat';
import Schreibfenster from '@/buchdetails/reiter/Schreibfenster';
import Zuschnitt from '@/buchdetails/Zuschnitt';
import { buchLoeschen, loeschenRueckfrage } from '@/buchdetails/buchLoeschen';
import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import Icon from '@/components/Icon';
import { beendetAusText, eintragungsdatumAusText, erscheinungAusText, erschienenEingabeText, type Formatangaben, type Masse } from '@/domain/ausgabe';
import type { Zitat } from '@/domain/zitat';
import { autorSetzen, autorText as autorTextIn, hatAutor, STANDARD_AUTORFORMAT } from '@/domain/autor';
import { useAutorText, useDesign, useElixier, useFensterplatz } from '@/design/designwahl';
import type { KatalogArt } from '@/domain/katalog';
import { sagaZeileText, sagenDesBuches, type ListenArt } from '@/domain/listen';
import FigurenBereich from '@/figuren/FigurenBereich';
import FigurenFenster from '@/figuren/FigurenFenster';
import { useFiguren } from '@/figuren/useFiguren';
import { figurenAbgleichen } from '@/figuren/figurenSpeicher';
import BlattZuListe from '@/listen/BlattZuListe';
import { coverInGalerieSpeichern, standardGalerieSpeicher, type GalerieSpeicher } from '@/bild/galerie';
import { useListen } from '@/listen/gemeinsam';
import ListenNavigation, { type ListenZiel } from '@/listen/ListenNavigation';
import { bewertungAntippen, kriterienAuswahlSetzen, rezensionSichern, type KriterienAuswahl, type KriteriumId } from '@/domain/bewertung';
import { bandnummerSetzen, kalendertag, statusSetzen, type Buch, type Fortschrittsmodus, type LesestatusId } from '@/domain/buch';
import { anzeigeProzent, fortschrittEntfernen, fortschrittSichernAm, gespeicherteEingabe, hatSeitenanzahl, istNachtrag, modusVon, sitzungstage } from '@/domain/fortschritt';
import {
  BILDBEREICHE,
  type BookRepository,
  type Bildbereich,
  type Bildvorlage,
  type EinstellungRepository,
  type ImageStore,
  type ListenRepository,
  type ZitatRepository,
} from '@/storage';
import { externOeffnen, type ExternerBrowser } from '@/plattform/externerBrowser';
import { thaliaAdresse } from '@/domain/thalia';
import { ansicht3dFarbe, ansicht3dSchatten, buchdetailsFarbe, fortschrittFarbe, listenFarbe, textstufe, abstand, bildschirmrand, stilRolle } from '@/theme';

export interface BuchDetailsProps {
  buchId: string;
  /** Das Buch selbst, falls bereits geladen; sonst wird es über das Repository geladen. */
  buch?: Buch;
  /** Bildquelle (Kamera/Galerie); in Tests ersetzbar. */
  bildquelle?: Bildquelle;
  /** Bildspeicher (REQ-019); in Tests ersetzbar. */
  bildspeicher?: ImageStore;
  /** Buchspeicher für Status, Seitenanzahl und Fortschritt (REQ-022, REQ-024, REQ-025); ohne Angabe das Repository der App. */
  repository?: BookRepository;
  /** Aktuelle Zeit für Sitzungen und Streak (REQ-024, REQ-027); ohne Angabe die Systemzeit. In Tests ersetzbar. */
  jetzt?: () => Date;
  /** Listenspeicher (Sagas, Sammlungen, Bibliotheken, REQ-095); ohne Angabe der der App. In Tests ersetzbar. */
  listenRepository?: ListenRepository;
  /** Zitatspeicher (Reiter „Notizbuch“, REQ-105); ohne Angabe der der App. In Tests ersetzbar. */
  zitatRepository?: ZitatRepository;
  /**
   * Reiter beim Öffnen: ohne Angabe „Rezension“ (REQ-043, AK-3); über „Zitat des Tages“ „Notizbuch“ (REQ-106, AK-4).
   */
  startReiter?: ReiterId;
  /** Bereits geladene Zitate des Buches (z. B. von der Startseite), damit das Notizbuch sofort gefüllt ist. */
  zitateVorab?: Zitat[];
  /** Cover-Suche „Cover online suchen“ (REQ-118); ohne Angabe DNB + Open Library + Google Books. In Tests ersetzbar. */
  coverSuche?: CoverSuche;
  /** Galerie für „Cover in Galerie speichern“ (REQ-129); ohne Angabe die der Plattform. In Tests ersetzbar. */
  galerieSpeicher?: GalerieSpeicher;
  /** Speicher der Sprachauswahl (REQ-119); ohne Angabe der des DesignAnbieters bzw. flüchtig. In Tests ersetzbar. */
  einstellungRepository?: EinstellungRepository;
  /** Externer Browser für „Bei Thalia ansehen“ (REQ-161); ohne Angabe der des Geräts. In Tests ersetzbar. */
  externerBrowser?: ExternerBrowser;
  /** Zurück zur Seite „Bücher“. */
  onZurueck: () => void;
  /**
   * Das Buch wurde gelöscht (REQ-127): zur Seite, von der aus die Buchdetails geöffnet wurden, in aktuellem Stand.
   * Ohne Angabe `onZurueck` (alle Aufrufer laden beim Zurückkehren neu).
   */
  onGeloescht?: () => void;
}

/** Platzhalter an der Stelle der Autorzeile, wenn kein Autor gespeichert ist (REQ-094). */
export const AUTOR_PLATZHALTER = 'unbekannter Autor';

type Blatt =
  | 'kriterien'
  | 'buchlaenge'
  | 'aktuelleSeite'
  | 'rezension'
  | 'seiten'
  | 'format'
  | 'preis'
  | 'masse'
  | 'verlag'
  | 'band'
  | 'isbn'
  | 'hinzugefuegt'
  | 'beendet'
  | 'erschienen'
  | 'titel'
  | 'autor'
  | null;

const systemzeit = () => new Date();

/** Änderung an allen Büchern durch Umbenennen bzw. Löschen eines Eintrags (REQ-173). */
interface Umbau {
  aendern: (b: Buch) => Buch;
  /** Gespeichert; fehlgeschlagene Umbauten werden verworfen. */
  erledigt: boolean;
}

type Schritt =
  | { art: 'details' }
  | { art: 'kamera'; bereich: Bildbereich }
  | { art: 'zuschnitt'; bild: string; bereich: Bildbereich };

const ansichtStil: CSSProperties = {
  position: 'relative',
  paddingBottom: abstand('xl'),
};

// Kopfzeile (8 + 40) + Abstand (10) + Buch + Seitenanzeige (REQ-168) + 8 px: Oberkante des Auswahlmenüs
// (Referenzbild: direkt unter dem Buch).
const menueOben = (buchHoehe: number) => 8 + KOPF_SCHALTFLAECHE + 10 + buchHoehe + SEITENANZEIGE_HOEHE + 8;

// Buchtitel unter der Buchdarstellung (REQ-018): mittig, höchstens zwei Zeilen mit „…“.
const titelStil: CSSProperties = {
  margin: `${abstand('xl')} ${RAND}px 0`,
  ...textstufe('titel'),
  fontWeight: 700,
  lineHeight: 1.25,
  textAlign: 'center',
  overflowWrap: 'break-word',
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  color: buchdetailsFarbe('titel'),
};

// Autor unter dem Titel (REQ-028): eine Zeile mit „…“, kleiner als der Titel, Tertiär.
const autorStil: CSSProperties = {
  margin: `${abstand('xs')} ${RAND}px 0`,
  ...textstufe('meta'),
  fontStyle: 'italic',
  fontWeight: 400,
  lineHeight: 1.3,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  color: fortschrittFarbe('autor'),
};

// Titel und Autor sind antippbar (REQ-094); die Darstellung bleibt unverändert (REQ-018, REQ-028).
const antippbar: CSSProperties = { cursor: 'pointer', WebkitTapHighlightColor: 'transparent' };

// „Band 1 · The Empyrean“ direkt unter der Autorzeile (REQ-099): wie die Autorzeile, aufrecht.
const sagaZeileStil: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: `calc(100% - ${2 * RAND}px)`,
  margin: `${abstand('xs')} ${RAND}px 0`,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('meta'),
  lineHeight: 1.3,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  color: listenFarbe('sagaZeile'),
  ...antippbar,
};

/** So lange steht der Hinweis bei Hörbüchern (REQ-078), ms. Dauer prüft der CEO im Prototyp. */
export const HINWEIS_3D_MS = 2500;
export const HINWEIS_3D_TEXT = 'Diese Funktion ist noch nicht umgesetzt';

const hinweisStil: CSSProperties = {
  position: 'fixed',
  left: '50%',
  bottom: `calc(${abstand('xl')} * 3)`,
  zIndex: 70,
  transform: 'translateX(-50%)',
  maxWidth: `calc(100% - 2 * ${bildschirmrand})`,
  boxSizing: 'border-box',
  padding: `${abstand('s')} ${abstand('l')}`,
  borderRadius: '999px',
  backgroundColor: ansicht3dFarbe('hinweisFlaeche'),
  color: ansicht3dFarbe('hinweisSchrift'),
  boxShadow: ansicht3dSchatten,
  ...textstufe('text'),
  textAlign: 'center',
};

const pillenBereichStil: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  margin: `${bildschirmrand} ${RAND}px 0`,
};

/** Bilder aller Bereiche eines Buches aus dem Bildspeicher; ein nicht lesbares Bild fehlt, die übrigen bleiben. */
export async function ladeBilder(speicher: ImageStore, buchId: string): Promise<Bilder> {
  const werte = await Promise.all(BILDBEREICHE.map((b) => speicher.get(buchId, b).catch(() => undefined)));
  const bilder: Bilder = {};
  BILDBEREICHE.forEach((b, i) => {
    const w = werte[i];
    if (w) bilder[b] = w;
  });
  return bilder;
}

/** Fenster „Buchdetails“ (REQ-013 bis REQ-028) mit Reiterleiste, Reiter „Rezension“ (REQ-043 bis REQ-049) und „Details“ (REQ-051 bis REQ-059). */
export default function BuchDetails({
  buchId,
  buch: vorgegeben,
  bildquelle,
  bildspeicher,
  repository,
  jetzt = systemzeit,
  listenRepository,
  zitatRepository,
  startReiter = START_REITER,
  zitateVorab,
  coverSuche,
  galerieSpeicher,
  einstellungRepository,
  externerBrowser,
  onZurueck,
  onGeloescht,
}: BuchDetailsProps) {
  const autorText = useAutorText();
  const design = useDesign();
  const fensterplatz = useFensterplatz();
  const elixier = useElixier();
  const coverSucheAktiv = useMemo(() => coverSuche ?? standardCoverSuche(), [coverSuche]);
  // Fenster „Cover online suchen“ (REQ-118) mit der Vorbelegung beim Öffnen.
  const [coverSucheText, setCoverSucheText] = useState<string | null>(null);
  const zitatRepo = useMemo(() => zitatRepository ?? standardZitatRepository(), [zitatRepository]);
  const speicher = useMemo(() => bildspeicher ?? standardBildspeicher(), [bildspeicher]);
  const listenRepo = useMemo(() => listenRepository ?? standardListenRepository(), [listenRepository]);
  const { listen, zug, neuLaden: listenNeuLaden } = useListen(listenRepo);
  // Blatt „Zu einer … hinzufügen“ (REQ-096) bzw. flächendeckende Listen-Ansicht (REQ-097, REQ-098, REQ-099).
  const [listenBlatt, setListenBlatt] = useState<ListenArt | null>(null);
  const [listenZiel, setListenZiel] = useState<ListenZiel | null>(null);
  const [geladen, setGeladen] = useState<Buch | undefined>(undefined);
  // In den Buchdetails geänderter Stand (Status, Seitenanzahl, Fortschritt); hat Vorrang vor dem übergebenen Buch.
  const [geaendert, setGeaendert] = useState<Buch | undefined>(undefined);
  const basis = vorgegeben && vorgegeben.id === buchId ? vorgegeben : geladen;
  const buch = geaendert && geaendert.id === buchId ? geaendert : basis;
  const [blatt, setBlatt] = useState<Blatt>(null);
  // Auswahlfenster für Genres, Tropes bzw. Inhaltswarnungen (REQ-170).
  const [auswahl, setAuswahl] = useState<KatalogArt | null>(null);
  // Aktiver Reiter; beim Öffnen „Rezension“ (REQ-043, AK-3), über „Zitat des Tages“ „Notizbuch“ (REQ-106).
  const [reiter, setReiter] = useState<ReiterId>(startReiter);
  const ausstehend = useRef<Promise<void> | null>(null);
  // Laufende Umbenennungen bzw. Löschungen (REQ-173), bis die Anzeige sie übernommen hat.
  const umbauten = useRef<Umbau[]>([]);
  const wurzel = useRef<HTMLElement>(null);
  const scrollVorher = useRef(0);
  const [bilder, setBilder] = useState<Bilder>({});
  // Sichtbare Seite des Buches (REQ-168); beim Öffnen immer das Cover.
  const [seite, setSeite] = useState<Buchseite>('cover');
  const [menue, setMenue] = useState<Bildbereich | null>(null);
  const [schritt, setSchritt] = useState<Schritt>({ art: 'details' });
  const aktiv = useRef(true);
  const kameraErgebnis = useRef<((bild: string | null) => void) | null>(null);
  // 3D-Ansicht (REQ-074) und Hinweis bei Hörbüchern (REQ-078).
  const [ansicht3d, setAnsicht3d] = useState(false);
  const [hinweis3d, setHinweis3d] = useState(false);
  // Kurzer Hinweis nach „Cover in Galerie speichern“ (REQ-129).
  const [galerieHinweis, setGalerieHinweis] = useState<string | null>(null);
  const [backdrop] = useState(backdropUnterstuetzt);
  const doppeltipp = useRef<Doppeltipp | null>(null);
  const tippBereich = useRef<Bildbereich>('cover');
  const buchRef = useRef<Buch | undefined>(undefined);
  // Rückfrage „‚<Titel>‘ wirklich löschen?“ (REQ-127); nach dem Löschen wird nichts mehr gespeichert.
  const [loeschFrage, setLoeschFrage] = useState(false);
  const geloescht = useRef(false);
  // Abfrage „Beendet am“ nach dem Wechsel auf *gelesen* (REQ-167).
  const [beendetFrage, setBeendetFrage] = useState<BeendetSchritt | null>(null);

  // „Figuren & Orte“ (REQ-190 bis REQ-197); das Notizbuch verweist auf die Figuren.
  const einstellungen = useMemo(
    () => einstellungRepository ?? design.einstellungRepository ?? standardEinstellungRepository(),
    [einstellungRepository, design.einstellungRepository],
  );
  const figurenRepo = useMemo(() => figurenRepositoryFuer(listenRepo), [listenRepo]);
  const figurenSchluessel = useMemo(() => ({ reiter, zug }), [reiter, zug]);
  const figuren = useFiguren({
    buch,
    figuren: figurenRepo,
    listen: listenRepo,
    buecher: async () => {
      // Noch laufende Änderungen dieses Buches (Titel, Band) abwarten.
      await ausstehend.current;
      return repository ?? (await standardRepository());
    },
    zitate: zitatRepo,
    einstellungen,
    aktiv: listen !== undefined && (reiter === 'figuren' || reiter === 'notizbuch'),
    schluessel: figurenSchluessel,
  });

  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
      kameraErgebnis.current?.(null);
      doppeltipp.current?.abbrechen();
    };
  }, []);

  // Buchdetails beginnen immer oben, auch aus einer gescrollten Liste (REQ-013, AK-12).
  useLayoutEffect(() => {
    const bereich = wurzel.current?.closest('main');
    if (!bereich || bereich.scrollTop === 0) return;
    scrollVorher.current = bereich.scrollTop;
    bereich.scrollTop = 0;
  }, [buchId]);

  /** Beim Verlassen die Scrollposition der Liste wiederherstellen, aus der das Buch geöffnet wurde. */
  const zurueckZurListe = () => {
    const bereich = wurzel.current?.closest('main');
    const position = scrollVorher.current;
    onZurueck();
    if (bereich && position > 0) requestAnimationFrame(() => requestAnimationFrame(() => (bereich.scrollTop = position)));
  };

  // Übernommene Umbauten sind erledigt, sobald die Anzeige den neuen Stand hat.
  useEffect(() => {
    umbauten.current = umbauten.current.filter((u) => !u.erledigt);
  }, [geaendert]);

  useEffect(() => {
    if (!hinweis3d) return;
    const t = setTimeout(() => setHinweis3d(false), HINWEIS_3D_MS);
    return () => clearTimeout(t);
  }, [hinweis3d]);

  useEffect(() => {
    if (galerieHinweis === null) return;
    const t = setTimeout(() => setGalerieHinweis(null), HINWEIS_3D_MS);
    return () => clearTimeout(t);
  }, [galerieHinweis]);

  useEffect(() => {
    if (vorgegeben && vorgegeben.id === buchId) return;
    let laeuft = true;
    const repo = repository ? Promise.resolve(repository) : standardRepository();
    void repo.then((r) => r.get(buchId)).then((b) => {
      if (laeuft) setGeladen(b);
    }).catch((fehler: unknown) => console.warn('Buch konnte nicht geladen werden:', fehler));
    return () => {
      laeuft = false;
    };
  }, [buchId, vorgegeben, repository]);

  useEffect(() => {
    let laeuft = true;
    void ladeBilder(speicher, buchId).then((b) => {
      if (laeuft) setBilder(b);
    });
    return () => {
      laeuft = false;
    };
  }, [speicher, buchId]);

  /** Speichert das geänderte Buch über die Repository-Schnittstelle (ADR-0002); Speichervorgänge laufen nacheinander. */
  const speichern = (eingabe: Buch) => {
    if (geloescht.current) return;
    const alt = buch;
    // Die Änderung kann noch auf dem Stand vor einer Umbenennung bzw. Löschung beruhen (REQ-173, AK-9): bereits
    // gespeicherte Umbauten gleich nachziehen, noch laufende direkt vor dem Speichern.
    const offene = [...umbauten.current];
    const nachziehen = (b: Buch) => offene.reduce((x, u) => (u.erledigt ? u.aendern(x) : x), b);
    const neu = nachziehen(eingabe);
    setGeaendert(neu);
    const vorher = ausstehend.current ?? Promise.resolve();
    const lauf = vorher
      .then(async () => (repository ?? (await standardRepository())).save(nachziehen(neu)))
      .then(
        () => true,
        (fehler: unknown) => {
          console.warn('Buch konnte nicht gespeichert werden:', fehler);
          return false;
        },
      )
      // Format, Maße oder Seitenzahl geändert: gespeicherte Bilder neu zuschneiden (REQ-115, AK-4 bis AK-6),
      // nur nach erfolgreichem Speichern.
      .then(async (gespeichert) => {
        if (!gespeichert || !alt || geaenderteBereiche(alt, neu).length === 0) return;
        const neueBilder = await bilderNeuZuschneiden(speicher, buchId, alt, neu);
        if (aktiv.current && Object.keys(neueBilder).length > 0) setBilder((b) => ({ ...b, ...neueBilder }));
      })
      .catch((fehler: unknown) => console.warn('Bilder konnten nicht neu zugeschnitten werden:', fehler));
    ausstehend.current = lauf;
    void lauf.then(() => {
      if (ausstehend.current === lauf) ausstehend.current = null;
    });
  };

  /**
   * Umbenennen bzw. Löschen eines Eintrags in allen Büchern (REQ-173) als ein Schritt der Warteschlange: Vorher
   * eingereihte Änderungen dieses Buches sind dann gespeichert, spätere warten darauf.
   */
  const buecherUmbauen = async (aendern: (b: Buch) => Buch, abschluss: () => Promise<void>): Promise<void> => {
    const umbau: Umbau = { aendern, erledigt: false };
    umbauten.current.push(umbau);
    const arbeit = (ausstehend.current ?? Promise.resolve()).then(async () => {
      await buecherAendern(repository ?? (await standardRepository()), aendern, abschluss);
      umbau.erledigt = true;
      setGeaendert((stand) => {
        const b = stand?.id === buchId ? stand : buchRef.current;
        // Immer ein neues Objekt, damit der Effekt oben den Umbau abschließt.
        return b && { ...aendern(b) };
      });
    });
    const ruhig = arbeit.catch(() => {
      umbauten.current = umbauten.current.filter((u) => u !== umbau);
    });
    ausstehend.current = ruhig;
    void ruhig.then(() => {
      if (ausstehend.current === ruhig) ausstehend.current = null;
    });
    await arbeit;
  };

  /** Alle Bücher einschließlich der noch ausstehenden Änderungen dieses Buches. */
  const buecherLaden = async (): Promise<Buch[]> => {
    await ausstehend.current;
    return (repository ?? (await standardRepository())).list();
  };

  // Auswahl sichern (REQ-170 AK-4, REQ-174 AK-4): leere Auswahl entfernt die Angabe.
  const auswahlSichern = (art: KatalogArt, namen: string[], keineWarnungen: boolean) => {
    setAuswahl(null);
    if (!buch) return;
    speichern({
      ...(art === 'inhaltswarnungen' ? ohne(buch, art, 'keineWarnungen') : ohne(buch, art)),
      ...(namen.length > 0 ? { [art]: namen } : {}),
      ...(art === 'inhaltswarnungen' && keineWarnungen && namen.length === 0 ? { keineWarnungen: true as const } : {}),
    });
  };

  // Zurück erst, wenn alle Änderungen gespeichert sind: Die Buchlisten lesen danach neu (REQ-022, AK-7).
  const zurueck = () => {
    const lauf = ausstehend.current;
    if (!lauf) {
      zurueckZurListe();
      return;
    }
    void lauf.then(() => {
      if (aktiv.current) zurueckZurListe();
    });
  };

  const statusWaehlen = (status: LesestatusId) => {
    if (!buch || buch.status === status) return;
    // Der Status gilt sofort; ohne „Beendet am“ folgt beim Wechsel auf *gelesen* die Abfrage (REQ-167).
    speichern(statusSetzen(buch, status, jetzt()));
    if (status === 'gelesen' && buch.beendetAm === undefined) setBeendetFrage('heute');
  };

  // Antwort der Abfrage (REQ-167): baut auf dem aktuellen Stand mit dem neuen Status auf; ohne Datum nichts speichern.
  const beendetAntwort = (datum: string | undefined) => {
    setBeendetFrage(null);
    if (buch && datum !== undefined) speichern({ ...buch, beendetAm: datum });
  };

  // Herz bzw. Fortschritt antippen: ohne Seitenanzahl zuerst „Buchlänge“ (REQ-025), sonst „Aktuelle Seite“ (REQ-024).
  const fortschrittOeffnen = () => {
    if (!buch) return;
    setBlatt(hatSeitenanzahl(buch) ? 'aktuelleSeite' : 'buchlaenge');
  };

  /**
   * Bild ersetzen oder entfernen: nach ausstehenden Speichervorgängen dieser Ansicht und in der gemeinsamen
   * Warteschlange des Buches, damit kein Neuzuschnitt (REQ-169), auch aus einer anderen Ansicht, das neue Bild
   * überschreibt. „Zurück“ und „Löschen“ warten auch darauf. Das Einreihen erst nach `ausstehend` ist wichtig: Dort kann
   * ein Neuzuschnitt stecken, der selbst noch in die Warteschlange muss.
   */
  const bildAendern = async (aenderung: () => Promise<void>): Promise<void> => {
    const lauf = (ausstehend.current ?? Promise.resolve()).then(() =>
      geloescht.current ? undefined : bildAenderungEinreihen(speicher, buchId, aenderung),
    );
    const ruhig = lauf.catch(() => undefined);
    ausstehend.current = ruhig;
    void ruhig.then(() => {
      if (ausstehend.current === ruhig) ausstehend.current = null;
    });
    await lauf;
  };

  /** Gespeicherter Stand des Buches (Maße können in einer anderen Ansicht geändert worden sein), sonst der angezeigte. */
  const gespeicherterStand = async (): Promise<Buch | undefined> =>
    (await (repository ?? (await standardRepository())).get(buchId).catch(() => undefined)) ?? buchRef.current;

  // Cover und Rückseite (REQ-168): Einfachtipp öffnet nach der Wartezeit das Auswahlmenü, Doppeltipp die 3D-Ansicht (REQ-074) bzw. bei
  // Hörbüchern den Hinweis (REQ-078). Rücken und Schnitt öffnen das Auswahlmenü sofort (REQ-015).
  buchRef.current = buch;
  if (doppeltipp.current === null) {
    doppeltipp.current = doppeltippErkennen(
      () => {
        if (aktiv.current) setMenue(tippBereich.current);
      },
      () => {
        const b = buchRef.current;
        if (!aktiv.current || !b) return;
        if (b.format === 'hoerbuch') setHinweis3d(true);
        else setAnsicht3d(true);
      },
    );
  }
  const bereichAntippen = (bereich: Bildbereich) => {
    if (bereich === 'cover' || bereich === 'rueckseite') {
      tippBereich.current = bereich;
      doppeltipp.current?.tipp();
    } else setMenue(bereich);
  };
  // Seite wechseln (REQ-168): ein ausstehender Tipp auf die bisherige Seite verfällt.
  const seiteWechseln = (neu: Buchseite) => {
    doppeltipp.current?.abbrechen();
    setSeite(neu);
  };

  const buchlaengeSichern = (seitenanzahl: number) => {
    if (!buch) return;
    speichern({ ...buch, seitenanzahl });
    setBlatt('aktuelleSeite');
  };

  // „Gelesen am“ (REQ-149): heute wie bisher, früherer Tag mit 12:00 Uhr bzw. als Nachtrag zwischen Sitzungen.
  const fortschrittSpeichern = (modus: Fortschrittsmodus, wert: number, tag: string): boolean => {
    if (!buch) return true;
    const ergebnis = fortschrittSichernAm(buch, modus, wert, tag, jetzt());
    if (!ergebnis.ok) return false;
    speichern(ergebnis.buch);
    setBlatt(null);
    return true;
  };

  // Bewertung setzen bzw. zurücksetzen und sofort speichern (REQ-045).
  const bewerten = (kriterium: KriteriumId, n: number) => {
    if (!buch) return;
    speichern(bewertungAntippen(buch, kriterium, n));
  };

  // Kriterienauswahl des Buches speichern (REQ-164); Bewertungswerte bleiben unverändert.
  const kriterienSpeichern = (auswahl: KriterienAuswahl) => {
    setBlatt(null);
    if (!buch) return;
    speichern(kriterienAuswahlSetzen(buch, auswahl));
  };

  // Feld im Menü „Aktuelle Seite“ geleert: Fortschritt entfernen, keine Sitzung (REQ-024 AK-8, REQ-093 AK-7).
  // Bei einem Nachtrag zwischen Sitzungen speichert ein leeres Feld nichts (REQ-149, Auslegung).
  const fortschrittLeeren = (tag: string) => {
    if (!buch) return;
    if (!istNachtrag(buch, tag, jetzt())) speichern(fortschrittEntfernen(buch));
    setBlatt(null);
  };

  // Rezension sichern (REQ-049); leerer Text entfernt eine gespeicherte Rezension (REQ-093, AK-8).
  const rezensionSpeichern = (text: string) => {
    if (!buch) return;
    const neu = rezensionSichern(buch, text);
    if (neu) speichern(neu);
    setBlatt(null);
  };

  // „Worum geht es?“ bzw. „Klappentext“ sichern (REQ-176); ohne Text wird die Angabe entfernt.
  const buchtextSpeichern = (feld: Buchtextfeld, text: string | undefined) => {
    if (!buch || buch[feld] === text) return;
    speichern({ ...ohne(buch, feld), ...(text !== undefined ? { [feld]: text } : {}) });
  };

  // Seitenanzahl über die Zeile „Seiten“ ändern: kein Menü „Aktuelle Seite“ danach (REQ-057).
  const seitenSichern = (seitenanzahl: number) => {
    if (!buch) return;
    speichern({ ...buch, seitenanzahl });
    setBlatt(null);
  };

  // Fenster „Format“ sichern (REQ-058): nicht gewählte Angaben fehlen im Buch.
  const formatSpeichern = (a: Formatangaben) => {
    if (!buch) return;
    const neu: Buch = { ...buch };
    delete neu.format;
    delete neu.unterformat;
    delete neu.sonderausgabe;
    delete neu.exemplar;
    speichern({ ...neu, ...a });
    setBlatt(null);
  };

  /** Buch ohne die genannten Angaben (Leeren, REQ-093). */
  const ohne = (b: Buch, ...felder: (keyof Buch)[]): Buch => {
    const neu: Buch = { ...b };
    for (const f of felder) delete neu[f];
    return neu;
  };

  // Preis sichern (REQ-059); leer entfernt den Preis (REQ-093, AK-3).
  const preisSpeichern = (preisCent: number | undefined) => {
    if (!buch) return;
    speichern(preisCent === undefined ? ohne(buch, 'preisCent') : { ...buch, preisCent });
    setBlatt(null);
  };

  // Maße sichern (REQ-072): leeres Feld = kein Wert.
  const masseSpeichern = (m: Masse) => {
    if (!buch) return;
    const neu: Buch = { ...buch };
    delete neu.breiteMm;
    delete neu.hoeheMm;
    delete neu.dickeMm;
    speichern({ ...neu, ...m });
    setBlatt(null);
  };

  // Bandnummer sichern (REQ-112); leer entfernt sie. Saga-Zeilen und Feld „Band“ lesen denselben Wert.
  const bandSpeichern = (band: number | undefined) => {
    if (!buch) return;
    speichern(bandnummerSetzen(buch, band));
    setBlatt(null);
  };

  // Verlag sichern (REQ-063); leer entfernt den Verlag.
  const verlagSpeichern = (verlag: string) => {
    if (!buch) return;
    const neu: Buch = { ...buch };
    delete neu.verlag;
    speichern(verlag ? { ...neu, verlag } : neu);
    setBlatt(null);
  };

  // ISBN sichern (REQ-063); das Blatt lässt nur gültige ISBN durch, leer entfernt sie (REQ-093, AK-2).
  const isbnSpeichern = (isbn: string) => {
    if (!buch) return;
    speichern(isbn ? { ...buch, isbn } : ohne(buch, 'isbn'));
    setBlatt(null);
  };

  // Eintragungsdatum ändern (REQ-064); gleicher Tag behält den bisherigen Zeitpunkt; leer entfernt es (REQ-093, AK-5).
  const hinzugefuegtSpeichern = (datum: string) => {
    if (!buch) return;
    speichern(datum ? { ...buch, eingetragenAm: eintragungsdatumAusText(datum, buch.eingetragenAm) } : ohne(buch, 'eingetragenAm'));
    setBlatt(null);
  };

  // „Beendet am“ überschreiben (REQ-085); leer entfernt es, der Status bleibt (REQ-093, AK-6).
  const beendetSpeichern = (datum: string) => {
    if (!buch) return;
    speichern(datum ? { ...buch, beendetAm: beendetAusText(datum) } : ohne(buch, 'beendetAm'));
    setBlatt(null);
  };

  // „Erschienen“ (REQ-092): Datum oder Jahr ersetzt die bisherige Angabe vollständig, leer entfernt sie.
  const erschienenSpeichern = (text: string) => {
    if (!buch) return;
    speichern({ ...ohne(buch, 'erscheinungsdatum', 'erscheinungsjahr'), ...erscheinungAusText(text) });
    setBlatt(null);
  };

  // Titel (Pflicht) und Autor (leerbar) unter der Buchdarstellung ändern (REQ-094).
  const titelSpeichern = (titel: string) => {
    if (!buch) return;
    speichern({ ...buch, titel });
    setBlatt(null);
  };
  // Autor als Vor- und Nachname (REQ-156); beide leer entfernt den Autor.
  const autorSpeichern = (autor: { vorname: string; nachname: string }) => {
    if (!buch) return;
    speichern(autorSetzen(buch, autor));
    setBlatt(null);
  };

  // Zurück aus der Listen-Ansicht: Listen und Buch neu lesen (dort kann sich beides geändert haben).
  const listenAnsichtSchliessen = () => {
    setListenZiel(null);
    void listenNeuLaden();
    void (async () => {
      const lauf = ausstehend.current;
      if (lauf) await lauf;
      const b = await (repository ?? (await standardRepository())).get(buchId).catch(() => null);
      if (b && aktiv.current) setGeaendert(b);
      // In der Listen-Ansicht gelöscht (REQ-127): diese Buchdetails gibt es nicht mehr.
      if (b === undefined && aktiv.current) (onGeloescht ?? onZurueck)();
    })();
  };

  // „Löschen“ (REQ-127): erst ausstehende Änderungen abwarten, dann alles über die Repositories entfernen.
  const loeschen = async () => {
    if (geloescht.current) return;
    geloescht.current = true;
    setLoeschFrage(false);
    try {
      const lauf = ausstehend.current;
      if (lauf) await lauf;
      await buchLoeschen(buchId, {
        repository: repository ?? (await standardRepository()),
        bildspeicher: speicher,
        listenRepository: listenRepo,
        zitatRepository: zitatRepo,
      });
    } catch (fehler: unknown) {
      console.warn('Buch konnte nicht gelöscht werden:', fehler);
      geloescht.current = false;
      return;
    }
    if (aktiv.current) (onGeloescht ?? onZurueck)();
  };

  // Standard-Bildquelle: „Scannen“ zeigt die Kameraansicht der App und liefert deren Foto bzw. null (Zurück).
  const kameraAnzeigen = (bereich: Bildbereich) => () =>
    new Promise<string | null>((resolve) => {
      kameraErgebnis.current = resolve;
      setSchritt({ art: 'kamera', bereich });
    });
  const kameraBeenden = (bild: string | null) => {
    const r = kameraErgebnis.current;
    kameraErgebnis.current = null;
    if (bild === null) setSchritt({ art: 'details' });
    r?.(bild);
  };
  // Erst beim Antippen bestimmt (nicht beim Rendern), da die Kamera-Anzeige Refs nutzt.
  const quelle = (bereich: Bildbereich): Bildquelle => bildquelle ?? standardBildquelle(kameraAnzeigen(bereich));

  const bildHolen = async (bereich: Bildbereich, holen: () => Promise<string | null>) => {
    let bild: string | null = null;
    try {
      bild = await holen();
    } catch {
      bild = null;
    }
    if (!aktiv.current) return;
    // Abbruch oder kein Zugriff: Bereich bleibt unverändert (REQ-016, AK-2/AK-4/AK-6).
    setSchritt(bild ? { art: 'zuschnitt', bild, bereich } : { art: 'details' });
  };

  const aktion = async (a: MenueAktion) => {
    const bereich = menue;
    if (bereich === null) return;
    switch (a) {
      case 'scannen':
        setMenue(null);
        await bildHolen(bereich, () => quelle(bereich).scannen());
        return;
      case 'galerie':
        setMenue(null);
        await bildHolen(bereich, () => quelle(bereich).galerie());
        return;
      case 'online':
        // „Cover online suchen“ (REQ-118): nur im Bereich „Cover“; Vorbelegung ISBN, sonst Titel + Autor.
        setMenue(null);
        if (bereich === 'cover') setCoverSucheText(coverSuchtext(buch ? { ...buch, autor: autorTextIn(buch, STANDARD_AUTORFORMAT) } : {}));
        return;
      case 'thalia':
        // „Bei Thalia ansehen“ (REQ-161): Menü zu, Thalia-Suche im externen Browser; am Buch ändert sich nichts.
        setMenue(null);
        if (buch) void Promise.resolve((externerBrowser ?? externOeffnen)(thaliaAdresse(buch))).catch(() => undefined);
        return;
      case 'galerie-speichern': {
        // REQ-129: gespeichertes Frontcover in voller Auflösung; Buch und Cover bleiben unverändert.
        setMenue(null);
        if (bereich !== 'cover') return;
        const gespeichert = await speicher.get(buchId, 'cover').catch(() => undefined);
        const meldung = await coverInGalerieSpeichern(galerieSpeicher ?? standardGalerieSpeicher(), gespeichert ?? bilder.cover, buch?.titel);
        if (aktiv.current) setGalerieHinweis(meldung);
        return;
      }
      case 'entfernen':
        await bildAendern(() => speicher.remove(buchId, bereich));
        if (!aktiv.current) return;
        setBilder((alt) => {
          const neu = { ...alt };
          delete neu[bereich];
          return neu;
        });
        setMenue(null);
        return;
    }
  };

  // Online-Cover übernehmen (REQ-118, AK-8/AK-9): auf das Cover-Seitenverhältnis des Buches zuschneiden (REQ-115),
  // als Frontcover speichern (ersetzt ein vorhandenes); sonst bleibt das Buch unverändert.
  const onlineCoverUebernehmen = async (cover: string) => {
    setCoverSucheText(null);
    // Ausgangsbild ohne Eckpunkte mitspeichern (REQ-169).
    const vorlage: Bildvorlage = { bild: await ausgangsbild(cover) };
    let bild = cover;
    await bildAendern(async () => {
      bild = await onlineCoverZuschneiden(vorlage.bild, await gespeicherterStand());
      await speicher.put(buchId, 'cover', bild, vorlage);
    });
    if (!aktiv.current) return;
    setBilder((alt) => ({ ...alt, cover: bild }));
  };

  const zuschnittBestaetigen = async (bild: string, bereich: Bildbereich, ecken: Ecken) => {
    // Ausgangsbild und Eckpunkte mitspeichern (REQ-169).
    const vorlage: Bildvorlage = { bild: await ausgangsbild(bild), ecken };
    let ergebnis = vorlage.bild;
    await bildAendern(async () => {
      ergebnis = await zuschneiden(vorlage.bild, ecken, seitenverhaeltnis(bereich, await gespeicherterStand())).catch(() => vorlage.bild);
      await speicher.put(buchId, bereich, ergebnis, vorlage);
    });
    if (!aktiv.current) return;
    setBilder((alt) => ({ ...alt, [bereich]: ergebnis }));
    setSchritt({ art: 'details' });
  };

  if (schritt.art === 'kamera') {
    return <KameraAnsicht onFoto={(bild) => kameraBeenden(bild)} onZurueck={() => kameraBeenden(null)} />;
  }
  if (schritt.art === 'zuschnitt') {
    const { bild, bereich } = schritt;
    return (
      <Zuschnitt
        bild={bild}
        bereich={bereich}
        masse={buch}
        onBestaetigen={(ecken) => zuschnittBestaetigen(bild, bereich, ecken)}
        onZurueck={() => setSchritt({ art: 'details' })}
      />
    );
  }

  if (listenZiel !== null) {
    return (
      <ListenNavigation
        start={listenZiel}
        onZurueck={listenAnsichtSchliessen}
        repository={repository}
        listenRepository={listenRepo}
        bildspeicher={speicher}
        bildquelle={bildquelle}
        jetzt={jetzt}
      />
    );
  }

  const verwischt = ansicht3d && !backdrop;
  const sagen = buch ? sagenDesBuches(listen ?? [], zug, buch) : [];
  const kopfzeile = (
      <Kopfzeile
        onZurueck={zurueck}
        rechts={
          // Drei Punkte: vorerst ohne Funktion (REQ-013, AK-8).
          <button type="button" aria-label="Weitere Optionen" style={kopfSchaltflaecheStil}>
            <Icon datei="icon-mehr.png" url={iconMehr} farbe={buchdetailsFarbe('kopfzeilenSymbol')} groesse={KOPF_ICON} />
          </button>
        }
      />
  );

  const lesestand = (b: Buch) => (
    <Messingschild label={hatSeitenanzahl(b) ? `Seitenzahl aktualisieren, ${anzeigeProzent(b)} % gelesen` : 'Buchlänge festlegen'} attribute={{ 'data-lesestand': b.id }} onAntippen={fortschrittOeffnen}>
      {hatSeitenanzahl(b) ? `${anzeigeProzent(b)} %` : 'Seiten?'}
    </Messingschild>
  );

  return (
    <>
    <section ref={wurzel} aria-label="Buchdetails" style={verwischt ? { ...ansichtStil, filter: UNSCHAERFE } : ansichtStil}>
      {buch ? null : kopfzeile}
      {buch ? (
        <>
          <Buchdarstellung titel={buch.titel} bilder={bilder} masse={buch} buchfarbe={buch.buchfarbe} rueckseitentext={buch.worumGehtEs} onAntippen={bereichAntippen} seite={seite} onSeite={seiteWechseln}
            rahmen={(b) => (
              <Himmelskopf hoch schild={elixier ? lesestand(buch) : undefined}>
                {kopfzeile}
                {b}
              </Himmelskopf>
            )}
          />
          <h1 data-buchdetails-titel="" {...stilRolle('seitentitel', 'buchtitel')} onClick={() => setBlatt('titel')} style={{ ...titelStil, ...antippbar }}>
            {buch.titel}
          </h1>
          {/* Ohne Autor der Platzhalter „unbekannter Autor“ (kein gespeicherter Autor), antippbar zum Nachtragen (REQ-094). */}
          <p
            data-buchdetails-autor=""
            data-autor-platzhalter={hatAutor(buch) ? undefined : 'true'}
            onClick={() => setBlatt('autor')}
            style={{ ...autorStil, ...antippbar }}
          >
            {autorText(buch) ?? AUTOR_PLATZHALTER}
          </p>
          {sagen.map(({ liste, band }) => (
            <button
              key={liste.id}
              type="button"
              data-saga-zeile={liste.id}
              onClick={() => setListenZiel({ art: 'liste', listeId: liste.id })}
              style={sagaZeileStil}
            >
              {sagaZeileText(liste.name, band)}
            </button>
          ))}
          <div style={pillenBereichStil}>
            <Statuspille status={buch.status} onWaehlen={statusWaehlen} />
          </div>
          {/* Im Stil „Elixier“ hängt der Lesestand als Schild am Brett (REQ-208). */}
          {elixier ? null : <Fortschritt buch={buch} onAktuelleSeite={fortschrittOeffnen} onBuchlaenge={fortschrittOeffnen} />}
          <Statistik buch={buch} jetzt={jetzt()} />
          <Reiterleiste aktiv={reiter} onWaehlen={setReiter} />
          <ReiterBereich
            reiter={reiter}
            buch={buch}
            onBewertungAntippen={bewerten}
            onBewertungFilter={() => setBlatt('kriterien')}
            onSchreiben={() => setBlatt('rezension')}
            onSeiten={() => setBlatt('seiten')}
            onFormat={() => setBlatt('format')}
            onPreis={() => setBlatt('preis')}
            onMasse={() => setBlatt('masse')}
            onVerlag={() => setBlatt('verlag')}
            onIsbn={() => setBlatt('isbn')}
            onHinzugefuegt={() => setBlatt('hinzugefuegt')}
            onBeendet={() => setBlatt('beendet')}
            onErschienen={() => setBlatt('erschienen')}
            onBand={() => setBlatt('band')}
            onAuswahl={setAuswahl}
            listen={{
              listen: listen ?? [],
              zug,
              onPille: (art) => setListenBlatt(art),
              onZeile: (art) => setListenZiel({ art: 'uebersicht', listenArt: art, buchId: buch.id }),
            }}
            notizbuch={<Notizbuch buchId={buch.id} repository={zitatRepo} jetzt={jetzt} vorab={zitateVorab} texte={buch} onBuchtext={buchtextSpeichern} figuren={figuren} />}
            figuren={<FigurenBereich f={figuren} />}
            onLoeschen={() => setLoeschFrage(true)}
          />
        </>
      ) : null}
      {buch && blatt === 'buchlaenge' ? (
        <BlattBuchlaenge onSichern={buchlaengeSichern} onSchliessen={() => setBlatt(null)} />
      ) : null}
      {buch && blatt === 'aktuelleSeite' && hatSeitenanzahl(buch) ? (
        <BlattAktuelleSeite
          seitenanzahl={buch.seitenanzahl!}
          startModus={modusVon(buch)}
          startWert={gespeicherteEingabe(buch)}
          onSichern={fortschrittSpeichern}
          onLeeren={fortschrittLeeren}
          heute={jetzt()}
          sitzungstage={sitzungstage(buch)}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'kriterien' ? (
        <BlattBewertungskriterien auswahl={buch.kriterienAuswahl} onSpeichern={kriterienSpeichern} onSchliessen={() => setBlatt(null)} />
      ) : null}
      {buch && blatt === 'rezension' ? (
        <Schreibfenster
          titel={buch.titel}
          autor={autorText(buch)}
          sterne={buch.bewertungen?.sterne}
          rezension={buch.rezension}
          onSichern={rezensionSpeichern}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'seiten' ? (
        <BlattBuchlaenge
          startWert={buch.seitenanzahl}
          aktuelleSeite={buch.aktuelleSeite}
          onSichern={seitenSichern}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'format' ? (
        <FensterFormat
          start={{ format: buch.format, unterformat: buch.unterformat, sonderausgabe: buch.sonderausgabe, exemplar: buch.exemplar }}
          onSichern={formatSpeichern}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'preis' ? <BlattPreis preisCent={buch.preisCent} onSichern={preisSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'masse' ? <BlattMasse masse={buch} onSichern={masseSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'verlag' ? <BlattVerlag verlag={buch.verlag} onSichern={verlagSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'band' ? <BlattBand band={buch.bandnummer} onSichern={bandSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'isbn' ? <BlattIsbn isbn={buch.isbn} onSichern={isbnSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'hinzugefuegt' ? (
        <BlattHinzugefuegt
          eingetragenAm={buch.eingetragenAm}
          jetzt={jetzt}
          leerbar
          leerOhneDatum
          onSichern={hinzugefuegtSpeichern}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'erschienen' ? (
        <BlattErschienen erschienen={erschienenEingabeText(buch)} jetzt={jetzt} onSichern={erschienenSpeichern} onSchliessen={() => setBlatt(null)} />
      ) : null}
      {buch && blatt === 'titel' ? <BlattTitel titel={buch.titel} onSichern={titelSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && blatt === 'autor' ? <BlattAutor vorname={buch.vorname} nachname={buch.nachname} onSichern={autorSpeichern} onSchliessen={() => setBlatt(null)} /> : null}
      {buch && auswahl !== null ? (
        <AuswahlFenster
          key={auswahl}
          art={auswahl}
          buch={buch}
          einstellungen={einstellungen}
          buecherLaden={buecherLaden}
          buecherAendern={buecherUmbauen}
          onSichern={(namen, keineWarnungen) => auswahlSichern(auswahl, namen, keineWarnungen)}
          onSchliessen={() => setAuswahl(null)}
        />
      ) : null}
      {buch && listenBlatt !== null ? (
        <BlattZuListe
          art={listenBlatt}
          buch={buch}
          listen={listen ?? []}
          zug={zug}
          repository={listenRepo}
          onBandnummer={async (band) => {
            // Bandnummer gehört zum Buch (REQ-112); Speichern über die Buch-Repository-Schnittstelle.
            speichern(bandnummerSetzen(buch, band));
            await ausstehend.current;
          }}
          onGesichert={() => {
            setListenBlatt(null);
            // Figuren und Orte folgen den Sagas (REQ-190).
            void figurenAbgleichen({ figuren: figurenRepositoryFuer(listenRepo), listen: listenRepo, buecher: repository ?? standardRepository });
            void listenNeuLaden();
          }}
          onSchliessen={() => setListenBlatt(null)}
        />
      ) : null}
      {buch && blatt === 'beendet' ? (
        <BlattBeendet beendetAm={buch.beendetAm} jetzt={jetzt} onSichern={beendetSpeichern} onSchliessen={() => setBlatt(null)} />
      ) : null}
      {menue !== null ? (
        <Auswahlmenue
          oben={menueOben(darstellungsMasse(buch).hoehe) + (fensterplatz ? FENSTERBANK_HOEHE : elixier ? DETAILS_UNTEN : 0)}
          mitEntfernen={Boolean(bilder[menue])}
          mitOnline={menue === 'cover'}
          mitGalerieSpeichern={menue === 'cover' && Boolean(bilder.cover)}
          mitThalia
          onAktion={(a) => void aktion(a)}
          onSchliessen={() => setMenue(null)}
        />
      ) : null}
    </section>
    <FigurenFenster f={figuren} jetzt={jetzt} bildquelle={bildquelle} />
    {buch && ansicht3d ? (
      <Ansicht3d
        buch={buch}
        bilder={bilder}
        onSchliessen={() => setAnsicht3d(false)}
        onBearbeiten={() => {
          setAnsicht3d(false);
          setReiter('details');
        }}
      />
    ) : null}
    {buch && loeschFrage ? (
      <Rueckfragefenster name="Buch löschen" kennung="buch-loeschen" onSchliessen={() => setLoeschFrage(false)}>
        <p data-loeschen-text="" style={rueckfrageTextStil}>
          {loeschenRueckfrage(buch.titel)}
        </p>
        <button type="button" data-buch-loeschen-bestaetigen="" onClick={() => void loeschen()} style={hauptKnopfStil}>
          Löschen
        </button>
        <button type="button" data-buch-loeschen-abbrechen="" onClick={() => setLoeschFrage(false)} style={nebenKnopfStil}>
          Abbrechen
        </button>
      </Rueckfragefenster>
    ) : null}
    {buch && beendetFrage !== null ? (
      <BeendetAbfrage
        schritt={beendetFrage}
        jetzt={jetzt}
        onHeute={() => beendetAntwort(kalendertag(jetzt()))}
        onNein={() => setBeendetFrage('ungefaehr')}
        onDatum={beendetAntwort}
        onSchliessen={() => setBeendetFrage(null)}
      />
    ) : null}
    {hinweis3d ? (
      <p role="status" data-hinweis-3d="" style={hinweisStil}>
        {HINWEIS_3D_TEXT}
      </p>
    ) : null}
    {galerieHinweis !== null ? (
      <p role="status" data-hinweis-galerie="" style={hinweisStil}>
        {galerieHinweis}
      </p>
    ) : null}
    {coverSucheText !== null ? (
      <CoverSuchfenster
        suche={coverSucheAktiv}
        vorbelegung={coverSucheText}
        zusatz={{ titel: buch?.titel, autor: buch ? autorTextIn(buch, STANDARD_AUTORFORMAT) : undefined }}
        einstellungRepository={einstellungRepository}
        onZurueck={() => setCoverSucheText(null)}
        onWahl={(cover) => {
          void onlineCoverUebernehmen(cover).catch((fehler: unknown) => console.warn('Cover nicht gespeichert:', fehler));
        }}
      />
    ) : null}
    </>
  );
}
