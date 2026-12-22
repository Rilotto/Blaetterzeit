import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import iconKamera from '@/assets/icons/icon-kamera.png';
import iconX from '@/assets/icons/icon-x.png';
import { ausgangsbild, zuschneiden } from '@/bild/bildverarbeitung';
import { verhaeltnisGleich } from '@/bild/mittigerAusschnitt';
import { standardBildquelle, type Bildquelle } from '@/bild/bildquelle';
import type { Ecken } from '@/bild/entzerren';
import { standardCoverSuche, type CoverSuche } from '@/barcode/suche';
import { regalRepositoryFuer, standardEinstellungRepository, standardListenRepository, standardRepository } from '@/buecher/buchQuelle';
import { neuesBuchInSammelbibliothek } from '@/bibliothek/sammelbibliothek';
import { bildAenderungEinreihen } from '@/buchdetails/bildWarteschlange';
import { ausVorlage, onlineCoverZuschneiden } from '@/buchdetails/automatischerZuschnitt';
import CoverSuchfenster, { coverSuchtext } from '@/onlinesuche/CoverSuchfenster';
import { autorText } from '@/domain/autor';
import Auswahlmenue, { type MenueAktion } from '@/buchdetails/Auswahlmenue';
import BlattMasse from '@/buchdetails/BlattMasse';
import BlattPreis from '@/buchdetails/BlattPreis';
import { BlattBand, BlattErschienen, BlattHinzugefuegt, BlattIsbn, BlattVerlag } from '@/buchdetails/BlattFeld';
import { AusgabeKarte } from '@/buchdetails/reiter/DetailsBereich';
import FensterFormat from '@/buchdetails/reiter/FensterFormat';
import { abschnittKopfStil } from '@/buchdetails/reiter/rezension';
import KameraAnsicht from '@/buchdetails/KameraAnsicht';
import { seitenverhaeltnis } from '@/buchdetails/masse';
import Zuschnitt from '@/buchdetails/Zuschnitt';
import Icon from '@/components/Icon';
import { datumText, type Formatangaben, type Masse } from '@/domain/ausgabe';
import type { Buch } from '@/domain/buch';
import { findeDuplikat } from '@/domain/duplikat';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import type { BookRepository, Bildvorlage, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { buchAnlegenFarbe, detailsFarbe, textstufe, bildschirmrandPx, pillenhoehe, kartenSchatten, abstand, stilRolle } from '@/theme';
import {
  buchAusEingaben,
  eingabenAusVorbelegung,
  erschienenUngueltig,
  seitenFehlen,
  seitenFiltern,
  titelFehlt,
  type Eingaben,
  type Vorbelegung,
} from './eingabe';
import DuplikatFenster from './DuplikatFenster';

export interface ManuellerEintragProps {
  /** Buchspeicher; ohne Angabe das Repository der App. */
  repository?: BookRepository;
  /** Bildspeicher für das Frontcover (REQ-019). */
  bildspeicher: ImageStore;
  /** Bildquelle (Kamera/Galerie); in Tests ersetzbar. */
  bildquelle?: Bildquelle;
  /** Schließen ohne Speichern: X, Android-Zurück-Taste, Herunterziehen am Ziehgriff (REQ-030). */
  onZurueck: () => void;
  /** Das Buch wurde angelegt (REQ-031). */
  onAngelegt: (buch: Buch) => void;
  /**
   * Rückfrage „Dieses Buch hast du schon“ → „Vorhandenes öffnen“ (REQ-126, AK-6): nichts angelegt, Eingaben verworfen,
   * das Blatt ist bereits verlassen; der Aufrufer öffnet die Buchdetails des vorhandenen Buches.
   */
  onVorhandenesOeffnen?: (buch: Buch) => void;
  /** Aktuelle Zeit für das Eintragungsdatum (REQ-041); ohne Angabe die Systemzeit. In Tests ersetzbar. */
  jetzt?: () => Date;
  /** Vorbefüllte Angaben beim Öffnen, z. B. aus einem Barcode-Treffer (REQ-062). Nur beim ersten Anzeigen gelesen. */
  vorbelegung?: Vorbelegung;
  /** Cover-Suche „Cover online suchen“ (REQ-118); ohne Angabe DNB + Open Library. In Tests ersetzbar. */
  coverSuche?: CoverSuche;
  /** Speicher der Sprachauswahl (REQ-119); ohne Angabe der des DesignAnbieters bzw. flüchtig. In Tests ersetzbar. */
  einstellungRepository?: EinstellungRepository;
  /**
   * Speicher für die Sammelbibliothek (REQ-162): jedes angelegte Buch kommt automatisch hinein. Ohne Angabe die der App
   * (Regale gekoppelt an den Listenspeicher; Einstellungen: `sammelEinstellungRepository`, sonst die der App).
   */
  listenRepository?: ListenRepository;
  regalRepository?: RegalRepository;
  sammelEinstellungRepository?: EinstellungRepository;
}

/** Blätter über dem Manuellen Eintrag für die Zeilen der Karte „Ausgabe“ (REQ-060). */
type Unterblatt = 'format' | 'masse' | 'preis' | 'verlag' | 'band' | 'isbn' | 'erschienen' | 'hinzugefuegt' | null;

type Schritt = { art: 'blatt' } | { art: 'kamera' } | { art: 'zuschnitt'; bild: string };

// Maße nach REF-buch-anlegen-02-manueller-eintrag.png (1080 px ≈ 412 dp, Faktor ≈ 2,6).
// Orientierungswerte, kein Akzeptanzkriterium.
const RAND = bildschirmrandPx;
const COVER_BREITE = 176;
const COVER_HOEHE = 256;
/** Ab dieser Zugstrecke nach unten schließt das Blatt (REQ-030, AK-11). */
export const ZUG_SCHWELLE = 80;

// Sichere Bereiche (Statusleiste, Gestenleiste) über [data-sicherer-bereich] in index.css.
const blattStil = (versatz: number): CSSProperties => ({
  position: 'fixed',
  inset: 0,
  zIndex: 20,
  boxSizing: 'border-box',
  overflowY: 'auto',
  backgroundColor: buchAnlegenFarbe('blattFlaeche'),
  transform: versatz > 0 ? `translateY(${versatz}px)` : undefined,
  transition: versatz > 0 ? undefined : 'transform 160ms ease-out',
});

const innenStil: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  paddingBottom: abstand('xl'),
};

