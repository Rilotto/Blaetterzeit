import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { NavigationsWaechter } from '@/bibliothek/BibliothekRegal';
import UpdateHinweis from '@/aenderungen/UpdateHinweis';
import { einstellungsstandLesen, type Einstellungsstand } from '@/aenderungen/updatePruefen';
import { Efeurahmen, Mauer } from '@/elixier/Hintergrund';
import { DesignAnbieter, designFarbVariablen, designVariablen, useDesign, useElixier, type Designwahl } from '@/design/designwahl';
import { sammelbibliothekEinrichten } from '@/bibliothek/sammelbibliothek';
import { verwaisteZugehoerigkeitenEntfernen } from '@/buchdetails/buchLoeschen';
import { figurenAbgleichen, figurenBilderAufraeumen } from '@/figuren/figurenSpeicher';
import { figurenRepositoryFuer, regalRepositoryFuer, standardBildspeicher, standardEinstellungRepository as standardSammelEinstellungen, standardListenRepository, standardRepository } from '@/buecher/buchQuelle';
import { aktivesBild, HintergrundKontext, HintergrundSteuerung, useHintergrundZustand } from '@/profil/hintergrundbild';
import Hauptnavigation from '@/navigation/Hauptnavigation';
import { startMenuePunkt, type MenuePunktId, type NavigationsZiel } from '@/navigation/menu';
import { UhrAnbieter, type Uhr } from '@/plattform/uhr';
import { BuchfilterAnbieter } from '@/buecher/buchfilterStand';
import Speicherwarnung, { Speicherhinweis } from '@/speicher/Speicherwarnung';
import { useSpeicherstart } from '@/speicher/speicherstart';
import { createEinstellungRepository, type EinstellungRepository, type ImageStore } from '@/storage';
import {
  rubrikFarbe,
  schrift,
  schriftgroesse,
  typografieVariablen,
  zeilenabstand,
} from '@/theme';
import { ansichten } from '@/views';

// Die App füllt den Bildschirm: oben der scrollbare Inhaltsbereich,
// unten die Hauptnavigation, die beim Scrollen an ihrer Position bleibt.
const appStil = (wahl: Designwahl): CSSProperties => ({
  // Farben des aktiven Designs (REQ-068), Schriften (REQ-158) und Buchschatten (REQ-157) der aktuellen Wahl,
  // Stufen und Maße (REQ-065).
  ...(designFarbVariablen(wahl) as CSSProperties),
  ...(designVariablen(wahl) as CSSProperties),
  ...(typografieVariablen() as CSSProperties),
  // Alle Texte der App erben die zentral festgelegte Text-Schrift (REQ-003, REQ-158); Überschriften setzen
  // die Überschriften-Schrift selbst (ueberschrift() in src/theme/schrift.ts),
  // ohne eigene Angabe die Stufe „Text“ und den Zeilenabstand für Fließtext (REQ-065).
  fontFamily: schrift,
  fontSize: schriftgroesse('text'),
  lineHeight: zeilenabstand,
  // Die App-Wurzel deckt den ganzen Bildschirm in der Farbrubrik „Hintergrund“ ab (REQ-002/AK-13).
  backgroundColor: rubrikFarbe('hintergrund'),
  position: 'fixed',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
});

const inhaltStil = (mitBild: boolean): CSSProperties => ({
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  // Inhaltsbereich aller Ansichten in derselben Rubrik wie die Hauptnavigation (REQ-002/AK-13);
  // mit Hintergrundbild (REQ-128) durchsichtig, damit Bild und Abdeckung dahinter sichtbar sind.
  backgroundColor: mitBild ? 'transparent' : rubrikFarbe('hintergrund'),
  // Oberer sicherer Bereich (Statusleiste), da die App randlos läuft (viewport-fit=cover).
  paddingTop: 'var(--safe-area-inset-top, env(safe-area-inset-top, 0px))',
});

/**
 * Hintergrundbild (REQ-128): bildschirmfüllend und feststehend hinter dem scrollenden Inhaltsbereich. Liegt mit
 * z-index −1 im Stapelkontext der (fixierten) App-Wurzel: über deren Fläche, unter allen Seiten, Blättern und Menüs.
 */
