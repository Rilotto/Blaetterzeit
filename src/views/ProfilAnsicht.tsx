import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import FensterVersionsinfo from '@/aenderungen/FensterVersionsinfo';
import BlattFeld from '@/buchdetails/BlattFeld';
import { KartenZeile, karteDetails } from '@/buchdetails/reiter/DetailsBereich';
import { useDesign, useElixier, useFensterplatz } from '@/design/designwahl';
import Exlibris from '@/elixier/Exlibris';
import HausSzene from '@/fensterplatz/HausSzene';
import { ladeBuecher, standardProfilRepository } from '@/buecher/buchQuelle';
import { betragText, bibliothekswertCent } from '@/domain/bibliothekswert';
import type { Buch } from '@/domain/buch';
import { KARTENSTIL_NAMEN, kartenstilAus, type Kartenstil } from '@/domain/figuren';
import { jahreszielPruefen, jahreszielWertText, jahreszielZeileText, nameBereinigt } from '@/domain/startseite';
import { useUhr } from '@/plattform/uhr';
import { APP_VERSION, versionAnzeige } from '@/plattform/version';
import { standardBildquelle, type Bildquelle } from '@/bild/bildquelle';
import { standardBildspeicher } from '@/buecher/buchQuelle';
import BlattStartseite, { STARTSEITE_TITEL } from '@/profil/BlattStartseite';
import { STANDARD_START_EINSTELLUNGEN, startEinstellungenLaden, startEinstellungenSpeichern, type StartEinstellungen } from '@/start/startEinstellungen';
import FensterBuchschatten from '@/profil/FensterBuchschatten';
import FensterCharakterkarten from '@/profil/FensterCharakterkarten';
import FensterDesign from '@/profil/FensterDesign';
import FensterHintergrundbild from '@/profil/FensterHintergrundbild';
import { bildschirmVerhaeltnis, hintergrundWert, useHintergrundSteuerung, useHintergrundZustand } from '@/profil/hintergrundbild';
import FensterLogo from '@/profil/FensterLogo';
import FensterAutorennamen from '@/profil/FensterAutorennamen';
import { AUTORFORMAT_SCHLUESSEL } from '@/design/designwahl';
import { autorformatName, istAutorformat, type Autorformat } from '@/domain/autor';
import FensterRegalbretter from '@/profil/FensterRegalbretter';
import { STANDARD_AUSSEHEN, standardAussehenLaden, standardAussehenSpeichern, type Aussehen } from '@/bibliothek/aussehen';
import { regalVarianteLaden, regalVarianteSpeichern, STANDARD_REGAL_VARIANTE, type RegalVariante } from '@/regal/regal';
import { logoLaden, logoUebernehmen, standardLogoWechsler, type LogoWechsler } from '@/profil/logoWechsel';
import { LOGO_NAMEN, STANDARD_LOGO, type LogoId } from '@/profil/logos';
import { InMemoryEinstellungRepository, type BookRepository, type EinstellungRepository, type ImageStore, type ProfilRepository } from '@/storage';
import { abstand, bildschirmrand, farbdesigns, rezensionFarbe, schriftAnzeige, stile, stilRolle, ueberschrift, ueberschriftAttr } from '@/theme';

/**
 * Volle Breite (REQ-066 AK-4): Die Seite selbst hat keinen seitlichen Innenabstand. Die Karten bringen wie in den
 * Buchdetails ihren Außenabstand `bildschirmrand` mit, die Überschriften denselben Wert als Innenabstand. So liegen
 * Karten und Zeilen genau einen Bildschirmrand vom Rand entfernt wie die Inhalte der Seite „Bücher“.
 */
const seiteStil: CSSProperties = { padding: `${abstand('xl')} 0` };

/** Abschnittsüberschriften „Du“, „Deine Bibliothek“, „App“ in der Stufe „Label“ (REQ-066 AK-1, REQ-121 AK-1). */
const ueberschriftStil: CSSProperties = {
  margin: `0 0 ${abstand('s')}`,
  padding: `0 ${bildschirmrand}`,
  ...ueberschrift('label'),
  fontWeight: 700,
  color: rezensionFarbe('abschnittsueberschrift'),
};

const abschnittAbstand: CSSProperties = { marginTop: abstand('xl') };