const griffBereichStil: CSSProperties = {
  alignSelf: 'center',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  width: '96px',
  height: '28px',
  touchAction: 'none',
  cursor: 'grab',
};

const griffStil: CSSProperties = {
  width: '34px',
  height: '5px',
  borderRadius: '3px',
  backgroundColor: buchAnlegenFarbe('ziehgriff'),
};

const kopfStil: CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '44px',
  margin: `${abstand('xs')} ${RAND}px 0`,
};

const ueberschriftStil: CSSProperties = {
  margin: 0,
  ...textstufe('abschnitt'),
  fontWeight: 700,
  lineHeight: 1.2,
  color: buchAnlegenFarbe('blattUeberschrift'),
};

// X-Schaltfläche wie im Menü „Aktuelle Seite“ (REQ-024): Fläche Ghost, Rahmen GhostFrame, X Dunkelbraun.
const schliessenStil: CSSProperties = {
  position: 'absolute',
  right: 0,
  top: '50%',
  transform: 'translateY(-50%)',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: pillenhoehe,
  height: pillenhoehe,
  margin: 0,
  padding: 0,
  borderRadius: '50%',
  border: `1.5px solid ${buchAnlegenFarbe('schliessenRahmen')}`,
  backgroundColor: buchAnlegenFarbe('schliessenFlaeche'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const coverBereichStil: CSSProperties = {
  position: 'relative',
  alignSelf: 'center',
  marginTop: abstand('m'),
};

const coverFeldStil = (mitBild: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('m'),
  width: `${COVER_BREITE}px`,
  height: `${COVER_HOEHE}px`,
  margin: 0,
  padding: 0,
  overflow: 'hidden',
  borderRadius: '14px',
  border: mitBild ? 'none' : `2px dashed ${buchAnlegenFarbe('coverFeldRahmen')}`,
  backgroundColor: buchAnlegenFarbe('coverFeldFlaeche'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  color: buchAnlegenFarbe('coverFeldInhalt'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
});

const coverBildStil: CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

const karteStil: CSSProperties = {
  boxSizing: 'border-box',
  margin: `${abstand('xl')} ${RAND}px 0`,
  padding: `0 ${abstand('l')}`,
  borderRadius: '20px',
  // Weicher, warmer Schatten statt hartem Rahmen (REQ-065 AK-11).
  border: 'none',
  boxShadow: kartenSchatten,
  backgroundColor: buchAnlegenFarbe('formularFlaeche'),
};

const zeileStil = (letzte: boolean): CSSProperties => ({
  padding: `${abstand('m')} 0`,
  borderBottom: letzte ? 'none' : `1px solid ${buchAnlegenFarbe('trennlinie')}`,
});

const feldStil = (fehler: boolean): CSSProperties => ({
  display: 'block',
  minWidth: 0,
  margin: `0 calc(-1 * ${abstand('s')})`,
  padding: `0 ${abstand('s')}`,
  borderRadius: '10px',
  outline: fehler ? `2px solid ${buchAnlegenFarbe('fehler')}` : 'none',
});

const beschriftungStil = (fehler: boolean): CSSProperties => ({
  display: 'block',
  ...textstufe('label'),
  fontWeight: 500,
  lineHeight: 1.3,
  color: fehler ? buchAnlegenFarbe('fehler') : buchAnlegenFarbe('feldBeschriftung'),
});

const eingabeStil = (fehler: boolean): CSSProperties =>
  ({
    // Platzhaltertext in Tertiär (::placeholder in index.css liest diese Variable).
    '--bz-platzhalterfarbe': buchAnlegenFarbe('platzhalter'),
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    margin: `${abstand('s')} 0 0`,
    padding: 0,
    border: '2px solid transparent',
    borderWidth: '0 0 2px',
    borderColor: fehler ? buchAnlegenFarbe('fehler') : 'transparent',
    outline: 'none',
    background: 'none',
    fontFamily: 'inherit',
    ...textstufe('text'),
    lineHeight: 1.35,
    color: fehler ? buchAnlegenFarbe('fehler') : buchAnlegenFarbe('eingabe'),
  }) as CSSProperties;

const hinweisStil: CSSProperties = {
  margin: `${abstand('s')} 0 0`,
  ...textstufe('meta'),
  lineHeight: 1.3,
  color: buchAnlegenFarbe('fehler'),
};

// Eingabefeld der Zeile „Seiten“ in der Karte „Ausgabe“: rechtsbündig wie ein Zeilenwert (REQ-060).
const seitenEingabeStil = (fehler: boolean): CSSProperties =>
  ({
    '--bz-platzhalterfarbe': buchAnlegenFarbe('platzhalter'),
    flex: '1 1 auto',
    minWidth: 0,
    margin: 0,
    padding: 0,
    border: 'none',
    outline: 'none',
    background: 'none',
    fontFamily: 'inherit',
    ...textstufe('text'),
    textAlign: 'right',
    color: fehler ? buchAnlegenFarbe('fehler') : detailsFarbe('zeileWert'),
  }) as CSSProperties;

const ausgabeUeberschriftStil: CSSProperties = {
  margin: 0,
  ...textstufe('abschnitt'),
  fontWeight: 600,
  color: detailsFarbe('ueberschrift'),
};

// Pille „Hinzufügen“: immer aktiv, volles Primär (REQ-030, AK-9), wie die Pille „Sichern“.
const hinzufuegenStil: CSSProperties = {
  boxSizing: 'border-box',
  height: pillenhoehe,
  margin: `${abstand('xl')} ${RAND}px 0`,
  padding: `0 ${abstand('xl')}`,
  border: 'none',
  borderRadius: '9999px',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  backgroundColor: buchAnlegenFarbe('hinzufuegenFlaeche'),
  color: buchAnlegenFarbe('hinzufuegenSchrift'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

interface FeldProps {
  name: string;
  platzhalter: string;
  wert: string;
  onWert: (wert: string) => void;
  ziffern?: boolean;
  fehler?: boolean;
  stil?: CSSProperties;
  children?: ReactNode;
}

/** Ein Eingabefeld mit Beschriftung in Großbuchstaben (REQ-030). */
function Feld({ name, platzhalter, wert, onWert, ziffern = false, fehler = false, stil, children }: FeldProps) {
  return (
    <div style={stil}>
      <label style={feldStil(fehler)}>
        <span style={beschriftungStil(fehler)}>{name.toUpperCase()}</span>
        <input
          type="text"
          aria-label={name}
          data-bz-eingabe=""
          data-fehler={fehler ? 'true' : undefined}
          aria-invalid={fehler ? true : undefined}
          inputMode={ziffern ? 'numeric' : undefined}
          autoComplete="off"
          placeholder={platzhalter}
          value={wert}
          onChange={(e) => onWert(e.target.value)}
          style={eingabeStil(fehler)}
        />
      </label>
      {children}
    </div>
  );
}

/** Blatt „Manueller Eintrag“ (REQ-030) mit Anlegen (REQ-031, REQ-060), Cover (REQ-032) und Vorbelegung (REQ-062). */
export default function ManuellerEintrag({
  repository,
  bildspeicher,
  bildquelle,
  onZurueck,
  onAngelegt,
  onVorhandenesOeffnen,
  jetzt,
  vorbelegung,
  coverSuche,
  einstellungRepository,
  listenRepository,
  regalRepository,
  sammelEinstellungRepository,
}: ManuellerEintragProps) {
  const [coverSucheAktiv] = useState(() => coverSuche ?? standardCoverSuche());
  // Fenster „Cover online suchen“ (REQ-118) mit der Vorbelegung beim Öffnen.
  const [coverSucheText, setCoverSucheText] = useState<string | null>(null);
  const [eingaben, setEingaben] = useState<Eingaben>(() => eingabenAusVorbelegung(vorbelegung));
  const [titelHinweis, setTitelHinweis] = useState(false);
  const [seitenFehler, setSeitenFehler] = useState(false);
  const [unterblatt, setUnterblatt] = useState<Unterblatt>(null);
  const [cover, setCover] = useState<string | null>(vorbelegung?.cover ?? null);
  // Ausgangsbild des vorgemerkten Covers, aus Kamera/Galerie mit Eckpunkten (REQ-169).
  const [vorlage, setVorlage] = useState<Bildvorlage | null>(vorbelegung?.cover ? { bild: vorbelegung.cover } : null);
  // Seitenverhältnis, auf das das Cover zugeschnitten ist; null = noch nicht (übernommenes Online-Cover, REQ-115).
  const [coverVerhaeltnis, setCoverVerhaeltnis] = useState<number | null>(null);
  const [menue, setMenue] = useState(false);
  // Offene Rückfrage „Dieses Buch hast du schon“ (REQ-126): vorhandenes Buch, dessen Cover und das neue Buch.
  const [duplikat, setDuplikat] = useState<{ vorhanden: Buch; cover?: string; neu: Buch } | null>(null);
  const [schritt, setSchritt] = useState<Schritt>({ art: 'blatt' });
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const aktiv = useRef(true);
  const speichert = useRef(false);
  const kameraErgebnis = useRef<((bild: string | null) => void) | null>(null);

  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
      kameraErgebnis.current?.(null);
    };
  }, []);

  const kameraBeenden = (bild: string | null) => {
    const r = kameraErgebnis.current;
    kameraErgebnis.current = null;
    if (bild === null) setSchritt({ art: 'blatt' });
    r?.(bild);
  };

  // Zurück-Taste: aus Kamera/Zuschnitt zurück ins Blatt, sonst Blatt ohne Speichern schließen.
  const verlassen = useZurueckTaste(() => {
    // Offene Rückfrage (REQ-126, AK-7): nur das Fenster schließen, Eingaben und vorgemerkte Bilder bleiben.
    if (duplikat) {
      setDuplikat(null);
      return true;
    }
    if (schritt.art === 'kamera') {
      kameraBeenden(null);
      return true;
    }
    if (schritt.art === 'zuschnitt') {
      setSchritt({ art: 'blatt' });
      return true;
    }
    // Offenes Blatt einer Ausgabe-Zeile: nur dieses schließen, Eingaben bleiben (REQ-060).
    if (unterblatt !== null) {
      setUnterblatt(null);
      return true;
    }
    if (menue) setMenue(false);
    onZurueck();
    return false;
  });

  const schliessen = () => {
    verlassen();
    onZurueck();
  };

  const zeit = () => (jetzt ? jetzt() : new Date());
  // Anzeige „Hinzugefügt“ ohne Überschreiben: der Tag des Öffnens (REQ-060, AK-8).
  const [heute] = useState(() => datumText(jetzt ? jetzt() : new Date()));

  const aendern = (feld: 'titel' | 'vorname' | 'nachname' | 'seiten', wert: string) => {
    setEingaben((alt) => ({ ...alt, [feld]: wert }));
    // Hinweis bzw. Hervorhebung verschwinden bei der nächsten Eingabe im jeweiligen Feld (REQ-031, AK-10/AK-14; REQ-060, AK-6).
    if (feld === 'titel') setTitelHinweis(false);
    if (feld === 'seiten') setSeitenFehler(false);
  };

  /** Ergebnis eines Ausgabe-Blatts übernehmen (noch nicht speichern, REQ-060). */
  const ausgabeSetzen = (neu: Partial<Eingaben>, entfernen: (keyof Eingaben)[] = []) => {
    setEingaben((alt) => {
      const e: Eingaben = { ...alt };
      for (const k of entfernen) delete e[k];
      return { ...e, ...neu };
    });
    setUnterblatt(null);
  };

  /** Maße samt Format und Seitenzahl für Schätzwerte (REQ-077); ungültige Seitenzahl = keine. */
  const massQuelle = { ...eingaben, seitenanzahl: seitenFehlen(eingaben) ? undefined : Number(eingaben.seiten) };
  /** Cover-Seitenverhältnis aus Format und Maßen (REQ-073, REQ-077). */
  const zielVerhaeltnis = seitenverhaeltnis('cover', massQuelle);
  const coverPasst = coverVerhaeltnis !== null && verhaeltnisGleich(coverVerhaeltnis, zielVerhaeltnis);

  // Online-Cover einmal zuschneiden; nach Änderung von Format oder Maßen das Cover neu aus dem Ausgangsbild erzeugen
  // (REQ-115 AK-1/AK-7, REQ-169 AK-8).
  useEffect(() => {
    if (!cover || !vorlage || coverPasst) return;
    let laeuft = true;
    void ausVorlage(vorlage, zielVerhaeltnis)
      .catch(() => cover)
      .then((neu) => {
        if (!laeuft || !aktiv.current) return;
        setCover(neu);
        setCoverVerhaeltnis(zielVerhaeltnis);
      });
    return () => {
      laeuft = false;
    };
  }, [cover, vorlage, coverPasst, zielVerhaeltnis]);

  const masseSetzen = (m: Masse) => ausgabeSetzen(m, ['breiteMm', 'hoeheMm', 'dickeMm']);

  const formatSetzen = (a: Formatangaben) => ausgabeSetzen(a, ['format', 'unterformat', 'sonderausgabe', 'exemplar']);

  // „Hinzugefügt“: der heutige Tag gilt als nicht überschrieben – dann zählt der Zeitpunkt des Anlegens (REQ-060, AK-8).
  const hinzugefuegtSetzen = (datum: string) =>
    datum === datumText(zeit()) ? ausgabeSetzen({}, ['hinzugefuegt']) : ausgabeSetzen({ hinzugefuegt: datum });

  const hinzufuegen = async () => {
    if (speichert.current) return;
    const ohneTitel = titelFehlt(eingaben);
    // „Erschienen“ wird schon im Blatt geprüft (REQ-060, REQ-092); hier nur zur Sicherheit.
    const falschesErschienen = erschienenUngueltig(eingaben, zeit());
    const ohneSeiten = seitenFehlen(eingaben);
    setTitelHinweis(ohneTitel);
    setSeitenFehler(ohneSeiten);
    if (ohneTitel || falschesErschienen || ohneSeiten) return;
    speichert.current = true;
    try {
      const buch = buchAusEingaben(eingaben, zeit());
      const repo = repository ?? (await standardRepository());
      // Duplikatsprüfung vor dem Anlegen (REQ-126); ist die Liste nicht lesbar, wird ohne Rückfrage angelegt.
      const vorhanden = findeDuplikat(
        buch,
        await repo.list().catch((fehler: unknown) => {
          console.warn('Duplikatsprüfung nicht möglich:', fehler);
          return [];
        }),
      );
      if (vorhanden) {
        const vorhandenesCover = (await bildspeicher.get(vorhanden.id, 'cover').catch(() => undefined)) ?? vorhanden.cover;
        if (aktiv.current) setDuplikat({ vorhanden, cover: vorhandenesCover, neu: buch });
        return;
      }
      await anlegen(buch, repo);
    } finally {
      speichert.current = false;
    }
  };

  /** Legt das Buch samt vorgemerktem Cover an (REQ-031, REQ-032), danach weiter zu den Buchdetails. */
  const anlegen = async (buch: Buch, repo: BookRepository) => {
    await repo.save(buch);
    // Jedes neue Buch kommt automatisch in die Sammelbibliothek (REQ-162), ohne Hinweis; Fehler halten das Anlegen nicht auf.
    const listen = listenRepository ?? standardListenRepository();
    await neuesBuchInSammelbibliothek(buch.id, {
      buecher: repo,
      listen,
      regale: regalRepository ?? regalRepositoryFuer(listen),
      einstellungen: sammelEinstellungRepository ?? standardEinstellungRepository(),
    }).catch((fehler: unknown) => console.warn('Buch nicht in die Sammelbibliothek aufgenommen:', fehler));
    // Noch nicht passend zugeschnittenes Cover vor dem Speichern zuschneiden (REQ-115, AK-7).
    const coverBild = cover && vorlage && !coverPasst ? await ausVorlage(vorlage, zielVerhaeltnis).catch(() => cover) : cover;
    if (coverBild) {
      const mitVorlage = vorlage ? { ...vorlage, bild: await ausgangsbild(vorlage.bild) } : undefined;
      await bildAenderungEinreihen(bildspeicher, buch.id, () => bildspeicher.put(buch.id, 'cover', coverBild, mitVorlage)).catch((fehler: unknown) => {
        console.warn('Cover konnte nicht gespeichert werden:', fehler);
      });
    }
    if (!aktiv.current) return;
    verlassen();
    onAngelegt(buch);
  };

  // „Trotzdem anlegen“ (REQ-126, AK-5): genau wie ohne Duplikat, mit allen Eingaben und vorgemerkten Bildern.
  const trotzdemAnlegen = async () => {
    if (!duplikat || speichert.current) return;
    const { neu } = duplikat;
    setDuplikat(null);
    speichert.current = true;
    try {
      await anlegen(neu, repository ?? (await standardRepository()));
    } finally {
      speichert.current = false;
    }
  };

  // „Vorhandenes öffnen“ (REQ-126, AK-6): nichts anlegen, Eingaben verwerfen, Blatt schließen.
  const vorhandenesOeffnen = () => {
    if (!duplikat) return;
    const { vorhanden } = duplikat;
    setDuplikat(null);
    verlassen();
    if (onVorhandenesOeffnen) onVorhandenesOeffnen(vorhanden);
    else onZurueck();
  };

  // Standard-Bildquelle: „Scannen“ zeigt die Kameraansicht der App (wie in den Buchdetails, REQ-016).
  const kameraAnzeigen = () =>
    new Promise<string | null>((resolve) => {
      kameraErgebnis.current = resolve;
      setSchritt({ art: 'kamera' });
    });
  const quelle = (): Bildquelle => bildquelle ?? standardBildquelle(kameraAnzeigen);

  const bildHolen = async (holen: () => Promise<string | null>) => {
    let bild: string | null = null;
    try {
      bild = await holen();
    } catch {
      bild = null;
    }
    if (!aktiv.current) return;
    // Abbruch: zurück ins Blatt, Eingaben und vorgemerktes Bild bleiben (REQ-032).
    setSchritt(bild ? { art: 'zuschnitt', bild } : { art: 'blatt' });
  };

  const aktion = async (a: MenueAktion) => {
    switch (a) {
      case 'scannen':
        setMenue(false);
        await bildHolen(() => quelle().scannen());
        return;
      case 'galerie':
        setMenue(false);
        await bildHolen(() => quelle().galerie());
        return;
      case 'online':
        // „Cover online suchen“ (REQ-118, REQ-032 AK-6): Vorbelegung aus den eingetippten Angaben.
        setMenue(false);
        setCoverSucheText(coverSuchtext({ ...eingaben, autor: autorText(eingaben) }));
        return;
      case 'entfernen':
        setCover(null);
        setVorlage(null);
        setMenue(false);
        return;
    }
  };

  // Online-Cover vormerken (REQ-118, AK-14): nach REQ-115 zugeschnitten; gespeichert wird erst mit „Hinzufügen“.
  const onlineCoverVormerken = async (bild: string) => {
    setCoverSucheText(null);
    const verhaeltnis = zielVerhaeltnis;
    const ergebnis = await onlineCoverZuschneiden(bild, massQuelle);
    if (!aktiv.current) return;
    setVorlage({ bild });
    setCoverVerhaeltnis(verhaeltnis);
    setCover(ergebnis);
  };

  const zuschnittBestaetigen = async (bild: string, ecken: Ecken) => {
    const ergebnis = await zuschneiden(bild, ecken, zielVerhaeltnis).catch(() => bild);
    setCoverVerhaeltnis(zielVerhaeltnis);
    if (!aktiv.current) return;
    setVorlage({ bild, ecken });
    setCover(ergebnis);
    setSchritt({ art: 'blatt' });
  };

  // Herunterziehen am Ziehgriff (REQ-030, AK-11); bloßes Antippen schließt nicht (AK-8).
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
    // Maßgeblich ist die größere Strecke aus letzter Bewegung und Loslassen.
    const strecke = Math.max(zug.current.strecke, e.clientY - zug.current.start);
    zug.current = null;
    if (Number.isFinite(strecke) && strecke >= ZUG_SCHWELLE) {
      schliessen();
      return;
    }
    setVersatz(0);
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };

  if (schritt.art === 'kamera') {
    return <KameraAnsicht onFoto={(bild) => kameraBeenden(bild)} onZurueck={() => kameraBeenden(null)} />;
  }
  if (schritt.art === 'zuschnitt') {
    const { bild } = schritt;
    return (
      <Zuschnitt
        bild={bild}
        bereich="cover"
        masse={massQuelle}
        onBestaetigen={(ecken) => zuschnittBestaetigen(bild, ecken)}
        onZurueck={() => setSchritt({ art: 'blatt' })}
      />
    );
  }

  return (
    <>
    <div role="dialog" aria-modal="true" aria-label="Manueller Eintrag" data-sicherer-bereich="" {...stilRolle('blatt')} style={blattStil(versatz)}>
      <div style={innenStil}>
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
        <div style={kopfStil}>
          <h2 style={ueberschriftStil}>
            Manueller Eintrag
          </h2>
          <button type="button" aria-label="Schließen" onClick={schliessen} style={schliessenStil}>
            <Icon datei="icon-x.png" url={iconX} farbe={buchAnlegenFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        <div style={coverBereichStil}>
          <button
            type="button"
            data-cover-hinzufuegen=""
            aria-label="Cover hinzufügen"
            onClick={() => setMenue(true)}
            style={coverFeldStil(cover !== null)}
          >
            {cover ? (
              <img data-cover-vorschau="" src={cover} alt="" style={coverBildStil} />
            ) : (
              <>
                <Icon datei="icon-kamera.png" url={iconKamera} farbe={buchAnlegenFarbe('coverFeldInhalt')} groesse={30} />
                <span>Cover hinzufügen</span>
              </>
            )}
          </button>
          {menue ? (
            <Auswahlmenue
              oben={COVER_HOEHE + 8}
              mitEntfernen={cover !== null}
              onAktion={(a) => void aktion(a)}
              onSchliessen={() => setMenue(false)}
            />
          ) : null}
        </div>

        <div data-formular-karte="" {...stilRolle('karte')} style={karteStil}>
          <Feld
            name="Titel"
            platzhalter="Buchtitel"
            wert={eingaben.titel}
            onWert={(w) => aendern('titel', w)}
            stil={zeileStil(false)}
          >
            {titelHinweis ? (
              <p role="alert" style={hinweisStil}>
                Bitte gib einen Titel ein
              </p>
            ) : null}
          </Feld>
          {/* Kein Feld „JAHR“ mehr: die Erscheinungsangabe steht nur in „Erschienen“ (REQ-092, AK-9). */}
          {/* Autor als Vor- und Nachname, in dieser Reihenfolge (REQ-156). */}
          <Feld name="Vorname" platzhalter="Vorname" wert={eingaben.vorname} onWert={(w) => aendern('vorname', w)} stil={zeileStil(false)} />
          <Feld name="Nachname" platzhalter="Nachname" wert={eingaben.nachname} onWert={(w) => aendern('nachname', w)} stil={zeileStil(true)} />
        </div>

        {/* Karte „Ausgabe“ wie im Reiter „Details“, ohne „Fotos“ (REQ-060, AK-1). */}
        <section aria-label="Ausgabe" data-eintrag-ausgabe="">
          <div style={abschnittKopfStil}>
            <h3 style={ausgabeUeberschriftStil}>Ausgabe</h3>
          </div>
          <AusgabeKarte
            ohneFotos
            angaben={massQuelle}
            werte={{ erschienen: eingaben.erschienen ?? '', hinzugefuegt: eingaben.hinzugefuegt ?? heute }}
            seitenFehler={seitenFehler}
            seitenEingabe={
              <input
                type="text"
                aria-label="Seiten"
                data-bz-eingabe=""
                data-seiten-eingabe=""
                data-fehler={seitenFehler ? 'true' : undefined}
                aria-invalid={seitenFehler ? true : undefined}
                inputMode="numeric"
                autoComplete="off"
                placeholder="496"
                value={eingaben.seiten}
                onChange={(e) => aendern('seiten', seitenFiltern(e.target.value))}
                style={seitenEingabeStil(seitenFehler)}
              />
            }
            onZeile={{
              format: () => setUnterblatt('format'),
              masse: () => setUnterblatt('masse'),
              exemplar: () => setUnterblatt('format'),
              band: () => setUnterblatt('band'),
              sonderausgabe: () => setUnterblatt('format'),
              preis: () => setUnterblatt('preis'),
              verlag: () => setUnterblatt('verlag'),
              erschienen: () => setUnterblatt('erschienen'),
              isbn: () => setUnterblatt('isbn'),
              hinzugefuegt: () => setUnterblatt('hinzugefuegt'),
            }}
          />
        </section>

        <button type="button" data-hinzufuegen="" onClick={() => void hinzufuegen()} style={hinzufuegenStil}>
          Hinzufügen
        </button>
      </div>
      {unterblatt === 'format' ? (
        <FensterFormat
          start={{ format: eingaben.format, unterformat: eingaben.unterformat, sonderausgabe: eingaben.sonderausgabe, exemplar: eingaben.exemplar }}
          onSichern={formatSetzen}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'masse' ? (
        <BlattMasse
          masse={massQuelle}
          onSichern={masseSetzen}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'preis' ? (
        <BlattPreis
          preisCent={eingaben.preisCent}
          onSichern={(preisCent) => (preisCent === undefined ? ausgabeSetzen({}, ['preisCent']) : ausgabeSetzen({ preisCent }))}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'verlag' ? (
        <BlattVerlag
          verlag={eingaben.verlag}
          onSichern={(verlag) => (verlag ? ausgabeSetzen({ verlag }) : ausgabeSetzen({}, ['verlag']))}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'band' ? (
        // Zeile „Band“ wie in den Buchdetails (REQ-112, AK-8); der Wert wird mit dem Buch angelegt.
        <BlattBand
          band={eingaben.bandnummer}
          onSichern={(bandnummer) => (bandnummer === undefined ? ausgabeSetzen({}, ['bandnummer']) : ausgabeSetzen({ bandnummer }))}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'isbn' ? (
        <BlattIsbn
          isbn={eingaben.isbn}
          onSichern={(isbn) => (isbn ? ausgabeSetzen({ isbn }) : ausgabeSetzen({}, ['isbn']))}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'erschienen' ? (
        <BlattErschienen
          erschienen={eingaben.erschienen}
          jetzt={zeit}
          onSichern={(erschienen) => (erschienen ? ausgabeSetzen({ erschienen }) : ausgabeSetzen({}, ['erschienen']))}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
      {unterblatt === 'hinzugefuegt' ? (
        <BlattHinzugefuegt
          startDatum={eingaben.hinzugefuegt}
          jetzt={zeit}
          onSichern={hinzugefuegtSetzen}
          onSchliessen={() => setUnterblatt(null)}
        />
      ) : null}
    </div>
    {duplikat ? (
      <DuplikatFenster
        vorhanden={duplikat.vorhanden}
        cover={duplikat.cover}
        onTrotzdemAnlegen={() => void trotzdemAnlegen()}
        onVorhandenesOeffnen={vorhandenesOeffnen}
        onAbbrechen={() => setDuplikat(null)}
      />
    ) : null}
    {coverSucheText !== null ? (
      <CoverSuchfenster
        suche={coverSucheAktiv}
        vorbelegung={coverSucheText}
        zusatz={{ titel: eingaben.titel, autor: autorText(eingaben) }}
        einstellungRepository={einstellungRepository}
        onZurueck={() => setCoverSucheText(null)}
        onWahl={(bild) => void onlineCoverVormerken(bild)}
      />
    ) : null}
    </>
  );
}