const bildEbeneStil = (url: string): CSSProperties => ({
  position: 'absolute',
  inset: 0,
  zIndex: -1,
  pointerEvents: 'none',
  backgroundImage: `url("${url}")`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
});

/** Schicht in der Hintergrundfarbe der aktiven Palette mit der Deckkraft des Reglers „Abdeckung“. */
const abdeckungStil = (prozent: number): CSSProperties => ({
  position: 'absolute',
  inset: 0,
  backgroundColor: rubrikFarbe('hintergrund'),
  opacity: prozent / 100,
});

let einstellungSpeicher: EinstellungRepository | undefined;
const standardEinstellungRepository = () => (einstellungSpeicher ??= createEinstellungRepository());

interface Props {
  /** Speicher der App-Einstellungen (Designwahl); in Tests ersetzbar. */
  einstellungRepository?: EinstellungRepository;
  /** Uhr für Datum und Uhrzeit (Startseite, REQ-101 ff.); ohne Angabe die Systemzeit. In Tests ersetzbar. */
  jetzt?: Uhr;
  /** Bildablage der Hintergrundbilder (REQ-128); ohne Angabe die der App. In Tests ersetzbar. */
  bildspeicher?: ImageStore;
  /** Öffnet den Speicher vor dem Start (REQ-189); ohne Angabe in Android die Datenbank, im Web nichts. In Tests ersetzbar. */
  speicherOeffnen?: () => Promise<void>;
}

/**
 * Startet die App erst, wenn der Speicher offen ist (REQ-189). Bis dahin läuft nur das Design: Es liest Einstellungen,
 * schreibt aber nichts und braucht die Datenbank nicht.
 */
export default function App({ einstellungRepository, jetzt, bildspeicher, speicherOeffnen }: Props) {
  const repo = useMemo(() => einstellungRepository ?? standardEinstellungRepository(), [einstellungRepository]);
  const speicher = useSpeicherstart(speicherOeffnen);
  return (
    <DesignAnbieter repository={repo} jetzt={jetzt}>
      {speicher.offen ? (
        <GestarteteApp repo={repo} jetzt={jetzt} bildspeicher={bildspeicher} />
      ) : (
        <Wurzel>{speicher.gescheitert ? <Speicherwarnung laeuft={speicher.laeuft} onErneut={speicher.erneut} /> : <Speicherhinweis />}</Wurzel>
      )}
    </DesignAnbieter>
  );
}

function GestarteteApp({ repo, jetzt, bildspeicher }: { repo: EinstellungRepository; jetzt?: Uhr; bildspeicher?: ImageStore }) {
  // Stand der Einstellungen für das Update-Fenster (REQ-165): schon beim Rendern angestoßen, also bevor irgendein
  // Effekt der App selbst Einstellungen schreibt. Fehler meldet UpdateHinweis; die App startet dann normal.
  const einstellungsstand = useMemo(() => {
    const stand = einstellungsstandLesen(repo);
    stand.catch(() => undefined);
    return stand;
  }, [repo]);
  // Eine Steuerung des Hintergrundbilds je App (REQ-128): Wahl im Profil wirkt sofort app-weit.
  const hintergrund = useMemo(() => new HintergrundSteuerung(repo, bildspeicher ?? standardBildspeicher()), [repo, bildspeicher]);
  // Sammelbibliothek „Alle Bücher“ beim Start anlegen bzw. eine vorhandene übernehmen (REQ-162), unabhängig davon, ob
  // der Reiter „Bibliothek“ geöffnet wird. Läuft im Hintergrund; mehrfacher Aufruf ist unschädlich.
  useEffect(() => {
    void (async () => {
      const listen = standardListenRepository();
      const figuren = figurenRepositoryFuer(listen);
      // Versäumtes eines abgebrochenen Laufs nachholen (REQ-127, REQ-190). Alle drei melden Fehler selbst.
      await verwaisteZugehoerigkeitenEntfernen(listen, await standardRepository());
      void figurenAbgleichen({ figuren, listen, buecher: standardRepository });
      void figurenBilderAufraeumen(figuren);
      await sammelbibliothekEinrichten({ buecher: await standardRepository(), listen, regale: regalRepositoryFuer(listen), einstellungen: standardSammelEinstellungen() });
    })().catch((fehler: unknown) => console.warn('Sammelbibliothek konnte nicht eingerichtet werden:', fehler));
  }, []);
  return (
    <HintergrundKontext.Provider value={hintergrund}>
      <UhrAnbieter jetzt={jetzt}>
        <BuchfilterAnbieter>
          <AppInhalt hintergrund={hintergrund} einstellungen={repo} einstellungsstand={einstellungsstand} />
        </BuchfilterAnbieter>
      </UhrAnbieter>
    </HintergrundKontext.Provider>
  );
}

