import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { standardBildquelle, type Bildquelle } from '@/bild/bildquelle';
import Ansicht3d, { UNSCHAERFE, backdropUnterstuetzt } from '@/buchdetails/ansicht3d/Ansicht3d';
import type { Bilder } from '@/buchdetails/ansicht3d/modell';
import { bilderNeuZuschneiden, geaenderteBereiche } from '@/buchdetails/automatischerZuschnitt';
import type { ReiterId } from '@/buchdetails/reiter/rezension';
import { regalKoppeln, regalRepositoryFuer, standardBildspeicher, standardEinstellungRepository, standardListenRepository, standardRepository } from '@/buecher/buchQuelle';
import { RueckfragefensterOhneZurueck, hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import type { Buch } from '@/domain/buch';
import { buchfarbeSetzen, hexNormal, leereLieblingsplaetze, lieblingsplaetzeAlsText, lieblingsplaetzeAusText, lieblingsplatzSetzen, type Lieblingsplaetze } from '@/domain/buchfarbe';
import { thaliaAdresse } from '@/domain/thalia';
import { externOeffnen, type ExternerBrowser } from '@/plattform/externerBrowser';
import { istSammelbibliothek, listenDerArt, listenNamePruefen, neueListe, type Liste, type Zugehoerigkeit } from '@/domain/listen';
import { aufListeBeschraenken, kopfschriftVon, regalKopie, standardRegal, type Lage, type Regal, type RegalObjekt } from '@/domain/regal';
import type { MenuePunktId } from '@/navigation/menu';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { Brett, Winkel } from '@/regal/Regal';
import HintergrundZuschnitt from '@/profil/HintergrundZuschnitt';
import { bildschirmVerhaeltnis } from '@/profil/hintergrundbild';
import { type BookRepository, type EinstellungRepository, type ImageStore, type ListenRepository, type RegalRepository, type ZitatRepository } from '@/storage';
import { abstand, ansicht3dFarbe, bibliothekFarbe, farbdesigns, rubrikVariable, bibliothekFesteFarbe, regalSchatten, schrift, schriftgroesse, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';
import BuchDetails, { ladeBilder } from '@/views/BuchDetails';
import AussehenAnsicht, { type AussehenEntwurf } from './AussehenAnsicht';
import { WAND_EIGENES_BILD, brettEintrag, regalFuerNeueBibliothek, wandEintrag, wandEintragFuer } from './aussehen';
import Himmelwand from '@/fensterplatz/Himmelwand';
import { SAMMEL_LEUCHTEN_MS, sammelbibliothekEinrichten, sammelNeuLeeren, sammelNeuLesen } from './sammelbibliothek';
import Bearbeitungsleiste, { panelStil, pille, type LeistenReiter } from './Bearbeitungsleiste';
import { ghostKarteStil, ghostKnopfStil, gruppenTitelStil, karteStil, navBeschriftungStil, navKnopfStil, primaerPilleStil, sekundaerMarkeStil, suchfeldStil } from './bausteine';
import { Marke } from '@/profil/FensterDesign';
import {
  EINRAEUMEN_TIPP,
  SORTIERUNGEN,
  ZWEITE_KRITERIEN,
  einraeumen as einraeumenLogik,
  einraeumenHinweis,
  sortieren,
  sortierDatenQuelle,
  zusammenschieben,
  type Sortierung,
  type ZweitesKriterium,
} from './einraeumen';
import { cssFarbeZuHex, farbeAusBild, farbrolleAufloesen } from './farbe';
import { useDesign, useElixier, useFensterplatz } from '@/design/designwahl';
import Buecherauswahl, { neuerAuswahlZustand, type AuswahlZustand } from './Buecherauswahl';
import { buchMitMass, masseAusBuechern, masseGleich, masseWieVorher } from './buchMasse';
import {
  AUTOSCROLL_RAND_DP,
  AUTOSCROLL_SCHRITT_PX,
  AUTOSCROLL_TAKT_MS,
  BRETTABSTAND_MAX_CM,
  BRETTABSTAND_MIN_CM,
  BRETTABSTAND_SCHRITT_CM,
  BRETT_DICKE_DP,
  BRETT_RAND_DP,
  HALTEDAUER_MS,
  HINWEISE,
  HINWEIS_MS,
  MASSSTAB_DP_JE_CM,
  NEUE_BIBLIOTHEK,
  TIPP_TOLERANZ_PX,
  VERWERFEN_FRAGE,
  ZIELPUNKT_VERSATZ_DP,
  brettbreiteCm,
  buecherAnzahlText,
  cmText,
  luftspaltCm,
  type HinweisSchluessel,
} from './konstanten';
import {
  ausRegalNehmen,
  automatischPlatzieren,
  brettabstandSetzen,
  brettBenennen,
  brettEinfuegen,
  brettEntfernbar,
  brettEntfernen,
  brettHinzufuegen,
  brettSperren,
  brettVerschieben,
  fixierenUmschalten,
  geometrie,
  greifenPruefen,
  herausnehmen,
  imStapel,
  lageWechseln,
  leereEntfernbar,
  massePruefenOhneVerschieben,
  regalBereinigen,
  leereEntfernen,
  linealFeld,
  listenGleich,
  mindestBrettabstand,
  pruefen,
  regaleGleich,
  stapelPosition,
  stapelUmsortieren,
  stapelVon,
  zielPlanen,
  type Ergebnis,
  type Gegriffen,
  type LinealAchse,
  type RegalKontext,
  type StapelModus,
} from './logik';
import RegalBuchFlaeche from './RegalBuchFlaeche';
import { Ceo, Linie, type LinienSymbol } from './Symbole';

/** Prüft beim Antippen eines Menüpunkts, ob die Bibliothek ihn freigibt (REQ-134 AK-8). `false` = abgefangen. */
export type NavigationsWaechter = (ziel: MenuePunktId) => boolean;

export interface BibliothekRegalProps {
  navigieren?: (id: MenuePunktId) => void;
  /** Registriert den Wächter für die Hauptnavigation (App); `null` hebt ihn auf. */
  navigationAbfangen?: (w: NavigationsWaechter | null) => void;
  repository?: BookRepository;
  listenRepository?: ListenRepository;
  /** Regalspeicher; wird mit dem Listenspeicher gekoppelt (REQ-132). */
  regalRepository?: RegalRepository;
  bildspeicher?: ImageStore;
  einstellungRepository?: EinstellungRepository;
  zitatRepository?: ZitatRepository;
  bildquelle?: Bildquelle;
  jetzt?: () => Date;
  /** Externer Browser für „Bei Thalia ansehen“ (REQ-161); ohne Angabe der des Geräts. In Tests ersetzbar. */
  externerBrowser?: ExternerBrowser;
  /** Vorherrschende Farbe eines Bildes für „Nach Farbe“ (REQ-145); Standard: Canvas-Auswertung. In Tests ersetzbar. */
  farbanalyse?: (bildUrl: string) => Promise<string | undefined>;
  /** Zufallsquelle für „Überrasch mich“ (REQ-145), Werte in [0, 1). In Tests ersetzbar. */
  zufall?: () => number;
}

export type Werkzeug = 'hand' | 'funkeln' | 'blatt' | 'palette' | 'bretter';
export const WERKZEUGE: readonly { id: Werkzeug; text: string; icon: LinienSymbol }[] = [
  { id: 'hand', text: 'Verschieben', icon: 'hand' },
  { id: 'funkeln', text: 'Einräumen', icon: 'funkeln' },
  { id: 'blatt', text: 'Deko', icon: 'blatt' },
  { id: 'palette', text: 'Aussehen', icon: 'palette' },
  { id: 'bretter', text: 'Bretter', icon: 'bretter' },
];
export const EDITOR_TIPP = 'Halte gedrückt, um ein Buch zu verschieben · tippe auf etwas, um es zu bearbeiten';

interface Entwurf {
  regal: Regal;
  liste: string[];
  /**
   * Buchfarben im Entwurf (REQ-163): Buch-ID → gesetzte Farbe „#RRGGBB“ bzw. `null` = auf „Standard“ zurückgesetzt.
   * Gespeichert wird erst mit „Fertig“; „✕“ und „Verwerfen“ setzen zurück.
   */
  farben: Record<string, string | null>;
}

interface Auswahl {
  objektId: string;
  vorher: Entwurf;
  reiter: LeistenReiter;
  /** „Buch | Stapel“ (REQ-141); beim Auswählen „Buch“. */
  modus: StapelModus;
  /** Lineal ↕ / ↔ (REQ-142). */
  achse: LinealAchse;
  /** Buch beim Auswählen: Maße für „✕“ und für den Bildzuschnitt beim Sichern (REQ-142, REQ-115). */
  buchVorher?: Buch;
}

interface Editor extends Entwurf {
  werkzeug: Werkzeug;
  auswahl: Auswahl | null;
  /** Brett, dessen Name gerade bearbeitet wird (REQ-144). */
  benennen: string | null;
  /** Buch-IDs mit Leuchtrahmen (REQ-137). */
  neu: string[];
  blatt: AuswahlZustand | null;
  blattVersteckt: boolean;
  rueckfrage: { ziel?: MenuePunktId } | null;
  /** Werkzeug „Funkeln“ (REQ-145): Bereich und „Dann nach …“. */
  einraeumen: { bereich: 'alle' | 'brett'; brettId: string | null; zweites: ZweitesKriterium };
  /** Offene Ansicht „Aussehen“ (REQ-147) mit der gerade gewählten, noch nicht gesicherten Wahl. */
  aussehen: AussehenEntwurf | null;
  /** Im Editor neu gewähltes eigenes Bild (REQ-147): erst bei „Fertig“ im Bildspeicher abgelegt. */
  wandBildNeu: { id: string; url: string } | null;
}

interface Daten {
  buecher: Buch[];
  listen: Liste[];
  zug: Zugehoerigkeit[];
  aktuelleId: string;
  regal: Regal;
}

interface Ziehen {
  quelle: 'regal' | 'blatt';
  gegriffen: Gegriffen;
  basis: Regal;
  px: number;
  py: number;
  /** null = kein Zielplatz (Kopf, Header-Brett, „+“-Brett). */
  ziel: Ergebnis | null;
}

const ZULETZT = 'bibliothekZuletzt' as const;
const LIEBLINGSPLAETZE_SCHLUESSEL = 'buchfarbeLieblingsplaetze' as const;

/** Bücher, deren Buchfarbe sich im Entwurf geändert hat, mit der neuen Farbe (REQ-163). */
function farbenGeaendert(farben: Readonly<Record<string, string | null>>, buecher: readonly Buch[]): Buch[] {
  const geaendert: Buch[] = [];
  for (const b of buecher) {
    if (!(b.id in farben)) continue;
    const neu = farben[b.id] ?? undefined;
    if (b.buchfarbe !== neu) geaendert.push(buchfarbeSetzen(b, neu));
  }
  return geaendert;
}

/** Freier Name „Neue Bibliothek“, „Neue Bibliothek 2“, … (REQ-133, Auslegung). */
export function freierName(vorhanden: readonly string[], basis: string = NEUE_BIBLIOTHEK): string {
  const belegt = new Set(vorhanden.map((n) => n.trim().toLowerCase()));
  if (!belegt.has(basis.toLowerCase())) return basis;
  for (let i = 2; ; i++) if (!belegt.has(`${basis} ${i}`.toLowerCase())) return `${basis} ${i}`;
}

const rundKnopf: CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: '50%',
  border: 0,
  background: 'transparent',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  padding: 0,
  WebkitTapHighlightColor: 'transparent',
};

/** Zurück-Taste im Editor (REQ-134 AK-7): eigener Eintrag, solange der Editor offen ist. */
function EditorZurueck({ beiZurueck }: { beiZurueck: () => boolean }) {
  const verlassen = useZurueckTaste(beiZurueck);
  const ref = useRef(verlassen);
  ref.current = verlassen;
  useEffect(() => () => ref.current(), []);
  return null;
}

/**
 * Reiter „Bibliothek“ (REQ-131 bis REQ-139): Ausstellungsregal der aktuellen Bibliothek mit normaler Ansicht und
 * Editor-Modus. Speicherzugriff nur über die Repository-Schnittstellen (ADR-0002); die Logik liegt in ./logik.ts.
 */
export default function BibliothekRegal(props: BibliothekRegalProps) {
  const { navigieren, navigationAbfangen, repository, listenRepository, regalRepository, bildspeicher, einstellungRepository, zitatRepository, bildquelle, jetzt, farbanalyse, zufall, externerBrowser } = props;
  const listenRepo = useMemo(() => listenRepository ?? standardListenRepository(), [listenRepository]);
  const regalRepo = useMemo(() => {
    if (regalRepository) {
      regalKoppeln(listenRepo, regalRepository);
      return regalRepository;
    }
    return regalRepositoryFuer(listenRepo);
  }, [listenRepo, regalRepository]);
  const speicher = useMemo(() => bildspeicher ?? standardBildspeicher(), [bildspeicher]);
  const einstellungen = useMemo(() => einstellungRepository ?? standardEinstellungRepository(), [einstellungRepository]);
  const buchRepo = useCallback(async () => repository ?? (await standardRepository()), [repository]);

  const [daten, setDaten] = useState<Daten | undefined>(undefined);
  // Ausstehende Speicherungen von Buchmaßen (Lineal, REQ-142); Laden wartet darauf.
  const speicherKette = useRef<Promise<void>>(Promise.resolve());
  const datenRef = useRef(daten);
  datenRef.current = daten;
  const [stand, setStand] = useState(0);
  const gewuenscht = useRef<string | undefined>(undefined);
  const [bilder, setBilder] = useState<Record<string, Bilder>>({});
  const [cover, setCover] = useState<Record<string, string | undefined>>({});
  const [breiteDp, setBreiteDp] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 412));
  const breiteRef = useRef(breiteDp);
  breiteRef.current = breiteDp;
  const [ed, setEdState] = useState<Editor | null>(null);
  const edRef = useRef<Editor | null>(null);
  const setEd = useCallback((f: Editor | null | ((e: Editor) => Editor | null)) => {
    const neu = typeof f === 'function' ? (edRef.current ? f(edRef.current) : null) : f;
    edRef.current = neu;
    setEdState(neu);
  }, []);
  const [ziehen, setZiehenState] = useState<Ziehen | null>(null);
  const ziehenRef = useRef<Ziehen | null>(null);
  const setZiehen = (z: Ziehen | null) => {
    ziehenRef.current = z;
    setZiehenState(z);
  };
  const [hinweis, setHinweis] = useState<{ text: string; nr: number } | null>(null);
  const [menuOffen, setMenuOffen] = useState(false);
  const [umbenennen, setUmbenennen] = useState<{ id: string; name: string } | null>(null);
  const [ansicht, setAnsicht] = useState<{ art: 'regal' } | { art: 'details'; buch: Buch; reiter?: ReiterId }>({ art: 'regal' });
  const [ansicht3d, setAnsicht3d] = useState<{ buch: Buch; bilder: Bilder } | null>(null);
  const [backdrop] = useState(backdropUnterstuetzt);
  const [scrollZu, setScrollZu] = useState<string | null>(null);
  /** Kurz leuchtende neue Bücher der Sammelbibliothek in der normalen Ansicht (REQ-162). */
  const [leuchten, setLeuchten] = useState<string[]>([]);
  const leuchtenAn = leuchten.length > 0;
  useEffect(() => {
    if (!leuchtenAn) return;
    const t = setTimeout(() => setLeuchten([]), SAMMEL_LEUCHTEN_MS);
    return () => clearTimeout(t);
  }, [leuchtenAn]);
  const wurzelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // ---------- Laden ----------
  useEffect(() => {
    let aktiv = true;
    void (async () => {
      try {
        await speicherKette.current;
        const repo = await buchRepo();
        // Es gibt immer die Sammelbibliothek (REQ-162); „Meine Bibliothek“ wird nicht mehr angelegt (REQ-131).
        await sammelbibliothekEinrichten({ buecher: repo, listen: listenRepo, regale: regalRepo, einstellungen, brettbreiteCm: brettbreiteCm(breiteRef.current) });
        const [buecher, listen, zug] = await Promise.all([repo.list(), listenRepo.listen(), listenRepo.zugehoerigkeiten()]);
        const bibs = listenDerArt(listen, 'bibliothek');
        const zuletzt = gewuenscht.current ?? (await einstellungen.lesen(ZULETZT).catch(() => undefined));
        // Ohne gemerkte Wahl: wie bisher die erste Bibliothek A–Z; die Sammelbibliothek nur, wenn es keine andere gibt
        // (Neuinstallation zeigt sie, bestehende Installationen zeigen weiter ihre Bibliothek, REQ-162 Auslegung).
        const id = bibs.find((b) => b.id === zuletzt)?.id ?? (bibs.find((b) => !istSammelbibliothek(b)) ?? bibs[0]).id;
        const vorhanden = new Set(buecher.map((b) => b.id));
        const inListe = new Set(zug.filter((z) => z.listeId === id && vorhanden.has(z.buchId)).map((z) => z.buchId));
        const gespeichert = await regalRepo.regal(id);
        // Bestehende Bibliothek ohne Regal (vor Teil C angelegt): fester Grundwert „Helles Holz“/„Schlicht“,
        // nicht der Profil-Standard; der gilt nur beim Anlegen (REQ-147 AK-10, REQ-148).
        const regal = gespeichert ?? standardRegal(id);
        // Nicht mehr in der Liste → nicht im Regal; danach Nachrutschen nach Entfernen im Speicher (REQ-140).
        const gefiltert = aufListeBeschraenken(regal, inListe);
        const bereinigt = regalBereinigen(gefiltert, { brettbreiteCm: brettbreiteCm(breiteRef.current), masse: masseAusBuechern(buecher) });
        if (!gespeichert || bereinigt !== gefiltert || gefiltert.objekte.length !== regal.objekte.length) await regalRepo.regalSpeichern(bereinigt);
        if (aktiv) setDaten({ buecher, listen, zug, aktuelleId: id, regal: bereinigt });
        // Neue Bücher der Sammelbibliothek leuchten beim nächsten Anzeigen kurz (REQ-162); danach nicht mehr.
        if (aktiv && istSammelbibliothek(listen.find((l) => l.id === id))) {
          const ausgestellt = new Set(bereinigt.objekte.map((o) => o.buchId));
          const neu = (await sammelNeuLesen(einstellungen)).filter((b) => ausgestellt.has(b));
          await sammelNeuLeeren(einstellungen).catch(() => undefined);
          if (aktiv && neu.length > 0) {
            setLeuchten(neu);
            setScrollZu(neu[neu.length - 1]);
          }
        }
      } catch (fehler) {
        console.warn('Bibliothek konnte nicht geladen werden:', fehler);
      }
    })();
    return () => {
      aktiv = false;
    };
  }, [buchRepo, listenRepo, regalRepo, einstellungen, stand]);
  const neuLaden = () => setStand((n) => n + 1);

  // ---------- Breite ----------
  useLayoutEffect(() => {
    const messen = () => {
      const w = wurzelRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || 412;
      setBreiteDp((alt) => (Math.abs(alt - w) < 0.5 ? alt : w));
    };
    messen();
    window.addEventListener('resize', messen);
    const ro = typeof ResizeObserver !== 'undefined' && wurzelRef.current ? new ResizeObserver(messen) : null;
    if (ro && wurzelRef.current) ro.observe(wurzelRef.current);
    return () => {
      window.removeEventListener('resize', messen);
      ro?.disconnect();
    };
  }, [ansicht.art]);

  const masse = useMemo(() => masseAusBuechern(daten?.buecher ?? []), [daten?.buecher]);
  const ctx: RegalKontext = useMemo(() => ({ brettbreiteCm: brettbreiteCm(breiteDp), masse }), [breiteDp, masse]);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const buchNachId = useMemo(() => new Map((daten?.buecher ?? []).map((b) => [b.id, b])), [daten?.buecher]);
  const gespeicherteListe = useMemo(() => {
    if (!daten) return [] as string[];
    return daten.zug.filter((z) => z.listeId === daten.aktuelleId && buchNachId.has(z.buchId)).map((z) => z.buchId);
  }, [daten, buchNachId]);
  const bibliotheken = useMemo(() => listenDerArt(daten?.listen ?? [], 'bibliothek'), [daten?.listen]);
  const aktuelle = bibliotheken.find((b) => b.id === daten?.aktuelleId);

  // ---------- Buchfarbe (REQ-163) ----------
  /** Wirksame Buchfarbe: im Editor die des Entwurfs, sonst die gespeicherte; `undefined` = „Standard“. */
  const farbeVon = (buchId: string): string | undefined => {
    const e = ed;
    if (e && buchId in e.farben) return e.farben[buchId] ?? undefined;
    return buchNachId.get(buchId)?.buchfarbe;
  };
  const [plaetze, setPlaetze] = useState<Lieblingsplaetze>(leereLieblingsplaetze);
  useEffect(() => {
    let aktiv = true;
    void einstellungen
      .lesen(LIEBLINGSPLAETZE_SCHLUESSEL)
      .catch(() => undefined)
      .then((t) => {
        if (aktiv) setPlaetze(lieblingsplaetzeAusText(t));
      });
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  /** Lieblingsplätze sofort dauerhaft speichern, unabhängig von „Sichern“, „✕“ und „Fertig“ (REQ-163, Auslegung). */
  const plaetzeSpeichern = (neu: Lieblingsplaetze) => {
    setPlaetze(neu);
    void einstellungen.speichern(LIEBLINGSPLAETZE_SCHLUESSEL, lieblingsplaetzeAlsText(neu)).catch((f: unknown) => console.warn('Lieblingsplätze nicht gespeichert:', f));
  };
  const { farbdesign } = useDesign();
  const fensterplatz = useFensterplatz();
  const elixier = useElixier();
  /** Wert der Standardfarbe im Regal („Primär“ des aktiven Farbdesigns) als „#RRGGBB“. */
  const standardHex = (): string => {
    const el = wurzelRef.current;
    const css = el && typeof getComputedStyle !== 'undefined' ? cssFarbeZuHex(getComputedStyle(el).getPropertyValue(rubrikVariable('primaer'))) : undefined;
    return hexNormal(css) ?? hexNormal(farbdesigns[farbdesign]?.werte.primaer) ?? farbdesigns.klassisch.werte.primaer;
  };
  const ausgewaehltesBuch = (e: Editor | null): string | undefined => (e?.auswahl ? e.regal.objekte.find((o) => o.id === e.auswahl!.objektId)?.buchId : undefined);
  const farbeSetzen = (farbe: string | null) => {
    setEd((e) => {
      const id = ausgewaehltesBuch(e);
      return id ? { ...e, farben: { ...e.farben, [id]: farbe } } : e;
    });
  };
  const aktuelleFarbe = (): string => {
    const id = ausgewaehltesBuch(edRef.current);
    return (id ? farbeVon(id) : undefined) ?? standardHex();
  };
  const platzTippen = (i: number) => {
    const f = plaetze[i];
    if (f) farbeSetzen(f);
    else plaetzeSpeichern(lieblingsplatzSetzen(plaetze, i, aktuelleFarbe()));
  };
  const platzHalten = (i: number) => plaetzeSpeichern(lieblingsplatzSetzen(plaetze, i, aktuelleFarbe()));
  const thaliaOeffnen = () => {
    const b = buchNachId.get(ausgewaehltesBuch(edRef.current) ?? '');
    if (b) void Promise.resolve((externerBrowser ?? externOeffnen)(thaliaAdresse(b))).catch(() => undefined);
  };

  // Beim Einfügen in einen Stapel weicht nichts aus: Vorschau = Ausgangslage plus Einfügelinie (REQ-140).
  const regalAnzeige: Regal | undefined = ziehen ? (ziehen.ziel?.regal && !ziehen.ziel.einfuegen ? ziehen.ziel.regal : ziehen.basis) : (ed?.regal ?? daten?.regal);
  const listeAnzeige = ed ? ed.liste : gespeicherteListe;

  // Bilder der ausgestellten Bücher.
  const regalBuchIds = useMemo(() => (regalAnzeige?.objekte ?? []).map((o) => o.buchId).sort().join('|'), [regalAnzeige]);
  useEffect(() => {
    const fehlend = regalBuchIds.split('|').filter((id) => id && !(id in bilder));
    if (fehlend.length === 0) return;
    let aktiv = true;
    void Promise.all(fehlend.map(async (id) => [id, await ladeBilder(speicher, id).catch(() => ({}) as Bilder)] as const)).then((paare) => {
      if (aktiv) setBilder((alt) => ({ ...alt, ...Object.fromEntries(paare) }));
    });
    return () => {
      aktiv = false;
    };
    // `bilder` bewusst nicht: nur fehlende nachladen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regalBuchIds, speicher]);

  // Cover für die Bücherauswahl, sobald sie geöffnet wird.
  const blattOffen = !!ed?.blatt;
  useEffect(() => {
    if (!blattOffen || !daten) return;
    let aktiv = true;
    void Promise.all(daten.buecher.map(async (b) => [b.id, (await speicher.get(b.id, 'cover').catch(() => undefined)) ?? b.cover] as const)).then((p) => {
      if (aktiv) setCover(Object.fromEntries(p));
    });
    return () => {
      aktiv = false;
    };
  }, [blattOffen, daten, speicher]);

  // Eigene Wandbilder (REQ-147): gespeicherte aus dem Bildspeicher, neu gewählte aus dem Entwurf.
  const [wandUrls, setWandUrls] = useState<Record<string, string>>({});
  const wandBildIds = [regalAnzeige?.einstellungen.wandBild, ed?.aussehen?.wandBild].filter((id): id is string => !!id && id !== ed?.wandBildNeu?.id).join('|');
  useEffect(() => {
    const fehlend = wandBildIds.split('|').filter((id) => id && !(id in wandUrls));
    if (fehlend.length === 0) return;
    let aktiv = true;
    void Promise.all(fehlend.map(async (id) => [id, (await speicher.get(id, 'cover').catch(() => undefined)) ?? ''] as const)).then((paare) => {
      if (aktiv) setWandUrls((alt) => ({ ...alt, ...Object.fromEntries(paare) }));
    });
    return () => {
      aktiv = false;
    };
    // `wandUrls` bewusst nicht: nur fehlende nachladen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wandBildIds, speicher]);
  const wandUrl = (id: string | undefined): string | undefined => (!id ? undefined : ed?.wandBildNeu?.id === id ? ed.wandBildNeu.url : wandUrls[id] || undefined);

  // ---------- Hinweise ----------
  const hinweisText = useCallback((text: string) => setHinweis((h) => ({ text, nr: (h?.nr ?? 0) + 1 })), []);
  const hinweisZeigen = useCallback((k: HinweisSchluessel) => hinweisText(HINWEISE[k]), [hinweisText]);
  useEffect(() => {
    if (!hinweis) return;
    const t = setTimeout(() => setHinweis(null), HINWEIS_MS);
    return () => clearTimeout(t);
  }, [hinweis]);

  // ---------- Editor ----------
  const hatAenderung = (e: Editor | null): boolean => {
    const d = datenRef.current;
    if (!e || !d) return false;
    const gespeichert = d.zug.filter((z) => z.listeId === d.aktuelleId && d.buecher.some((b) => b.id === z.buchId)).map((z) => z.buchId);
    return !regaleGleich(e.regal, d.regal) || !listenGleich(e.liste, gespeichert) || farbenGeaendert(e.farben, d.buecher).length > 0;
  };

  const editorOeffnen = (mitAuswahl: boolean) => {
    if (!daten) return;
    setMenuOffen(false);
    setEd({
      regal: regalKopie(daten.regal),
      liste: [...gespeicherteListe],
      farben: {},
      werkzeug: 'hand',
      auswahl: null,
      neu: [],
      blatt: mitAuswahl ? neuerAuswahlZustand() : null,
      blattVersteckt: false,
      rueckfrage: null,
      benennen: null,
      einraeumen: { bereich: 'alle', brettId: null, zweites: 'titel' },
      aussehen: null,
      wandBildNeu: null,
    });
  };

  const editorSchliessen = () => {
    setZiehen(null);
    setEd(null);
  };

  /**
   * Passt das ausgewählte Buch (bzw. sein Stapel) nach einer Maßänderung im Lineal nicht mehr an seinen Platz? Dann
   * ist „Sichern“ gesperrt (REQ-142). Ohne Maßänderung seit dem Auswählen gibt es keine Sperre.
   */
  const passtNicht = (e: Editor | null): boolean => {
    const vorher = e?.auswahl?.buchVorher;
    const jetzt = vorher ? datenRef.current?.buecher.find((b) => b.id === vorher.id) : undefined;
    if (!e?.auswahl || !vorher || !jetzt || masseGleich(vorher, jetzt)) return false;
    const ids = stapelVon(e.regal, e.auswahl.objektId);
    return ids.length > 0 && pruefen(e.regal, ctxRef.current, new Set(ids)) !== null;
  };

  /** Buch sofort speichern (Lineal, REQ-142) und in den geladenen Daten ersetzen. */
  const buchSpeichern = (neu: Buch) => {
    const d = datenRef.current;
    if (!d) return;
    const nd = { ...d, buecher: d.buecher.map((b) => (b.id === neu.id ? neu : b)) };
    datenRef.current = nd;
    setDaten(nd);
    speicherKette.current = speicherKette.current
      .then(async () => (await buchRepo()).save(neu))
      .catch((fehler: unknown) => console.warn('Buch konnte nicht gespeichert werden:', fehler));
  };

  /** Bildzuschnitt nach gesicherter Maßänderung (REQ-115, REQ-142): einmal beim Sichern, nicht bei „✕“. */
  const zuschneiden = (a: Auswahl) => {
    const vorher = a.buchVorher;
    const jetzt = vorher ? datenRef.current?.buecher.find((b) => b.id === vorher.id) : undefined;
    if (!vorher || !jetzt || masseGleich(vorher, jetzt) || geaenderteBereiche(vorher, jetzt).length === 0) return;
    void speicherKette.current
      .then(() => bilderNeuZuschneiden(speicher, jetzt.id, vorher, jetzt))
      .then((neu) => {
        if (Object.keys(neu).length > 0) setBilder((alt) => ({ ...alt, [jetzt.id]: { ...(alt[jetzt.id] ?? {}), ...neu } }));
      })
      .catch((fehler: unknown) => console.warn('Bilder konnten nicht neu zugeschnitten werden:', fehler));
  };

  const fertig = async () => {
    const e = edRef.current;
    const d = datenRef.current;
    if (!e || !d || passtNicht(e)) return;
    setZiehen(null);
    if (e.auswahl) zuschneiden(e.auswahl);
    const liste = new Set(e.liste);
    const regal: Regal = { ...e.regal, objekte: e.regal.objekte.filter((o) => liste.has(o.buchId)) };
    const vorher = new Set(gespeicherteListe);
    // Buchfarben (REQ-163): erst mit „Fertig“ über das BookRepository speichern.
    for (const b of farbenGeaendert(e.farben, (datenRef.current ?? d).buecher)) buchSpeichern(b);
    try {
      for (const id of liste) if (!vorher.has(id)) await listenRepo.zuordnen({ listeId: d.aktuelleId, buchId: id });
      for (const id of vorher) if (!liste.has(id)) await listenRepo.herausnehmen(d.aktuelleId, id);
      // Eigenes Wandbild (REQ-147): neu gewähltes Bild erst jetzt ablegen; ein ersetztes Bild wird entfernt.
      const neuesBild = e.wandBildNeu && regal.einstellungen.wandBild === e.wandBildNeu.id ? e.wandBildNeu : null;
      if (neuesBild) {
        await speicher.put(neuesBild.id, 'cover', neuesBild.url);
        setWandUrls((alt) => ({ ...alt, [neuesBild.id]: neuesBild.url }));
      }
      await regalRepo.regalSpeichern(regal);
      const altesBild = d.regal.einstellungen.wandBild;
      if (altesBild && altesBild !== regal.einstellungen.wandBild) await speicher.remove(altesBild, 'cover').catch(() => undefined);
      await speicherKette.current;
    } catch (fehler) {
      console.warn('Regal konnte nicht gespeichert werden:', fehler);
    }
    const dd = datenRef.current ?? d;
    setDaten({ ...dd, regal, zug: [...dd.zug.filter((z) => z.listeId !== dd.aktuelleId), ...[...liste].map((buchId) => ({ listeId: dd.aktuelleId, buchId }))] });
    setEd(null);
    neuLaden();
  };

  const abbrechen = () => {
    const e = edRef.current;
    if (!e) return;
    if (hatAenderung(e)) setEd({ ...e, rueckfrage: {} });
    else editorSchliessen();
  };

  const verwerfen = () => {
    const ziel = edRef.current?.rueckfrage?.ziel;
    edRef.current = null;
    editorSchliessen();
    if (ziel) navigieren?.(ziel);
  };

  // Wächter für die Hauptnavigation (REQ-134 AK-8).
  useEffect(() => {
    if (!navigationAbfangen) return;
    navigationAbfangen((ziel) => {
      const e = edRef.current;
      if (!e || !hatAenderung(e)) return true;
      setEd({ ...e, rueckfrage: { ziel } });
      return false;
    });
    return () => navigationAbfangen(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigationAbfangen]);

  /** Auswahl sichern („Sichern“ oder gleichwertig): Entwurf bleibt, ggf. Bildzuschnitt. */
  const auswahlSichern = (e: Editor): Editor => {
    if (e.auswahl) zuschneiden(e.auswahl);
    return { ...e, auswahl: null };
  };
  const auswaehlen = (objektId: string) => {
    const e0 = edRef.current;
    if (!e0 || e0.auswahl?.objektId === objektId || passtNicht(e0)) return;
    setEd((e) => {
      const basis = auswahlSichern(e);
      const buchId = basis.regal.objekte.find((o) => o.id === objektId)?.buchId;
      const buchVorher = datenRef.current?.buecher.find((b) => b.id === buchId);
      return {
        ...basis,
        neu: basis.neu.filter((b) => b !== buchId),
        auswahl: { objektId, vorher: { regal: regalKopie(basis.regal), liste: [...basis.liste], farben: { ...basis.farben } }, reiter: 'lage', modus: 'buch', achse: 'hoehe', buchVorher },
      };
    });
  };

  // „✕“ der Bearbeitungsleiste: Entwurf auf den Stand beim Auswählen, Maße zurück und sofort speichern (REQ-142).
  const auswahlVerwerfen = () => {
    const a = edRef.current?.auswahl;
    const vorher = a?.buchVorher;
    const jetzt = vorher ? datenRef.current?.buecher.find((b) => b.id === vorher.id) : undefined;
    if (vorher && jetzt && !masseGleich(vorher, jetzt)) buchSpeichern(masseWieVorher(jetzt, vorher));
    setEd((e) => (e.auswahl ? { ...e, regal: e.auswahl.vorher.regal, liste: e.auswahl.vorher.liste, farben: e.auswahl.vorher.farben, auswahl: null } : e));
  };

  /** „Buch“ oder „Stapel“, wie es tatsächlich gilt (ohne Stapel immer „Buch“). */
  const modusVon = (e: Editor): StapelModus => (e.auswahl && e.auswahl.modus === 'stapel' && imStapel(e.regal, e.auswahl.objektId) ? 'stapel' : 'buch');

  const ergebnisUebernehmen = (r: Ergebnis) => {
    const e = edRef.current;
    if (!e) return;
    if (r.fehler) hinweisZeigen(r.fehler);
    else setEd({ ...e, regal: r.regal });
  };

  const lageSetzen = (lage: Lage) => {
    const e = edRef.current;
    if (e?.auswahl) ergebnisUebernehmen(lageWechseln(e.regal, e.auswahl.objektId, lage, ctx));
  };

  const stapelSortieren = (richtung: 'hoch' | 'runter') => {
    const e = edRef.current;
    if (e?.auswahl) ergebnisUebernehmen(stapelUmsortieren(e.regal, e.auswahl.objektId, richtung, ctx));
  };

  const fixieren = () => setEd((e) => (e.auswahl ? { ...e, regal: fixierenUmschalten(e.regal, e.auswahl.objektId) } : e));

  // Lineal (REQ-142): neues Maß sofort über das BookRepository speichern. Das Lineal verschiebt nie andere
  // Objekte; passt das Buch nicht, Hinweis und „Sichern“ gesperrt (Entscheidung Scrum Master nach B4-13).
  const massSetzen = (cm: number) => {
    const e = edRef.current;
    const d = datenRef.current;
    const o = e?.auswahl ? e.regal.objekte.find((q) => q.id === e.auswahl!.objektId) : undefined;
    const b = o ? d?.buecher.find((x) => x.id === o.buchId) : undefined;
    if (!e?.auswahl || !o || !b) return;
    if (e.regal.bretter.some((x) => x.id === o.brettId && x.gesperrt)) {
      hinweisZeigen('gesperrt');
      return;
    }
    buchSpeichern(buchMitMass(b, linealFeld(o.lage, e.auswahl.achse), cm));
    if (massePruefenOhneVerschieben(e.regal, o.id, { brettbreiteCm: ctx.brettbreiteCm, masse: masseAusBuechern(datenRef.current?.buecher ?? []) })) hinweisZeigen('masse');
  };

  const ausBibliothekEntfernen = () => {
    const e = edRef.current;
    if (!e?.auswahl) return;
    const r = ausRegalNehmen(e.regal, e.auswahl.objektId, modusVon(e), ctx);
    if (r.fehler) {
      hinweisZeigen(r.fehler);
      return;
    }
    const weg = new Set(r.buchIds);
    setEd({ ...e, regal: r.regal, liste: e.liste.filter((b) => !weg.has(b)), neu: e.neu.filter((b) => !weg.has(b)), auswahl: null });
  };

  const werkzeugWaehlen = (w: Werkzeug) => {
    if (passtNicht(edRef.current)) return;
    setEd((e) => {
      const ein = e.regal.einstellungen;
      // Palette (REQ-147): Ansicht „Aussehen“ mit der aktuellen Wahl der Bibliothek.
      const aussehen = w === 'palette' ? { wand: wandEintragFuer(ein.wand, true).id, brett: brettEintrag(ein.brett).id, wandBild: ein.wandBild, kopfschrift: kopfschriftVon(ein) } : null;
      return { ...auswahlSichern(e), werkzeug: w, benennen: null, aussehen };
    });
  };

  // ---------- Einräumen (REQ-145) und „→|←“ (REQ-146) ----------
  const farbCache = useRef(new Map<string, string | undefined>());
  /** Vorherrschende Rückenfarbe je Buch: Foto des Rückens, sonst Frontcover, sonst Darstellung wie im 3D-Modell. */
  const farbenErmitteln = async (buchIds: readonly string[]): Promise<Map<string, string | undefined>> => {
    const analyse = farbanalyse ?? farbeAusBild;
    const standard = farbrolleAufloesen(ansicht3dFarbe('modellFlaeche'));
    const paare = await Promise.all(
      buchIds.map(async (id) => {
        // Ohne Foto die Buchfarbe (REQ-163), sonst wie im 3D-Modell „Primär“.
        const ohneFoto = farbeVon(id)?.toLowerCase() ?? standard;
        const b = bilder[id] ?? (await ladeBilder(speicher, id).catch(() => ({}) as Bilder));
        const url = b.ruecken ?? b.cover;
        if (!url) return [id, ohneFoto] as const;
        if (!farbCache.current.has(url)) farbCache.current.set(url, await analyse(url).catch(() => undefined));
        return [id, farbCache.current.get(url) ?? ohneFoto] as const;
      }),
    );
    return new Map(paare);
  };

  const sortierungAnwenden = async (k: Sortierung) => {
    const e0 = edRef.current;
    if (!e0 || !datenRef.current) return;
    const brett = e0.einraeumen.bereich === 'brett' ? e0.einraeumen.brettId : null;
    if (e0.einraeumen.bereich === 'brett' && !brett) return;
    if (brett && e0.regal.bretter.some((b) => b.id === brett && b.gesperrt)) {
      hinweisZeigen('gesperrt');
      return;
    }
    const farben = k === 'farbe' ? await farbenErmitteln(e0.regal.objekte.map((o) => o.buchId)) : new Map<string, string | undefined>();
    const e = edRef.current;
    const d = datenRef.current;
    if (!e || !d) return;
    const quelle = sortierDatenQuelle(d.buecher, d.listen, d.zug, ctxRef.current.masse, (id) => farben.get(id));
    const r = einraeumenLogik(e.regal, brett, (ids) => sortieren(ids, k, e.einraeumen.zweites, quelle, zufall), ctxRef.current);
    if (r.fehler) {
      hinweisZeigen(r.fehler);
      return;
    }
    // Eingeräumte Bücher bekommen keinen Leuchtrahmen (REQ-145, Auslegung).
    const bereich = new Set(e.regal.bretter.filter((b) => (brett ? b.id === brett : !b.gesperrt)).map((b) => b.id));
    const eingeraeumt = new Set(e.regal.objekte.filter((o) => bereich.has(o.brettId)).map((o) => o.buchId));
    setEd({ ...e, regal: r.regal, neu: e.neu.filter((b) => !eingeraeumt.has(b)) });
    if (r.nichtAusgestellt.length > 0) hinweisText(einraeumenHinweis(r.nichtAusgestellt.length));
  };

  const zusammenschiebenAn = (brettId: string) => {
    const e = edRef.current;
    if (!e) return;
    const r = zusammenschieben(e.regal, brettId, ctxRef.current);
    if (r.fehler) hinweisZeigen(r.fehler);
    else if (r.regal !== e.regal) setEd({ ...e, regal: r.regal });
  };

  /** „Ein Brett“: Brett durch Antippen im Regal wählen (REQ-145). */
  const einraeumenBrettWaehlen = (brettId: string): boolean => {
    const e = edRef.current;
    if (!e || e.werkzeug !== 'funkeln' || e.einraeumen.bereich !== 'brett') return false;
    setEd({ ...e, einraeumen: { ...e.einraeumen, brettId } });
    return true;
  };

  // ---------- Aussehen (REQ-147) ----------
  const [zuschnittBild, setZuschnittBild] = useState<string | null>(null);
  const waehltBild = useRef(false);
  const galerie = useMemo(() => bildquelle ?? standardBildquelle(async () => null), [bildquelle]);
  const aussehenAendern = (teil: Partial<AussehenEntwurf>) => setEd((e) => (e.aussehen ? { ...e, aussehen: { ...e.aussehen, ...teil } } : e));
  const aussehenSchliessen = () => setEd((e) => ({ ...e, aussehen: null, werkzeug: 'hand' }));
  const aussehenSichern = () =>
    setEd((e) => {
      if (!e.aussehen) return e;
      const { wand, brett, wandBild, kopfschrift } = e.aussehen;
      const einstellungen = { ...e.regal.einstellungen, wand, brett };
      if (wandBild) einstellungen.wandBild = wandBild;
      else delete einstellungen.wandBild;
      // Kopfschrift (REQ-151): nur „hell“ wird vermerkt, „dunkel“ ist der Standard.
      if (kopfschrift === 'hell') einstellungen.kopfschrift = 'hell';
      else delete einstellungen.kopfschrift;
      return { ...e, regal: { ...e.regal, einstellungen }, aussehen: null, werkzeug: 'hand' };
    });
  /** „Eigenes Bild“ ohne Bild bzw. „Anderes Bild“: Galerie (REQ-016), dann Zuschnitt wie S15-4 (REQ-128). */
  const wandBildWaehlen = async () => {
    if (waehltBild.current) return;
    waehltBild.current = true;
    try {
      const bild = await galerie.galerie().catch(() => null);
      if (bild && edRef.current?.aussehen) setZuschnittBild(bild);
    } finally {
      waehltBild.current = false;
    }
  };
  const wandBildUebernehmen = (url: string) => {
    setZuschnittBild(null);
    const id = crypto.randomUUID();
    setEd((e) => (e.aussehen ? { ...e, wandBildNeu: { id, url }, aussehen: { ...e.aussehen, wand: WAND_EIGENES_BILD, wandBild: id } } : e));
  };

  const blattHinzufuegen = () => {
    const e = edRef.current;
    if (!e?.blatt) return;
    let regal = e.regal;
    let liste = [...e.liste];
    const neueBuecher: string[] = [];
    let fehler: Ergebnis['fehler'];
    for (const id of e.blatt.umgeschaltet) {
      if (liste.includes(id)) {
        // Aus der Liste nehmen; die Bücher darüber rutschen nach (REQ-140).
        const o = regal.objekte.find((q) => q.buchId === id);
        if (o) {
          const r = herausnehmen(regal, o.id, ctx);
          if (r.fehler) {
            fehler = r.fehler;
            continue;
          }
          regal = r.regal;
        }
        liste = liste.filter((b) => b !== id);
      } else {
        liste.push(id);
        neueBuecher.push(id);
      }
    }
    const p = automatischPlatzieren(regal, neueBuecher, ctx);
    if (fehler) hinweisZeigen(fehler);
    else if (p.zuHoch.length) hinweisZeigen('hoehe');
    else if (p.zuBreit.length) hinweisZeigen('rand');
    setEd({ ...e, regal: p.regal, liste, neu: [...e.neu.filter((b) => liste.includes(b)), ...p.platziert], blatt: null, blattVersteckt: false });
    if (p.platziert.length) setScrollZu(p.platziert[0]);
  };

  useEffect(() => {
    if (!scrollZu) return;
    const el = scrollRef.current?.querySelector(`[data-regal-buch="${CSS.escape(scrollZu)}"]`);
    (el as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    setScrollZu(null);
  }, [scrollZu]);

  // ---------- Ziehen ----------
  // Zielbrett, waagerechte Position und Höhe über dem Brett bestimmt der Zielpunkt oberhalb des Fingers (REQ-135,
  // REQ-140). Liegt er außerhalb des Regalbereichs (Kopf, Header-Brett) oder über keinem Fach (z. B. „+“-Brett),
  // gibt es keinen Zielplatz.
  const zielBerechnen = (z: Ziehen, px: number, py: number): Ergebnis | null => {
    const sc = scrollRef.current;
    if (!sc) return null;
    const zy = py - ZIELPUNKT_VERSATZ_DP;
    const bereich = sc.getBoundingClientRect();
    if (zy < bereich.top || zy > bereich.bottom) return null;
    for (const el of sc.querySelectorAll<HTMLElement>('[data-brett]')) {
      const r = el.getBoundingClientRect();
      if (zy >= r.top && zy <= r.bottom) {
        const hoeheCm = (r.bottom - BRETT_DICKE_DP - zy) / MASSSTAB_DP_JE_CM;
        return zielPlanen(z.basis, z.gegriffen, { brettId: el.dataset.brett!, mitteCm: (px - r.left) / MASSSTAB_DP_JE_CM, hoeheCm }, ctxRef.current);
      }
    }
    return null;
  };

  const ziehenStarten = (quelle: Ziehen['quelle'], gegriffen: Gegriffen, basis: Regal, px: number, py: number) => {
    const z: Ziehen = { quelle, gegriffen, basis, px, py, ziel: null };
    z.ziel = zielBerechnen(z, px, py);
    setZiehen(z);
  };

  const ziehenBewegen = (px: number, py: number) => {
    const z = ziehenRef.current;
    if (!z) return;
    setZiehen({ ...z, px, py, ziel: zielBerechnen(z, px, py) });
  };

  const ziehenEnde = () => {
    const z = ziehenRef.current;
    const e = edRef.current;
    setZiehen(null);
    if (!z || !e) return;
    if (z.ziel?.regal) {
      const liste = e.liste.includes(z.gegriffen.buchId) ? e.liste : [...e.liste, z.gegriffen.buchId];
      const blatt = e.blatt ? { ...e.blatt, umgeschaltet: e.blatt.umgeschaltet.filter((b) => b !== z.gegriffen.buchId) } : null;
      setEd({ ...e, regal: z.ziel.regal, liste, blatt, blattVersteckt: false });
    } else {
      if (z.ziel?.fehler) hinweisZeigen(z.ziel.fehler);
      setEd({ ...e, blattVersteckt: false });
    }
  };

  // Druck auf ein Buch im Regal (Editor, Hand): ausgewähltes Buch bzw. ausgewählten Stapel nach der Haltedauer
  // greifen (REQ-135, REQ-141). Fixiert (REQ-143), gesperrtes Brett (REQ-144) oder Nachrutschen unmöglich
  // (REQ-140): Hinweis, nichts wird gegriffen.
  const druck = useRef<{ objektId: string; x: number; y: number; t: ReturnType<typeof setTimeout> | null } | null>(null);
  const druckEnde = () => {
    if (druck.current?.t) clearTimeout(druck.current.t);
    druck.current = null;
  };
  const buchDruck = (o: RegalObjekt) => (ev: RPointerEvent) => {
    const e = edRef.current;
    if (!e || e.werkzeug !== 'hand' || ziehenRef.current) return;
    druckEnde();
    const x = ev.clientX;
    const y = ev.clientY;
    const gewaehlt = !!e.auswahl && (modusVon(e) === 'stapel' ? stapelVon(e.regal, e.auswahl.objektId).includes(o.id) : e.auswahl.objektId === o.id);
    const t = gewaehlt
      ? setTimeout(() => {
          druck.current = null;
          const aktuell = edRef.current;
          const a = aktuell?.auswahl;
          if (!aktuell || !a) return;
          const modus = modusVon(aktuell);
          const f = greifenPruefen(aktuell.regal, a.objektId, modus);
          if (f) {
            hinweisZeigen(f);
            return;
          }
          if (modus === 'stapel') {
            const ids = stapelVon(aktuell.regal, a.objektId);
            const stapel = ids.map((id) => aktuell.regal.objekte.find((q) => q.id === id)!);
            const basis = { ...aktuell.regal, objekte: aktuell.regal.objekte.filter((q) => !ids.includes(q.id)) };
            ziehenStarten('regal', { objektId: stapel[0].id, buchId: stapel[0].buchId, lage: stapel[0].lage, stapel }, basis, x, y);
            return;
          }
          const obj = aktuell.regal.objekte.find((q) => q.id === a.objektId);
          const r = herausnehmen(aktuell.regal, a.objektId, ctxRef.current);
          if (!obj || r.fehler) {
            if (r.fehler) hinweisZeigen(r.fehler);
            return;
          }
          ziehenStarten('regal', { objektId: obj.id, buchId: obj.buchId, lage: obj.lage }, r.regal, x, y);
        }, HALTEDAUER_MS)
      : null;
    druck.current = { objektId: o.id, x, y, t };
  };

  const ausBlattGreifen = (buchId: string, x: number, y: number) => {
    const e = edRef.current;
    if (!e) return;
    setEd({ ...e, blattVersteckt: true });
    ziehenStarten('blatt', { objektId: crypto.randomUUID(), buchId, lage: 'ruecken' }, e.regal, x, y);
  };

  useEffect(() => {
    const bewegt = (ev: PointerEvent) => {
      const d = druck.current;
      if (d && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > TIPP_TOLERANZ_PX) druckEnde();
      if (ziehenRef.current) {
        ev.preventDefault();
        ziehenBewegen(ev.clientX, ev.clientY);
      }
    };
    const los = () => {
      druckEnde();
      if (ziehenRef.current) ziehenEnde();
    };
    const abbruch = () => druckEnde();
    // Während des Ziehens scrollt der Browser nicht (Touch).
    const touch = (ev: TouchEvent) => {
      if (ziehenRef.current) ev.preventDefault();
    };
    window.addEventListener('pointermove', bewegt, { passive: false });
    window.addEventListener('pointerup', los);
    window.addEventListener('pointercancel', abbruch);
    document.addEventListener('touchmove', touch, { passive: false });
    return () => {
      window.removeEventListener('pointermove', bewegt);
      window.removeEventListener('pointerup', los);
      window.removeEventListener('pointercancel', abbruch);
      document.removeEventListener('touchmove', touch);
    };
    // Handler lesen den Zustand über Refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-Scroll am Rand des Regalbereichs (REQ-135).
  const ziehtGerade = ziehen !== null;
  useEffect(() => {
    if (!ziehtGerade) return;
    const t = setInterval(() => {
      const z = ziehenRef.current;
      const sc = scrollRef.current;
      if (!z || !sc) return;
      const r = sc.getBoundingClientRect();
      let v = 0;
      if (z.py < r.top + AUTOSCROLL_RAND_DP) v = -AUTOSCROLL_SCHRITT_PX;
      else if (z.py > r.bottom - AUTOSCROLL_RAND_DP) v = AUTOSCROLL_SCHRITT_PX;
      if (!v) return;
      const vorher = sc.scrollTop;
      sc.scrollTop = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, vorher + v));
      if (sc.scrollTop !== vorher) ziehenBewegen(z.px, z.py);
    }, AUTOSCROLL_TAKT_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ziehtGerade]);

  // ---------- Normale Ansicht ----------
  const bibliothekWaehlen = async (id: string) => {
    setMenuOffen(false);
    gewuenscht.current = id;
    await einstellungen.speichern(ZULETZT, id).catch(() => undefined);
    neuLaden();
  };

  const neueBibliothek = async () => {
    setMenuOffen(false);
    const name = freierName(bibliotheken.map((b) => b.name));
    const l = neueListe('bibliothek', name);
    try {
      await listenRepo.listeSpeichern(l);
      await regalRepo.regalSpeichern(await regalFuerNeueBibliothek(l.id, einstellungen));
    } catch (fehler) {
      console.warn('Bibliothek konnte nicht angelegt werden:', fehler);
    }
    gewuenscht.current = l.id;
    await einstellungen.speichern(ZULETZT, l.id).catch(() => undefined);
    setUmbenennen({ id: l.id, name });
    neuLaden();
  };

  const umbenennenUebernehmen = async (id: string, wert: string) => {
    setUmbenennen(null);
    const name = listenNamePruefen(wert);
    if (!name) return;
    try {
      const liste = (await listenRepo.listen()).find((l) => l.id === id);
      if (!liste || liste.name === name) return;
      await listenRepo.listeSpeichern({ ...liste, name });
    } catch (fehler) {
      console.warn('Bibliothek konnte nicht umbenannt werden:', fehler);
    }
    neuLaden();
  };

  const buchAntippen = (o: RegalObjekt) => {
    setLeuchten((l) => (l.includes(o.buchId) ? l.filter((b) => b !== o.buchId) : l));
    const e = edRef.current;
    if (e) {
      if (e.werkzeug === 'hand') auswaehlen(o.id);
      else einraeumenBrettWaehlen(o.brettId);
      return;
    }
    const b = buchNachId.get(o.buchId);
    if (!b) return;
    if (b.format === 'hoerbuch') {
      setAnsicht({ art: 'details', buch: b });
      return;
    }
    void ladeBilder(speicher, b.id)
      .catch(() => ({}) as Bilder)
      .then((bb) => setAnsicht3d({ buch: b, bilder: bb }));
  };

  // ---------- Zurück-Taste im Editor ----------
  const editorZurueck = (): boolean => {
    const e = edRef.current;
    if (!e) return false;
    if (e.rueckfrage) {
      setEd({ ...e, rueckfrage: null });
      return true;
    }
    if (e.aussehen) {
      aussehenSchliessen();
      return true;
    }
    if (e.blatt) {
      setEd({ ...e, blatt: null, blattVersteckt: false });
      return true;
    }
    if (e.auswahl) {
      auswahlVerwerfen();
      return true;
    }
    if (hatAenderung(e)) {
      setEd({ ...e, rueckfrage: {} });
      return true;
    }
    editorSchliessen();
    return false;
  };

  // ---------- Darstellung ----------
  if (ansicht.art === 'details') {
    return (
      <BuchDetails
        buchId={ansicht.buch.id}
        buch={ansicht.buch}
        startReiter={ansicht.reiter}
        repository={repository}
        bildspeicher={speicher}
        bildquelle={bildquelle}
        listenRepository={listenRepo}
        zitatRepository={zitatRepository}
        jetzt={jetzt}
        onZurueck={() => {
          setAnsicht({ art: 'regal' });
          neuLaden();
        }}
      />
    );
  }

  const S = MASSSTAB_DP_JE_CM;
  const brettbreiteDp = Math.max(0, breiteDp - 2 * BRETT_RAND_DP);
  const abstandCm = regalAnzeige?.einstellungen.brettabstandCm ?? 30;
  const fachDp = abstandCm * S;
  const geo = regalAnzeige ? geometrie(regalAnzeige, masse) : new Map();
  const ziehenIds = new Set(ziehen ? (ziehen.gegriffen.stapel?.map((o) => o.id) ?? [ziehen.gegriffen.objektId]) : []);
  // Hervorgehoben: das ausgewählte Buch, bei „Stapel“ alle Bücher des Stapels (REQ-141).
  const auswahlIds = new Set(ed?.auswahl && regalAnzeige ? (modusVon(ed) === 'stapel' ? stapelVon(regalAnzeige, ed.auswahl.objektId) : [ed.auswahl.objektId]) : []);
  const sichernGesperrt = passtNicht(ed);
  const einfuegen = ziehen?.ziel?.einfuegen;
  const titel = aktuelle?.name ?? '';
  const anzahl = listeAnzeige.length;

  // Wand und Regalbrett der Bibliothek (REQ-131, REQ-147); ein eigenes Bild ohne Abdeckung, steht beim Scrollen still.
  const einAnzeige = regalAnzeige?.einstellungen;
  const wand = wandEintragFuer(einAnzeige?.wand, fensterplatz !== null, elixier);
  const eigeneWandUrl = wand.art === 'eigenesBild' ? wandUrl(einAnzeige?.wandBild) : undefined;
  const brettArt = brettEintrag(einAnzeige?.brett);
  // Solange das eigene Bild lädt (oder fehlt), steht die Standardwand dahinter.
  const standardWand = wandEintrag(undefined);
  const wandBildAdresse = wand.art === 'textur' ? wand.bild : (eigeneWandUrl ?? (standardWand.art === 'textur' ? standardWand.bild : ''));
  const wandStil: CSSProperties = {
    position: 'absolute',
    inset: 0,
    backgroundImage: wand.art === 'himmel' ? undefined : `url("${wandBildAdresse}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    pointerEvents: 'none',
  };
  const winkelSkala = BRETT_DICKE_DP / 12;
  const funkeln = ed?.werkzeug === 'funkeln' && !ziehen;

  // Kopfschrift der Bibliothek (REQ-151): „dunkel“ = bisherige Darstellung, „hell“ = Farbrolle „Kopfschrift hell“.
  // Vor dem Fensterhimmel richtet sie sich nach der Tageszeit, damit sie immer lesbar ist (REQ-198).
  const kopfschrift = wand.art === 'himmel' ? (fensterplatz === 'abend' || fensterplatz === 'nacht' ? 'hell' : 'dunkel') : elixier && wand.art === 'textur' ? 'hell' : kopfschriftVon(einAnzeige);
  const kopfFarbe = (dunkel: string): string => (kopfschrift === 'hell' ? bibliothekFesteFarbe('kopfschriftHell') : dunkel);
  const kopfIcon = kopfFarbe(bibliothekFesteFarbe('kopfIcon'));
  // Hintergrund hinter den Kopfknöpfen passend zur Kopfschrift, damit der Kontrast in beiden Fällen stimmt.
  const hellerKopf = kopfschrift === 'hell';
  const kopfPilleFlaeche = bibliothekFesteFarbe(hellerKopf ? 'kopfPilleHell' : 'kopfPille');
  const kopfPilleRahmen = bibliothekFesteFarbe(hellerKopf ? 'kopfPilleRahmenHell' : 'kopfPilleRahmen');

  const kopf = (
    <div data-regal-kopf="" data-kopfschrift={kopfschrift} style={{ position: 'relative', zIndex: 3, padding: '14px 16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {umbenennen !== null ? (
            <input
              data-regal-titel-eingabe=""
              aria-label="Name der Bibliothek"
              autoFocus
              defaultValue={umbenennen.name}
              maxLength={40}
              onFocus={(ev) => ev.currentTarget.select()}
              onBlur={(ev) => void umbenennenUebernehmen(umbenennen.id, ev.currentTarget.value)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter') ev.currentTarget.blur();
              }}
              data-bz-eingabe=""
              // Eingabefeld wie das Suchfeld bei „Online suchen“ (REQ-154, AK-7).
              style={{ ...suchfeldStil, margin: 0, height: 44 }}
            />
          ) : (
            <button
              type="button"
              data-regal-titel=""
              disabled={!!ed}
              onClick={() => setMenuOffen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 4, maxWidth: '100%', border: 0, background: 'transparent', padding: 0, cursor: ed ? 'default' : 'pointer', fontFamily: schrift, fontSize: schriftgroesse('seite'), lineHeight: 1.1, color: kopfFarbe(bibliothekFesteFarbe('wandTitel')), textAlign: 'left' }}
            >
              <span data-regal-name="" {...ueberschriftAttr} style={{ ...ueberschrift('seite'), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: kopfFarbe(bibliothekFesteFarbe('wandTitel')) }}>
                {titel}
              </span>
              {ed ? null : (
                <span data-regal-pfeil="" style={{ display: 'flex', color: kopfFarbe(bibliothekFesteFarbe('wandTitel')) }}>
                  <Linie name="chev" groesse={18} stil={{ opacity: 0.7 }} />
                </span>
              )}
            </button>
          )}
          <div data-regal-anzahl="" style={{ fontSize: schriftgroesse('meta'), color: kopfFarbe(bibliothekFesteFarbe('wandText')), marginTop: 2 }}>
            {buecherAnzahlText(anzahl)}
          </div>
        </div>
        {ed ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 'none' }}>
            <button type="button" data-editor-abbrechen="" aria-label="Abbrechen" onClick={abbrechen} style={{ ...rundKnopf, background: bibliothekFesteFarbe(hellerKopf ? 'abbrechenFlaecheHell' : 'abbrechenFlaeche'), border: `1px solid ${kopfPilleRahmen}`, color: kopfIcon }}>
              <Ceo name="x" farbe={kopfIcon} groesse={18} />
            </button>
            <button
              type="button"
              data-editor-fertig=""
              disabled={sichernGesperrt}
              onClick={() => void fertig()}
              style={{ ...primaerPilleStil(!sichernGesperrt), color: kopfFarbe(bibliothekFarbe('hauptSchrift')) }}
            >
              Fertig
            </button>
          </div>
        ) : (
          <div
            data-kopf-pille=""
            style={{ display: 'flex', gap: 2, background: kopfPilleFlaeche, border: `1px solid ${kopfPilleRahmen}`, borderRadius: 24, padding: 3, flex: 'none' }}
          >
            <button type="button" data-kopf-lupe="" aria-label="Suchen" onClick={() => hinweisZeigen('nichtUmgesetzt')} style={{ ...rundKnopf, color: kopfIcon }}>
              <Ceo name="lupe" farbe={kopfIcon} groesse={20} />
            </button>
            <button type="button" data-kopf-plus="" aria-label="Bücher hinzufügen" onClick={() => editorOeffnen(true)} style={{ ...rundKnopf, color: kopfIcon }}>
              <Ceo name="plus" farbe={kopfIcon} groesse={20} />
            </button>
            <button
              type="button"
              data-kopf-zauberstab=""
              aria-label="Bearbeiten"
              onClick={() => editorOeffnen(false)}
              // Hervorgehoben: bei „Hell“ Primär, bei „Dunkel“ Sekundär (dunkles Icon auf Primär wäre zu kontrastarm).
              style={{ ...rundKnopf, background: hellerKopf ? bibliothekFarbe('hauptFlaeche') : bibliothekFarbe('werkzeugAktiv'), color: kopfIcon }}
            >
              <Linie name="wand" groesse={20} />
            </button>
          </div>
        )}
      </div>
      <div data-header-brett="" style={{ marginTop: 12, boxShadow: regalSchatten.brett }}>
        <Brett hoehe={BRETT_DICKE_DP} />
      </div>
    </div>
  );

  const regalKlick = () => {
    const e = edRef.current;
    if (e?.auswahl && !passtNicht(e)) setEd(auswahlSichern(e));
  };

  const brettKnopf = (bedienbar = true): CSSProperties => ({
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    border: `1px solid ${bibliothekFesteFarbe('brettKnopfRahmen')}`,
    background: bibliothekFesteFarbe('brettKnopfFlaeche'),
    color: bibliothekFesteFarbe('brettSteuerSchrift'),
    fontFamily: schrift,
    fontSize: schriftgroesse('meta'),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: '0 8px',
    cursor: bedienbar ? 'pointer' : 'default',
    opacity: bedienbar ? 1 : 0.35,
  });
  const brettAktion = (f: (r: Regal) => Ergebnis | Regal) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation();
    const e = edRef.current;
    if (!e) return;
    const r = f(e.regal);
    if ('listeId' in r) setEd({ ...e, regal: r });
    else ergebnisUebernehmen(r);
  };
  const benennenUebernehmen = (brettId: string, name: string) => {
    const e = edRef.current;
    if (!e || e.benennen !== brettId) return;
    setEd({ ...e, regal: brettBenennen(e.regal, brettId, name), benennen: null });
  };
  const bretterSteuerung = (b: Regal['bretter'][number], i: number, regal: Regal) => {
    const n = regal.bretter.length;
    return (
      <>
        <div style={{ position: 'absolute', top: 6, left: 4, right: 4, zIndex: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" data-brett-einfuegen={b.id} aria-label="Brett darunter einfügen" title="Brett einfügen" onClick={brettAktion((r) => brettEinfuegen(r, b.id))} style={brettKnopf()}>
              <Ceo name="plus" farbe={bibliothekFesteFarbe('brettSteuerSchrift')} groesse={16} />
            </button>
            <button
              type="button"
              data-brett-sperren={b.id}
              aria-pressed={b.gesperrt}
              aria-label={b.gesperrt ? 'Entsperren' : 'Sperren'}
              title={b.gesperrt ? 'Entsperren' : 'Sperren'}
              onClick={brettAktion((r) => brettSperren(r, b.id, !b.gesperrt))}
              style={brettKnopf()}
            >
              <Linie name={b.gesperrt ? 'schloss' : 'offen'} groesse={16} />
            </button>
          </div>
          {ed?.benennen === b.id ? (
            <input
              data-brett-name-eingabe={b.id}
              aria-label="Name des Bretts"
              autoFocus
              defaultValue={b.name}
              maxLength={40}
              onClick={(ev) => ev.stopPropagation()}
              onBlur={(ev) => benennenUebernehmen(b.id, ev.currentTarget.value)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter') ev.currentTarget.blur();
              }}
              style={{ width: 130, height: 30, boxSizing: 'border-box', borderRadius: 15, border: 0, padding: '0 10px', fontFamily: schrift, fontSize: schriftgroesse('text') }}
            />
          ) : (
            <button
              type="button"
              data-brett-name={b.id}
              onClick={(ev) => {
                ev.stopPropagation();
                setEd((e) => ({ ...e, benennen: b.id }));
              }}
              style={{ ...brettKnopf(), borderStyle: 'dashed' }}
            >
              <Linie name="stift" groesse={14} /> Benennen
            </button>
          )}
          {b.gesperrt ? (
            <span style={{ width: 64 }} />
          ) : (
            <div style={{ display: 'flex', gap: 4 }}>
              <button type="button" data-brett-hoch={b.id} aria-label="Brett nach oben" disabled={i === 0} onClick={brettAktion((r) => brettVerschieben(r, b.id, 'hoch'))} style={brettKnopf(i > 0)}>
                <Linie name="hoch" groesse={16} />
              </button>
              <button type="button" data-brett-runter={b.id} aria-label="Brett nach unten" disabled={i === n - 1} onClick={brettAktion((r) => brettVerschieben(r, b.id, 'runter'))} style={brettKnopf(i < n - 1)}>
                <Linie name="runter" groesse={16} />
              </button>
            </div>
          )}
        </div>
        {brettEntfernbar(regal, b.id) ? (
          <button
            type="button"
            data-brett-entfernen={b.id}
            onClick={brettAktion((r) => brettEntfernen(r, b.id))}
            style={{ position: 'absolute', right: 4, bottom: -14, zIndex: 4, display: 'flex', alignItems: 'center', gap: 4, height: 30, borderRadius: 15, border: `1px solid ${bibliothekFesteFarbe('brettKnopfRahmen')}`, background: bibliothekFesteFarbe('brettKnopfFlaeche'), color: bibliothekFesteFarbe('brettKnopfSchrift'), fontSize: schriftgroesse('meta'), padding: '0 10px', cursor: 'pointer' }}
          >
            <Linie name="muell" groesse={16} /> Brett entfernen
          </button>
        ) : null}
      </>
    );
  };

  const bretterDarstellung = regalAnzeige
    ? regalAnzeige.bretter.map((b, i) => (
        <div
          key={b.id}
          data-brett={b.id}
          data-brett-nr={i + 1}
          data-brett-variante={brettArt.id}
          {...(ed && b.gesperrt ? { 'data-brett-gesperrt': '' } : {})}
          {...(funkeln && ed?.einraeumen.bereich === 'brett' && ed.einraeumen.brettId === b.id ? { 'data-einraeumen-gewaehlt': '' } : {})}
          onClick={(ev) => {
            if (einraeumenBrettWaehlen(b.id)) ev.stopPropagation();
          }}
          style={{
            position: 'relative',
            width: brettbreiteDp,
            height: fachDp + BRETT_DICKE_DP,
            ...(funkeln && ed?.einraeumen.bereich === 'brett' ? { cursor: 'pointer' } : {}),
            ...(funkeln && ed?.einraeumen.bereich === 'brett' && ed.einraeumen.brettId === b.id ? { outline: `2px dashed ${bibliothekFesteFarbe('auswahl')}`, outlineOffset: 2 } : {}),
          }}
        >
          {regalAnzeige.objekte
            .filter((o) => o.brettId === b.id)
            .map((o) => {
              const r = geo.get(o.id)!;
              const buch = buchNachId.get(o.buchId);
              const lageStil: CSSProperties = { position: 'absolute', left: r.x * S, bottom: BRETT_DICKE_DP + r.y * S, width: r.w * S, height: r.h * S };
              if (ziehenIds.has(o.id))
                return (
                  <div
                    key={o.id}
                    data-zielrahmen=""
                    data-ziel-brett={b.id}
                    data-ziel-x={r.x.toFixed(2)}
                    style={{ ...lageStil, boxSizing: 'border-box', border: `1.6px dashed ${bibliothekFesteFarbe('zielrahmen')}`, background: bibliothekFesteFarbe('zielrahmenFlaeche'), borderRadius: 1, pointerEvents: 'none' }}
                  />
                );
              const gewaehlt = auswahlIds.has(o.id);
              const pin = !!ed && o.fixiert;
              const leuchtet = ed ? ed.neu.includes(o.buchId) : leuchten.includes(o.buchId);
              return (
                <div
                  key={o.id}
                  data-regal-buch={o.buchId}
                  data-lage={o.lage}
                  data-x-cm={o.xCm.toFixed(2)}
                  {...(gewaehlt ? { 'data-ausgewaehlt': '' } : {})}
                  {...(leuchtet ? { 'data-leuchtrahmen': '' } : {})}
                  {...(pin ? { 'data-fixiert': '' } : {})}
                  {...buchFormAttr(Math.min(r.w, r.h) * S)}
                  role="button"
                  aria-label={buch?.titel}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    buchAntippen(o);
                  }}
                  onPointerDown={buchDruck(o)}
                  onContextMenu={(ev) => ev.preventDefault()}
                  style={{
                    ...lageStil,
                    overflow: leuchtet ? 'visible' : 'hidden',
                    // Ecken und Schatten nach „Buchschatten“ für alle Lagen (REQ-157); Bezug ist die schmalere Seite.
                    ...buchForm(Math.min(r.w, r.h) * S),
                    cursor: 'pointer',
                    touchAction: gewaehlt ? 'none' : 'pan-y',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    zIndex: gewaehlt ? 2 : undefined,
                    ...(gewaehlt ? { outline: `2.5px solid ${bibliothekFesteFarbe('auswahl')}`, outlineOffset: 1 } : {}),
                    ...(leuchtet
                      ? ({
                          '--bz-leuchten': bibliothekFesteFarbe('leuchtrahmen'),
                          '--bz-leuchten-hell': bibliothekFesteFarbe('leuchtrahmenHell'),
                          animation: 'bz-leuchten 1.6s ease-in-out infinite alternate',
                        } as CSSProperties)
                      : {}),
                  }}
                >
                  <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit' }}>
                    <RegalBuchFlaeche titel={buch?.titel ?? ''} lage={o.lage} bilder={bilder[o.buchId] ?? {}} breiteDp={r.w * S} hoeheDp={r.h * S} buchfarbe={farbeVon(o.buchId)} />
                  </div>
                  {pin ? (
                    <span data-pin="" style={{ position: 'absolute', top: 2, right: 1, color: bibliothekFesteFarbe('pin'), filter: `drop-shadow(${regalSchatten.text})`, pointerEvents: 'none' }}>
                      <Linie name="pin" groesse={12} />
                    </span>
                  ) : null}
                </div>
              );
            })}
          {einfuegen && einfuegen.brettId === b.id ? (
            <div
              data-einfuegelinie=""
              data-ziel-brett={b.id}
              data-ziel-x={einfuegen.xCm.toFixed(2)}
              data-fuge-cm={einfuegen.yCm.toFixed(2)}
              style={{ position: 'absolute', left: einfuegen.xCm * S, bottom: BRETT_DICKE_DP + einfuegen.yCm * S - 1, width: einfuegen.wCm * S, height: 0, borderTop: `2px dashed ${bibliothekFesteFarbe('zielrahmen')}`, zIndex: 3, pointerEvents: 'none' }}
            />
          ) : null}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, boxShadow: regalSchatten.brett }}>
            <Brett hoehe={BRETT_DICKE_DP} />
            <Winkel variante={brettArt.winkel} skala={winkelSkala} stil={{ position: 'absolute', left: '7%', top: '100%', pointerEvents: 'none' }} />
            <Winkel variante={brettArt.winkel} skala={winkelSkala} gespiegelt stil={{ position: 'absolute', right: '7%', top: '100%', pointerEvents: 'none' }} />
          </div>
          {funkeln ? (
            <button
              type="button"
              data-zusammenschieben={b.id}
              aria-label="Zusammenschieben"
              title="Zusammenschieben"
              onClick={(ev) => {
                ev.stopPropagation();
                zusammenschiebenAn(b.id);
              }}
              style={{ ...brettKnopf(), position: 'absolute', right: -6, bottom: 14, zIndex: 4 }}
            >
              <Linie name="schieben" groesse={16} />
            </button>
          ) : null}
          {b.name && ed?.benennen !== b.id ? (
            <div
              data-brett-namensschild={b.id}
              style={{ position: 'absolute', left: '50%', bottom: -2, transform: 'translateX(-50%)', zIndex: 3, fontFamily: schrift, fontSize: schriftgroesse('label'), color: bibliothekFesteFarbe('brettName'), textShadow: regalSchatten.text, whiteSpace: 'nowrap', maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', pointerEvents: 'none' }}
            >
              {b.name}
            </div>
          ) : null}
          {ed && b.gesperrt && ed.werkzeug !== 'bretter' ? (
            <span data-brett-schloss="" style={{ position: 'absolute', right: 2, bottom: -2, zIndex: 3, color: bibliothekFesteFarbe('brettName'), filter: `drop-shadow(${regalSchatten.text})`, pointerEvents: 'none' }}>
              <Linie name="schloss" groesse={14} />
            </span>
          ) : null}
          {ed?.werkzeug === 'bretter' ? bretterSteuerung(b, i, regalAnzeige) : null}
        </div>
      ))
    : null;

  // Knöpfe der Leisten als Ghost-Knöpfe wie in den übrigen Reitern (REQ-154).
  const leistenKnopf = (bedienbar: boolean): CSSProperties => ({ ...ghostKnopfStil(bedienbar), flex: 1 });
  const buecherHinzufuegen = () => setEd((e) => ({ ...auswahlSichern(e), blatt: neuerAuswahlZustand(), blattVersteckt: false }));

  /** Eintrag des Bibliotheksmenüs wie die Zeilen der Listen (Schrift „Text“, Trennlinie GhostFrame). */
  const menueEintragStil = (trenner: boolean): CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: abstand('s'),
    width: '100%',
    minHeight: 44,
    textAlign: 'left',
    border: 0,
    borderBottom: trenner ? `1px solid ${bibliothekFarbe('trennlinie')}` : 0,
    background: 'transparent',
    padding: `${abstand('s')} ${abstand('xs')}`,
    fontFamily: 'inherit',
    ...textstufe('text'),
    color: bibliothekFarbe('leisteText'),
    cursor: 'pointer',
  });

  // Untere Leisten im Editor.
  let unten: ReactNode = null;
  if (ed && !ziehen) {
    let panel: ReactNode = null;
    let tipp = '';
    if (ed.werkzeug === 'hand') {
      const o = ed.auswahl ? ed.regal.objekte.find((q) => q.id === ed.auswahl!.objektId) : undefined;
      if (ed.auswahl && o) {
        const pos = stapelPosition(ed.regal, o.id);
        const feld = linealFeld(o.lage, ed.auswahl.achse);
        panel = (
          <Bearbeitungsleiste
            titel={buchNachId.get(o.buchId)?.titel ?? ''}
            lage={o.lage}
            reiter={ed.auswahl.reiter}
            onReiter={(r) => setEd((e) => (e.auswahl ? { ...e, auswahl: { ...e.auswahl, reiter: r, achse: r === 'masse' && e.auswahl.reiter !== 'masse' ? 'hoehe' : e.auswahl.achse } } : e))}
            onLage={lageSetzen}
            onEntfernen={ausBibliothekEntfernen}
            onSichern={() => {
              if (!passtNicht(edRef.current)) setEd((e) => auswahlSichern(e));
            }}
            onVerwerfen={auswahlVerwerfen}
            sichernGesperrt={sichernGesperrt}
            fixiert={o.fixiert}
            onFixieren={fixieren}
            stapel={pos.anzahl >= 2 ? { modus: modusVon(ed), kannHoch: pos.index < pos.anzahl - 1, kannRunter: pos.index > 0 } : null}
            onStapelModus={(m) => setEd((e) => (e.auswahl ? { ...e, auswahl: { ...e.auswahl, modus: m } } : e))}
            onStapelHoch={() => stapelSortieren('hoch')}
            onStapelRunter={() => stapelSortieren('runter')}
            lineal={{ achse: ed.auswahl.achse, feld, wertCm: masse(o.buchId)[feld], passtNicht: sichernGesperrt }}
            onAchse={(a) => setEd((e) => (e.auswahl ? { ...e, auswahl: { ...e.auswahl, achse: a } } : e))}
            onMass={massSetzen}
            farbe={ed.auswahl.reiter === 'farbe' ? { hex: farbeVon(o.buchId) ?? standardHex(), standard: farbeVon(o.buchId) === undefined, plaetze } : undefined}
            onFarbe={(hex) => farbeSetzen(hex)}
            onFarbeStandard={() => farbeSetzen(null)}
            onPlatzTippen={platzTippen}
            onPlatzHalten={platzHalten}
            onThalia={thaliaOeffnen}
          />
        );
      } else {
        // „+ Bücher hinzufügen“ steht seit REQ-154 immer oben in der Werkzeugleiste.
        tipp = EDITOR_TIPP;
      }
    } else if (ed.werkzeug === 'bretter') {
      const min = mindestBrettabstand(ed.regal, masse);
      panel = (
        <div style={panelStil} data-bretter-werkzeug="">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: abstand('xs') }}>
            <span style={{ ...textstufe('meta'), fontWeight: 600 }}>Brettabstand</span>
            <b data-brettabstand-wert="" style={{ ...textstufe('text') }}>
              {cmText(ed.regal.einstellungen.brettabstandCm)}
            </b>
          </div>
          <input
            type="range"
            data-brettabstand-regler=""
            aria-label="Brettabstand"
            min={BRETTABSTAND_MIN_CM}
            max={BRETTABSTAND_MAX_CM}
            step={BRETTABSTAND_SCHRITT_CM}
            value={ed.regal.einstellungen.brettabstandCm}
            onChange={(ev) => {
              const e = edRef.current;
              if (!e) return;
              const r = brettabstandSetzen(e.regal, Number(ev.target.value), masse);
              if (r.begrenzt) hinweisZeigen('min');
              setEd({ ...e, regal: r.regal });
            }}
            style={{ width: '100%', accentColor: bibliothekFarbe('hauptFlaeche') }}
          />
          <div data-brettabstand-minimum={min} style={{ ...textstufe('meta'), color: bibliothekFarbe('leisteTextSchwach') }}>
            {`Minimum mit diesen Büchern: ${cmText(min)} · Luftspalt ${cmText(luftspaltCm(ed.regal.einstellungen.brettabstandCm))}`}
          </div>
          <div style={{ display: 'flex', gap: abstand('s'), marginTop: abstand('s') }}>
            <button type="button" data-bretter-hinzufuegen="" onClick={() => setEd((e) => ({ ...e, regal: brettHinzufuegen(e.regal) }))} style={leistenKnopf(true)}>
              <Ceo name="plus" farbe={bibliothekFarbe('knopfSchrift')} groesse={16} /> Brett hinzufügen
            </button>
            <button type="button" data-leere-entfernen="" disabled={!leereEntfernbar(ed.regal)} onClick={() => setEd((e) => ({ ...e, regal: leereEntfernen(e.regal) }))} style={leistenKnopf(leereEntfernbar(ed.regal))}>
              <Linie name="minus" groesse={16} /> Leere entfernen
            </button>
          </div>
        </div>
      );
    } else if (ed.werkzeug === 'funkeln') {
      tipp = EINRAEUMEN_TIPP;
      const ein = ed.einraeumen;
      const bedienbar = ein.bereich === 'alle' || !!ein.brettId;
      const einSetzen = (teil: Partial<Editor['einraeumen']>) => setEd((e) => ({ ...e, einraeumen: { ...e.einraeumen, ...teil } }));
      panel = (
        <div style={panelStil} data-einraeumen="">
          <div role="group" aria-label="Bereich" style={{ display: 'flex', gap: abstand('s'), justifyContent: 'center', marginBottom: abstand('s') }}>
            <button type="button" data-einraeumen-bereich="alle" aria-pressed={ein.bereich === 'alle'} onClick={() => einSetzen({ bereich: 'alle', brettId: null })} style={pille(ein.bereich === 'alle')}>
              Ganze Bibliothek
            </button>
            <button type="button" data-einraeumen-bereich="brett" aria-pressed={ein.bereich === 'brett'} onClick={() => einSetzen({ bereich: 'brett' })} style={pille(ein.bereich === 'brett')}>
              Ein Brett
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: abstand('s') }}>
            {SORTIERUNGEN.map((so) => (
              <button
                key={so.id}
                type="button"
                data-einraeumen-sortierung={so.id}
                disabled={!bedienbar}
                onClick={() => void sortierungAnwenden(so.id)}
                style={leistenKnopf(bedienbar)}
              >
                {so.text}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Dann nach" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: abstand('s'), marginTop: abstand('s') }}>
            <span style={{ ...textstufe('meta'), color: bibliothekFarbe('leisteTextSchwach') }}>Dann nach …</span>
            {ZWEITE_KRITERIEN.map((z) => (
              <button key={z.id} type="button" data-einraeumen-zweites={z.id} aria-pressed={ein.zweites === z.id} onClick={() => einSetzen({ zweites: z.id })} style={pille(ein.zweites === z.id)}>
                {z.text}
              </button>
            ))}
          </div>
        </div>
      );
    } else if (ed.werkzeug === 'palette') {
      panel = null;
    } else {
      panel = (
        <div data-platzhalter="werkzeug" data-platzhalter-werkzeug={ed.werkzeug} style={{ ...panelStil, ...textstufe('text'), textAlign: 'center', color: bibliothekFarbe('leisteTextSchwach') }}>
          {HINWEISE.nichtUmgesetzt}
        </div>
      );
    }
    unten = (
      // Unten im Tab, also über der Hauptnavigation; diese hält den sicheren Bereich frei (REQ-131, AK-10).
      <div data-editor-unten="" style={{ position: 'relative', zIndex: 3, padding: `0 ${abstand('s')} ${abstand('s')}` }}>
        {tipp ? (
          // Hinweis in einer Ghost-Karte (REQ-154, AK-4).
          <div data-editor-tipp="" data-ghost-karte="" style={ghostKarteStil}>
            {tipp}
          </div>
        ) : null}
        {panel}
        {/* Werkzeugleiste als Karte (REQ-154): oben „+ Bücher hinzufügen“, darunter die beschrifteten Werkzeuge. */}
        <div role="toolbar" aria-label="Werkzeuge" data-werkzeugleiste="" style={{ ...karteStil, padding: `${abstand('s')} ${abstand('s')} ${abstand('xs')}` }}>
          <button type="button" data-buecher-hinzufuegen="" onClick={buecherHinzufuegen} style={{ ...primaerPilleStil(), width: '100%' }}>
            + Bücher hinzufügen
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${WERKZEUGE.length}, minmax(0, 1fr))`, columnGap: abstand('xs'), marginTop: abstand('xs') }}>
            {WERKZEUGE.map((w) => {
              const an = ed.werkzeug === w.id;
              return (
                <button key={w.id} type="button" data-werkzeug={w.id} aria-label={w.text} aria-pressed={an} onClick={() => werkzeugWaehlen(w.id)} style={navKnopfStil}>
                  <span data-sekundaer-pille={an ? 'aktiv' : 'inaktiv'} style={sekundaerMarkeStil(an)}>
                    <Linie name={w.icon} groesse={20} />
                  </span>
                  <span data-werkzeug-beschriftung="" style={navBeschriftungStil(an)}>
                    {w.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Gegriffenes Buch bzw. gegriffener Stapel unter dem Finger (REQ-135, REQ-141).
  const gegriffenesBuch = ziehen ? buchNachId.get(ziehen.gegriffen.buchId) : undefined;
  const gegriffenGeo = ziehen ? geometrie({ objekte: ziehen.gegriffen.stapel ? [...ziehen.gegriffen.stapel] : [{ id: ziehen.gegriffen.objektId, art: 'buch', buchId: ziehen.gegriffen.buchId, brettId: '', xCm: 0, lage: ziehen.gegriffen.lage, liegtAuf: null, fixiert: false }] }, masse) : new Map<string, { x: number; y: number; w: number; h: number }>();
  const gRechtecke = [...gegriffenGeo.values()];
  const gl = gRechtecke.length ? Math.min(...gRechtecke.map((r) => r.x)) : 0;
  const gw = gRechtecke.length ? (Math.max(...gRechtecke.map((r) => r.x + r.w)) - gl) * S : 0;
  const gh = gRechtecke.length ? Math.max(...gRechtecke.map((r) => r.y + r.h)) * S : 0;
  const gegriffeneTeile = ziehen ? (ziehen.gegriffen.stapel ?? [{ id: ziehen.gegriffen.objektId, buchId: ziehen.gegriffen.buchId, lage: ziehen.gegriffen.lage }]) : [];

  return (
    <>
      <div
        ref={wurzelRef}
        data-bibliothek-regal=""
        data-editor={ed ? 'an' : 'aus'}
        style={{
          position: 'relative',
          height: '100%',
          minHeight: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          userSelect: ziehen ? 'none' : undefined,
          ...(ansicht3d && !backdrop ? { filter: UNSCHAERFE } : {}),
        }}
      >
        <div data-wand={wand.id} {...(einAnzeige?.wandBild && wand.art === 'eigenesBild' ? { 'data-wand-bild': einAnzeige.wandBild } : {})} aria-hidden="true" style={wandStil}>
          {wand.art === 'himmel' && fensterplatz ? <Himmelwand zeit={fensterplatz} /> : null}
        </div>
        {kopf}
        <div
          ref={scrollRef}
          data-regal=""
          data-brettabstand-cm={abstandCm}
          data-brettbreite-cm={ctx.brettbreiteCm.toFixed(2)}
          onClick={regalKlick}
          style={{ position: 'relative', zIndex: 2, flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: `0 ${BRETT_RAND_DP}px 24px`, scrollbarWidth: 'none' }}
        >
          {bretterDarstellung}
          {ed ? (
            <button
              type="button"
              data-plus-brett=""
              aria-label="Brett hinzufügen"
              onClick={(ev) => {
                ev.stopPropagation();
                setEd((e) => ({ ...e, regal: brettHinzufuegen(e.regal) }));
              }}
              style={{ position: 'relative', display: 'block', width: brettbreiteDp, height: 60, marginTop: 20, opacity: 0.55, border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}
            >
              <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BRETT_DICKE_DP, background: `repeating-linear-gradient(90deg, ${bibliothekFesteFarbe('plusBrettHell')} 0 10px, ${bibliothekFesteFarbe('plusBrettDunkel')} 10px 20px)` }} />
              <span style={{ position: 'absolute', left: '50%', bottom: -12, transform: 'translateX(-50%)', width: 32, height: 32, borderRadius: '50%', background: bibliothekFesteFarbe('plusKreis'), display: 'grid', placeItems: 'center' }}>
                <Ceo name="plus" farbe={bibliothekFesteFarbe('plusIcon')} groesse={18} />
              </span>
            </button>
          ) : null}
        </div>
        {ed?.aussehen ? null : unten}
        {ed?.aussehen ? (
          <AussehenAnsicht
            entwurf={ed.aussehen}
            bildUrl={wandUrl(ed.aussehen.wandBild)}
            onWand={(id) => aussehenAendern({ wand: id })}
            onBrett={(id) => aussehenAendern({ brett: id })}
            onKopfschrift={(k) => aussehenAendern({ kopfschrift: k })}
            onBildWaehlen={() => void wandBildWaehlen()}
            onSichern={aussehenSichern}
            onVerwerfen={aussehenSchliessen}
          />
        ) : null}
        {hinweis ? (
          <div
            key={hinweis.nr}
            role="status"
            data-hinweis=""
            style={{ position: 'absolute', left: '50%', bottom: 130, transform: 'translateX(-50%)', zIndex: 20, background: bibliothekFesteFarbe('hinweisFlaeche'), color: bibliothekFesteFarbe('hinweisSchrift'), padding: '10px 16px', borderRadius: 18, fontSize: schriftgroesse('meta'), maxWidth: '86%', textAlign: 'center', pointerEvents: 'none' }}
          >
            {hinweis.text}
          </div>
        ) : null}
        {menuOffen && !ed ? (
          <div data-bibliotheksmenue-aussen="" onClick={() => setMenuOffen(false)} style={{ position: 'absolute', inset: 0, zIndex: 10, background: bibliothekFesteFarbe('menueAbdunklung') }}>
            <div
              data-bibliotheksmenue=""
              role="menu"
              onClick={(ev) => ev.stopPropagation()}
              // Karte wie auf der Startseite; höchstens bis über den unteren Rand des Reiters, dann scrollbar (REQ-131, AK-10).
              style={{ ...karteStil, margin: '120px 16px 0', width: '78%', maxHeight: `calc(100% - 120px - ${abstand('l')})`, overflowY: 'auto' }}
            >
              <div style={{ ...gruppenTitelStil, marginTop: 0 }}>DEINE BIBLIOTHEKEN</div>
              {bibliotheken.map((b) => {
                const n = (daten?.zug ?? []).filter((z) => z.listeId === b.id && buchNachId.has(z.buchId)).length;
                const an = b.id === daten?.aktuelleId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={an}
                    data-bibliothek-eintrag={b.id}
                    {...(an ? { 'data-aktiv': '' } : {})}
                    onClick={() => void bibliothekWaehlen(b.id)}
                    style={menueEintragStil(true)}
                  >
                    <span style={{ flex: '1 1 auto', minWidth: 0 }}>
                      {b.name} <span style={{ ...textstufe('meta'), color: bibliothekFarbe('leisteTextSchwach') }}>{`· ${buecherAnzahlText(n)}`}</span>
                    </span>
                    <Marke aktiv={an} />
                  </button>
                );
              })}
              <button
                type="button"
                role="menuitem"
                data-bibliothek-neu=""
                onClick={() => void neueBibliothek()}
                style={menueEintragStil(true)}
              >
                <Ceo name="plus" farbe={bibliothekFarbe('leisteText')} groesse={18} /> {NEUE_BIBLIOTHEK}
              </button>
              <button
                type="button"
                role="menuitem"
                data-bibliothek-umbenennen=""
                onClick={() => {
                  setMenuOffen(false);
                  if (aktuelle) setUmbenennen({ id: aktuelle.id, name: aktuelle.name });
                }}
                style={menueEintragStil(false)}
              >
                <Linie name="stift" groesse={18} /> Umbenennen
              </button>
            </div>
          </div>
        ) : null}
      </div>
      {ziehen && gegriffenesBuch ? (
        <div
          data-gegriffen={ziehen.gegriffen.buchId}
          data-lage={ziehen.gegriffen.lage}
          {...(ziehen.ziel?.regal ? {} : { 'data-ohne-ziel': '' })}
          {...(ziehen.gegriffen.stapel ? { 'data-gegriffen-stapel': ziehen.gegriffen.stapel.length } : {})}
          style={{ position: 'fixed', zIndex: 70, left: ziehen.px - gw / 2, top: ziehen.py - gh / 2, width: gw, height: gh, pointerEvents: 'none', opacity: ziehen.ziel?.regal ? 0.9 : 0.55, filter: regalSchatten.gegriffen }}
        >
          {gegriffeneTeile.map((t) => {
            const r = gegriffenGeo.get(t.id);
            if (!r) return null;
            return (
              <div key={t.id} style={{ position: 'absolute', left: (r.x - gl) * S, bottom: r.y * S, width: r.w * S, height: r.h * S, overflow: 'hidden' }}>
                <RegalBuchFlaeche titel={buchNachId.get(t.buchId)?.titel ?? ''} lage={t.lage} bilder={bilder[t.buchId] ?? {}} breiteDp={r.w * S} hoeheDp={r.h * S} buchfarbe={farbeVon(t.buchId)} />
              </div>
            );
          })}
        </div>
      ) : null}
      {ed?.blatt && !ed.blattVersteckt && daten ? (
        <Buecherauswahl
          name={titel}
          buecher={daten.buecher}
          listen={daten.listen}
          zug={daten.zug}
          inListe={new Set(ed.liste)}
          ausgestellt={new Set(ed.regal.objekte.map((o) => o.buchId))}
          cover={cover}
          zustand={ed.blatt}
          onZustand={(z) => setEd((e) => ({ ...e, blatt: z }))}
          onSchliessen={() => setEd((e) => ({ ...e, blatt: null, blattVersteckt: false }))}
          onHinzufuegen={blattHinzufuegen}
          onGreifen={ausBlattGreifen}
          onSchon={() => hinweisZeigen('schon')}
        />
      ) : null}
      {ed ? <EditorZurueck beiZurueck={editorZurueck} /> : null}
      {zuschnittBild !== null && ed?.aussehen ? (
        <HintergrundZuschnitt
          bild={zuschnittBild}
          verhaeltnis={bildschirmVerhaeltnis(window.innerWidth, window.innerHeight)}
          onAbbrechen={() => setZuschnittBild(null)}
          onUebernehmen={wandBildUebernehmen}
        />
      ) : null}
      {ed?.rueckfrage ? (
        <RueckfragefensterOhneZurueck name={VERWERFEN_FRAGE} kennung="verwerfen" onSchliessen={() => setEd((e) => ({ ...e, rueckfrage: null }))}>
          <p style={rueckfrageTextStil}>{VERWERFEN_FRAGE}</p>
          <button type="button" data-verwerfen="" onClick={verwerfen} style={nebenKnopfStil}>
            Verwerfen
          </button>
          <button type="button" data-weiter-bearbeiten="" onClick={() => setEd((e) => ({ ...e, rueckfrage: null }))} style={hauptKnopfStil}>
            Weiter bearbeiten
          </button>
        </RueckfragefensterOhneZurueck>
      ) : null}
      {ansicht3d ? (
        <Ansicht3d
          buch={ansicht3d.buch}
          bilder={ansicht3d.bilder}
          onSchliessen={() => setAnsicht3d(null)}
          onBearbeiten={() => {
            const b = ansicht3d.buch;
            setAnsicht3d(null);
            setAnsicht({ art: 'details', buch: b, reiter: 'details' });
          }}
        />
      ) : null}
    </>
  );
}