interface Props {
  /** Speicher des Namens (REQ-107); ohne Angabe der der App. In Tests ersetzbar. */
  profilRepository?: ProfilRepository;
  /** Version der App (REQ-113); ohne Angabe die aus package.json (Build). Nur für Tests ersetzbar. */
  appVersion?: string;
  /** Buchspeicher für „Aktueller Wert“ (REQ-121); ohne Angabe das Repository der App. In Tests ersetzbar. */
  repository?: BookRepository;
  /** Launcher-Icon-Wechsel (REQ-122); ohne Angabe der der Plattform (Android-Plugin bzw. Web: nur speichern). In Tests ersetzbar. */
  logoWechsler?: LogoWechsler;
  /** Speicher der Logo-Wahl (REQ-122); ohne Angabe der Einstellungsspeicher der App (DesignAnbieter). In Tests ersetzbar. */
  einstellungRepository?: EinstellungRepository;
  /** Uhr für das laufende Jahr der Zeile „Jahresziel <Jahr>“ (REQ-121); ohne Angabe die des UhrAnbieters. */
  jetzt?: () => Date;
  /** Galerie für „Bild hinzufügen“ (REQ-128, REQ-016); ohne Angabe die der Plattform. In Tests ersetzbar. */
  bildquelle?: Pick<Bildquelle, 'galerie'>;
  /** Bildablage der Hintergrundbilder ohne App-Anbieter (REQ-128); in der App gilt die der App. In Tests ersetzbar. */
  bildspeicher?: ImageStore;
}

/**
 * Zielansicht des Menüpunkts „Profil“: Abschnitt „Du“ mit Zeile „Name“ (REQ-107), Abschnitt „Deine Bibliothek“ mit
 * Zeilen „Aktueller Wert“ und „Jahresziel <Jahr>“ (REQ-121) und Abschnitt „App“ mit Zeilen „Design“ (REQ-066),
 * „Hintergrundbild“ (REQ-128), „Regalbretter“ (REQ-125), „Charakterkarten“ (REQ-195), „Buchschatten“ (REQ-157), „Deine Startseite“ (REQ-178), „Logo“ (REQ-122), „Autorennamen“ (REQ-156) und „Versionsinfo“ (REQ-113).
 */