/** App-Wurzel mit den Farben, Schriften und Maßen der aktuellen Wahl. */
function Wurzel({ children }: { children: ReactNode }) {
  const design = useDesign();
  const { farbdesign, schriftText, schriftUeberschrift, stil } = design;
  return (
    <div
      data-app-wurzel=""
      data-farbdesign={farbdesign}
      data-schrift={schriftText}
      data-schrift-ueberschrift={schriftUeberschrift}
      data-schrift-text={schriftText}
      data-stil={stil}
      {...(stil === 'fensterplatz' ? { 'data-tageszeit': design.fenster.zeit } : {})}
      style={appStil(design)}
    >
      {children}
    </div>
  );
}

interface InhaltProps {
  hintergrund: HintergrundSteuerung;
  einstellungen: EinstellungRepository;
  einstellungsstand: Promise<Einstellungsstand>;
}

function AppInhalt({ hintergrund, einstellungen, einstellungsstand }: InhaltProps) {
  const hz = useHintergrundZustand(hintergrund);
  const bild = aktivesBild(hz);
  const elixier = useElixier();
  const [aktiv, setAktiv] = useState<MenuePunktId>(startMenuePunkt);
  // Jedes Antippen eines Menüpunkts ruft dessen Seite neu auf – auch den bereits aktiven
  // (z. B. „Bücher“ aus den Buchdetails zurück zu „Deine Bücher“, REQ-013 AK-7).
  const [aufruf, setAufruf] = useState(0);
  // Ziel innerhalb der Ansicht, z. B. „Alle ansehen ›“ der Wunschliste auf der Startseite (REQ-179).
  const [ziel, setZiel] = useState<NavigationsZiel | undefined>(undefined);
  const Ansicht = ansichten[aktiv];
  // Eine Ansicht kann das Verlassen abfangen (Editor der Bibliothek mit Änderungen, REQ-134 AK-8).
  const waechter = useRef<NavigationsWaechter | null>(null);
  const navigationAbfangen = useCallback((w: NavigationsWaechter | null) => {
    waechter.current = w;
  }, []);
  const auswaehlen = (id: MenuePunktId, neuesZiel?: NavigationsZiel) => {
    if (waechter.current && !waechter.current(id)) return;
    waechter.current = null;
    setAktiv(id);
    setZiel(neuesZiel);
    setAufruf((n) => n + 1);
  };

  return (
    <Wurzel>
      {bild ? (
        <div data-hintergrundbild="" aria-hidden="true" style={bildEbeneStil(bild)}>
          <div data-hintergrund-abdeckung="" data-abdeckung={String(hz.abdeckung)} style={abdeckungStil(hz.abdeckung)} />
        </div>
      ) : elixier ? (
        <Mauer />
      ) : null}
      <main style={inhaltStil(elixier || bild !== undefined)}>
        <Ansicht key={aufruf} ziel={ziel} navigieren={auswaehlen} navigationAbfangen={navigationAbfangen} />
      </main>
      {elixier ? <Efeurahmen /> : null}
      <Hauptnavigation aktiv={aktiv} onAuswahl={(id) => auswaehlen(id)} />
      <UpdateHinweis einstellungen={einstellungen} stand={einstellungsstand} />
    </Wurzel>
  );
}