export default function ProfilAnsicht({
  profilRepository,
  appVersion = APP_VERSION,
  repository,
  logoWechsler,
  einstellungRepository,
  jetzt,
  bildquelle,
  bildspeicher,
}: Props = {}) {
  const kontextUhr = useUhr();
  const fensterplatz = useFensterplatz();
  const elixier = useElixier();
  const jahr = (jetzt ?? kontextUhr)().getFullYear();
  const { farbdesign, schriftUeberschrift, schriftText, stil, fenster, einstellungRepository: designEinstellungen, autorformat: kontextAutorformat, autorformatWaehlen } = useDesign();
  // Logo-Wahl (REQ-122) über die Repository-Schnittstelle (ADR-0002); ohne Anbieter (Tests) im Arbeitsspeicher.
  const einstellungen = useMemo(
    () => einstellungRepository ?? designEinstellungen ?? new InMemoryEinstellungRepository(),
    [einstellungRepository, designEinstellungen],
  );
  const wechsler = useMemo(() => logoWechsler ?? standardLogoWechsler(), [logoWechsler]);
  const [logo, setLogo] = useState<LogoId>(STANDARD_LOGO);
  const [logoOffen, setLogoOffen] = useState(false);
  const [versionsinfoOffen, setVersionsinfoOffen] = useState(false);
  const logoGewaehlt = useRef(false);
  useEffect(() => {
    let aktiv = true;
    logoLaden(einstellungen, wechsler).then(
      (id) => aktiv && !logoGewaehlt.current && setLogo(id),
      (f: unknown) => console.warn('Logo nicht lesbar:', f),
    );
    return () => {
      aktiv = false;
    };
  }, [einstellungen, wechsler]);
  const logoWaehlen = (id: LogoId) => {
    if (id === logo) return;
    const vorher = logo;
    logoGewaehlt.current = true;
    setLogo(id);
    void logoUebernehmen(id, vorher, einstellungen, wechsler).catch((f: unknown) => console.warn('Logo nicht umgestellt:', f));
  };
  // Anzeigeformat „Autorennamen“ (REQ-156): app-weit über den DesignAnbieter; ohne Anbieter (Tests) bzw. mit eigenem
  // Speicher zusätzlich hier gelesen und gespeichert.
  const [autorformat, setAutorformat] = useState<Autorformat>(kontextAutorformat);
  const [autorennamenOffen, setAutorennamenOffen] = useState(false);
  const autorformatGewaehlt = useRef(false);
  useEffect(() => {
    if (!autorformatGewaehlt.current) setAutorformat(kontextAutorformat);
  }, [kontextAutorformat]);
  useEffect(() => {
    let aktiv = true;
    void einstellungen
      .lesen(AUTORFORMAT_SCHLUESSEL)
      .then((f) => aktiv && !autorformatGewaehlt.current && istAutorformat(f) && setAutorformat(f))
      .catch((f: unknown) => console.warn('Autorennamen nicht lesbar:', f));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  const autorformatSetzen = (f: Autorformat) => {
    autorformatGewaehlt.current = true;
    setAutorformat(f);
    autorformatWaehlen(f);
    if (einstellungen !== designEinstellungen) {
      void einstellungen.speichern(AUTORFORMAT_SCHLUESSEL, f).catch((x: unknown) => console.warn('Autorennamen nicht gespeichert:', x));
    }
  };
  // Variante des Regalbretts „Bücherziel“ (REQ-125) über die Repository-Schnittstelle (ADR-0002).
  const [regal, setRegal] = useState<RegalVariante>(STANDARD_REGAL_VARIANTE);
  const [regalOffen, setRegalOffen] = useState(false);
  const regalGewaehlt = useRef(false);
  useEffect(() => {
    let aktiv = true;
    void regalVarianteLaden(einstellungen).then((v) => aktiv && !regalGewaehlt.current && setRegal(v));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  const regalWaehlen = (v: RegalVariante) => {
    regalGewaehlt.current = true;
    setRegal(v);
    void regalVarianteSpeichern(einstellungen, v).catch((f: unknown) => console.warn('Regalbrett nicht gespeichert:', f));
  };
  // Stil der Karten von Figuren, Orten und Szenen (REQ-195) über die Repository-Schnittstelle (ADR-0002).
  const [kartenstil, setKartenstil] = useState<Kartenstil>(kartenstilAus(undefined));
  const [kartenstilOffen, setKartenstilOffen] = useState(false);
  const kartenstilGewaehlt = useRef(false);
  useEffect(() => {
    let aktiv = true;
    void einstellungen
      .lesen('kartenstil')
      .then((s) => aktiv && !kartenstilGewaehlt.current && setKartenstil(kartenstilAus(s)))
      .catch((f: unknown) => console.warn('Kartenstil nicht lesbar:', f));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  const kartenstilWaehlen = (s: Kartenstil) => {
    kartenstilGewaehlt.current = true;
    setKartenstil(s);
    void einstellungen.speichern('kartenstil', s).catch((f: unknown) => console.warn('Kartenstil nicht gespeichert:', f));
  };
  // Standard-Aussehen neuer Bibliotheken (REQ-148) über die Repository-Schnittstelle (ADR-0002).
  const [bibAussehen, setBibAussehen] = useState<Aussehen>(STANDARD_AUSSEHEN);
  const bibGewaehlt = useRef(false);
  useEffect(() => {
    let aktiv = true;
    void standardAussehenLaden(einstellungen).then((a) => aktiv && !bibGewaehlt.current && setBibAussehen(a));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  const bibAussehenWaehlen = (a: Aussehen) => {
    bibGewaehlt.current = true;
    setBibAussehen(a);
    void standardAussehenSpeichern(einstellungen, a).catch((f: unknown) => console.warn('Standard-Aussehen nicht gespeichert:', f));
  };
  // Hintergrundbild (REQ-128): Steuerung der App bzw. ohne Anbieter eine eigene über dieselben Schnittstellen.
  const hintergrund = useHintergrundSteuerung(einstellungen, () => bildspeicher ?? standardBildspeicher());
  const hintergrundZustand = useHintergrundZustand(hintergrund);
  const [hintergrundOffen, setHintergrundOffen] = useState(false);
  const galerie = useMemo(() => bildquelle ?? standardBildquelle(async () => null), [bildquelle]);
  const profil = useMemo(() => profilRepository ?? standardProfilRepository(), [profilRepository]);
  // Jahresziel des laufenden Jahres (REQ-121, AK-7; Blatt aus REQ-104).
  const [ziel, setZiel] = useState<number | undefined>(undefined);
  const [zielOffen, setZielOffen] = useState(false);
  useEffect(() => {
    let aktiv = true;
    profil.jahreszielLesen(jahr).then(
      (z) => aktiv && setZiel(z),
      (f: unknown) => console.warn('Jahresziel nicht lesbar:', f),
    );
    return () => {
      aktiv = false;
    };
  }, [profil, jahr]);
  const jahreszielSichern = (wert: string) => {
    const neu = wert === '' ? undefined : Number(wert);
    setZiel(neu);
    setZielOffen(false);
    void profil.jahreszielSpeichern(jahr, neu).catch((f: unknown) => console.warn('Jahresziel nicht gespeichert:', f));
  };
  const [offen, setOffen] = useState(false);
  // Fenster „Buchschatten“ (REQ-157).
  const [schattenOffen, setSchattenOffen] = useState(false);
  // Blatt „Deine Startseite“ (REQ-178) samt Sortierung der Wunschliste (REQ-179); `undefined`, solange geladen wird.
  const [startseite, setStartseite] = useState<StartEinstellungen | undefined>(undefined);
  const [startseiteOffen, setStartseiteOffen] = useState(false);
  useEffect(() => {
    let aktiv = true;
    void startEinstellungenLaden(einstellungen).then((s) => aktiv && setStartseite(s));
    return () => {
      aktiv = false;
    };
  }, [einstellungen]);
  const startseiteSpeichern = (neu: StartEinstellungen) => {
    setStartseite(neu);
    setStartseiteOffen(false);
    void startEinstellungenSpeichern(einstellungen, neu).catch((f: unknown) => console.warn('Startseite nicht gespeichert:', f));
  };
  const [name, setName] = useState<string | undefined>(undefined);
  const [nameOffen, setNameOffen] = useState(false);
  useEffect(() => {
    let aktiv = true;
    profil.nameLesen().then(
      (n) => aktiv && setName(n),
      (f: unknown) => console.warn('Name nicht lesbar:', f),
    );
    return () => {
      aktiv = false;
    };
  }, [profil]);
  // Bücher über die Repository-Schnittstelle (ADR-0002), bei jedem Öffnen der Seite neu gelesen (REQ-121 AK-5).
  const [buecher, setBuecher] = useState<Buch[]>([]);
  useEffect(() => {
    let aktiv = true;
    (repository ? repository.list() : ladeBuecher()).then(
      (b) => aktiv && setBuecher(b),
      (f: unknown) => console.warn('Bücher nicht lesbar:', f),
    );
    return () => {
      aktiv = false;
    };
  }, [repository]);
  const wert = betragText(bibliothekswertCent(buecher));
  const nameSichern = (eingabe: string) => {
    const neu = nameBereinigt(eingabe);
    setName(neu);
    setNameOffen(false);
    void profil.nameSpeichern(neu).catch((f: unknown) => console.warn('Name nicht gespeichert:', f));
  };
  return (
    <div data-profil-seite="" style={fensterplatz || elixier ? { ...seiteStil, paddingTop: 0 } : seiteStil}>
      {fensterplatz ? <HausSzene zeit={fensterplatz} name={name} /> : elixier ? <Exlibris name={name} /> : null}
      <section aria-label="Du" data-profil-abschnitt="du" style={fensterplatz || elixier ? { marginTop: abstand('l') } : undefined}>
        <h2 data-profil-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
          Du
        </h2>
        {/* Eigene Kennung der Zeile: Karte „App“ bleibt die einzige [data-profil-karte] mit genau einer [data-profil-zeile] (REQ-066, AK-1). */}
        <div data-profil-karte-du="" {...stilRolle('karte')} style={karteDetails}>
          <KartenZeile
            zeilenAttribute={{ 'data-profil-name-zeile': '' }}
            anzeigeAttribute={{ 'data-name-anzeige': '' }}
            beschriftung="Name"
            wert={name ?? ''}
            pfeil
            letzte
            onAntippen={() => setNameOffen(true)}
          />
        </div>
      </section>
      <section aria-label="Deine Bibliothek" data-profil-abschnitt="bibliothek" style={abschnittAbstand}>
        <h2 data-profil-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
          Deine Bibliothek
        </h2>
        {/* Nur Anzeige (REQ-121 AK-6), gestaltet wie die Zeilen der Karte „App“, ohne Pfeil; eigene Kennung, damit [data-profil-karte] die Karte „App“ bleibt. */}
        <div data-profil-karte-bibliothek="" {...(elixier ? { 'data-pergament': '' } : {})} {...stilRolle('karte')} style={karteDetails}>
          <KartenZeile
            zeilenAttribute={{ 'data-profil-bibliothek-zeile': 'wert' }}
            anzeigeAttribute={{ 'data-bibliothekswert': '' }}
            beschriftung="Aktueller Wert"
            wert={wert}
            nurAnzeige
          />
          {/* Jahresziel (REQ-121, AK-7): öffnet das Blatt „Jahresziel festlegen“ aus REQ-104. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-bibliothek-zeile': 'jahresziel' }}
            anzeigeAttribute={{ 'data-jahresziel-anzeige': '' }}
            beschriftung={jahreszielZeileText(jahr)}
            wert={`${jahreszielWertText(ziel)} `}
            pfeil
            letzte
            onAntippen={() => setZielOffen(true)}
          />
        </div>
      </section>
      <section aria-label="App" data-profil-abschnitt="app" style={abschnittAbstand}>
        <h2 data-profil-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
          App
        </h2>
        {/* Karte und Zeile exakt wie die Karte „Ausgabe“ der Buchdetails (gleiche Komponente und Stile). */}
        <div data-profil-karte="" {...stilRolle('karte')} style={karteDetails}>
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'design' }}
            anzeigeAttribute={{ 'data-design-anzeige': '' }}
            beschriftung="Design"
            // Mit den eigenen Farben der Stile „Fensterplatz“ (REQ-200) und „Elixier“ (REQ-204) gilt kein Farbdesign.
            wert={`${elixier || (fensterplatz && fenster.farben === 'eigene') ? '' : `${farbdesigns[farbdesign].name} · `}${schriftAnzeige(schriftUeberschrift, schriftText)} · ${stile[stil].name} `}
            pfeil
            onAntippen={() => setOffen(true)}
          />
          {/* Hintergrundbild (REQ-128): direkt unter „Design“, Wert „Kein Bild“ bzw. „Eigenes Bild“ mit Pfeil. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'hintergrundbild' }}
            anzeigeAttribute={{ 'data-hintergrundbild-anzeige': '' }}
            beschriftung="Hintergrundbild"
            wert={`${hintergrundWert(hintergrundZustand)} `}
            pfeil
            onAntippen={() => setHintergrundOffen(true)}
          />
          {/* Regalbretter (REQ-125): zwischen „Hintergrundbild“ und „Charakterkarten“, mit Pfeil, ohne Wert. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'regalbretter' }}
            beschriftung="Regalbretter"
            wert=""
            pfeil
            onAntippen={() => setRegalOffen(true)}
          />
          {/* Charakterkarten (REQ-195): zwischen „Regalbretter“ und „Buchschatten“, gewählter Stil mit Pfeil. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'charakterkarten' }}
            anzeigeAttribute={{ 'data-kartenstil-anzeige': '' }}
            beschriftung="Charakterkarten"
            wert={`${KARTENSTIL_NAMEN[kartenstil]} `}
            pfeil
            onAntippen={() => setKartenstilOffen(true)}
          />
          {/* Buchschatten (REQ-157): zwischen „Charakterkarten“ und „Deine Startseite“, mit Pfeil, ohne Wert. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'buchschatten' }}
            beschriftung="Buchschatten"
            wert=""
            pfeil
            onAntippen={() => setSchattenOffen(true)}
          />
          {/* Deine Startseite (REQ-178): zwischen „Buchschatten“ und „Logo“, mit Pfeil, ohne Wert. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'deine-startseite' }}
            beschriftung={STARTSEITE_TITEL}
            wert=""
            pfeil
            onAntippen={() => setStartseiteOffen(true)}
          />
          {/* Logo (REQ-122): aktive Wahl mit Pfeil, öffnet das Fenster „Logo“. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'logo' }}
            anzeigeAttribute={{ 'data-logo-anzeige': '' }}
            beschriftung="Logo"
            wert={`${LOGO_NAMEN[logo]} `}
            pfeil
            onAntippen={() => setLogoOffen(true)}
          />
          {/* Autorennamen (REQ-156): direkt unter „Logo“, aktuelle Wahl mit Pfeil, öffnet das Blatt „Autorennamen“. */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'autorennamen' }}
            anzeigeAttribute={{ 'data-autorennamen-anzeige': '' }}
            beschriftung="Autorennamen"
            wert={`${autorformatName(autorformat)} `}
            pfeil
            onAntippen={() => setAutorennamenOffen(true)}
          />
          {/* Versionsinfo (REQ-113): Version mit Pfeil, öffnet das Fenster mit den Änderungen (REQ-166). */}
          <KartenZeile
            zeilenAttribute={{ 'data-profil-zeile': 'versionsinfo' }}
            anzeigeAttribute={{ 'data-versionsinfo': '' }}
            beschriftung="Versionsinfo"
            wert={versionAnzeige(appVersion)}
            pfeil
            letzte
            onAntippen={() => setVersionsinfoOffen(true)}
          />
        </div>
      </section>
      {offen ? <FensterDesign onSchliessen={() => setOffen(false)} /> : null}
      {kartenstilOffen ? <FensterCharakterkarten aktiv={kartenstil} onWaehlen={kartenstilWaehlen} onSchliessen={() => setKartenstilOffen(false)} /> : null}
      {schattenOffen ? <FensterBuchschatten onSchliessen={() => setSchattenOffen(false)} /> : null}
      {startseiteOffen ? (
        <BlattStartseite
          stand={startseite ?? STANDARD_START_EINSTELLUNGEN}
          geladen={startseite !== undefined}
          onSpeichern={startseiteSpeichern}
          onSchliessen={() => setStartseiteOffen(false)}
        />
      ) : null}
      {logoOffen ? (
        <FensterLogo aktiv={logo} onWaehlen={logoWaehlen} android={wechsler.android} onSchliessen={() => setLogoOffen(false)} />
      ) : null}
      {autorennamenOffen ? (
        <FensterAutorennamen aktiv={autorformat} onWaehlen={autorformatSetzen} onSchliessen={() => setAutorennamenOffen(false)} />
      ) : null}
      {versionsinfoOffen ? <FensterVersionsinfo onSchliessen={() => setVersionsinfoOffen(false)} /> : null}
      {hintergrundOffen ? (
        <FensterHintergrundbild
          steuerung={hintergrund}
          zustand={hintergrundZustand}
          bildquelle={galerie}
          verhaeltnis={bildschirmVerhaeltnis(window.innerWidth, window.innerHeight)}
          onSchliessen={() => setHintergrundOffen(false)}
        />
      ) : null}
      {regalOffen ? (
        <FensterRegalbretter
          buecherziel={regal}
          onWaehlen={regalWaehlen}
          bibliothek={bibAussehen}
          onBibliothekWaehlen={bibAussehenWaehlen}
          onSchliessen={() => setRegalOffen(false)}
        />
      ) : null}
      {zielOffen ? (
        <BlattFeld
          titel="Jahresziel"
          kennung="jahresziel"
          startWert={ziel !== undefined ? String(ziel) : ''}
          platzhalter="20"
          inputMode="numeric"
          maxLength={5}
          pruefen={jahreszielPruefen}
          onSichern={jahreszielSichern}
          onSchliessen={() => setZielOffen(false)}
        />
      ) : null}
      {nameOffen ? (
        <BlattFeld
          titel="Name"
          kennung="name"
          startWert={name ?? ''}
          platzhalter="Name"
          maxLength={100}
          pruefen={(w) => w.trim()}
          onSichern={nameSichern}
          onSchliessen={() => setNameOffen(false)}
        />
      ) : null}
    </div>
  );
}
