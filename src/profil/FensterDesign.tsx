import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import { geradeAmLesenTitel } from '@/buecher/filterKonfiguration';
import { designVariablen, useDesign } from '@/design/designwahl';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, knopf, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from './blattStil';
import {
  abstand,
  buecherFarbe,
  designVorschauRubriken,
  detailsFarbe,
  farbdesignGruppe,
  farbdesignGruppen,
  farbdesigns,
  farbdesignsDerGruppe,
  farbVariablen,
  kartenSchatten,
  reiterPilleSchatten,
  rezensionFarbe,
  rubrikFarbe,
  schrift,
  schriftBeispiel,
  schriftBereiche,
  schriften,
  schriftenJeBereich,
  skizzeRolle,
  stile,
  stilReihenfolge,
  stilRolle,
  textstufe,
  ueberschrift,
  ueberschriftAttr,
  type FarbdesignGruppe,
  type SchriftBereich,
  type StilId,
} from "@/theme";

export type DesignReiter = "farben" | "schriftart" | "stil";

const REITER: readonly { id: DesignReiter; name: string }[] = [
  { id: "farben", name: "Farben" },
  { id: "schriftart", name: "Schriftart" },
  { id: "stil", name: "Stil" },
];

const UEBERGANG = "320ms cubic-bezier(0.4, 0, 0.2, 1)";


// Live-Vorschau (REQ-159): listenartige Vorschau der Seite „Bücher“ in einem dünn umrandeten Rahmen. Sie nutzt
// die Variablen der aktiven Wahl (Farben, Schriften, Buchschatten) und die Stil-Rollen, folgt also jeder Änderung.
const vorschauStil = (variablen: Record<string, string>): CSSProperties => ({
  ...(variablen as CSSProperties),
  flex: "0 0 auto",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: abstand("s"),
  marginTop: abstand("s"),
  padding: `${abstand("m")} ${abstand("m")} ${abstand("s")}`,
  borderRadius: "16px",
  border: `1px solid ${rubrikFarbe("ghostframe")}`,
  backgroundColor: rubrikFarbe("hintergrund"),
  color: rubrikFarbe("dunkelbraun"),
  fontFamily: schrift,
  overflow: "hidden",
});

const vorschauSeitentitelStil: CSSProperties = {
  margin: 0,
  ...ueberschrift("abschnitt"),
  fontWeight: 700,
  lineHeight: 1.15,
  color: buecherFarbe("ueberschrift"),
};

const vorschauFilterReiheStil: CSSProperties = { display: "flex", gap: abstand("xs") };
const vorschauFilterStil = (aktiv: boolean): CSSProperties => ({
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  height: "24px",
  padding: `0 ${abstand("s")}`,
  borderRadius: "9999px",
  whiteSpace: "nowrap",
  ...textstufe("meta"),
  fontWeight: 500,
  lineHeight: 1,
  ...(aktiv
    ? { border: "1px solid transparent", backgroundColor: buecherFarbe("filterAktivHintergrund"), color: buecherFarbe("filterAktivSchrift") }
    : {
        border: `1px solid ${buecherFarbe("filterInaktivRahmen")}`,
        backgroundColor: buecherFarbe("filterInaktivHintergrund"),
        color: buecherFarbe("filterInaktivSchrift"),
      }),
});

const vorschauAbschnittStil: CSSProperties = {
  margin: 0,
  ...ueberschrift("text"),
  fontWeight: 700,
  lineHeight: 1.2,
  color: rubrikFarbe("primaer"),
};

const vorschauBuchStil: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: abstand("m"),
  padding: `${abstand("xs")} 0`,
};

/** Coverbreite der Vorschau-Bücher in px (Höhe 2:3). */
const VORSCHAU_COVER = 30;
const vorschauCoverStil = (farbe: string): CSSProperties => ({
  flex: "0 0 auto",
  width: `${VORSCHAU_COVER}px`,
  height: `${VORSCHAU_COVER * 1.5}px`,
  backgroundColor: farbe,
  ...buchForm(VORSCHAU_COVER),
});

const vorschauTextStil: CSSProperties = {
  flex: "1 1 auto",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: abstand("xs"),
};
const vorschauTitelStil: CSSProperties = {
  ...textstufe("text"),
  fontWeight: 700,
  lineHeight: 1.2,
  color: rubrikFarbe("dunkelbraun"),
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
const vorschauAutorStil: CSSProperties = {
  ...textstufe("meta"),
  lineHeight: 1.2,
  color: rubrikFarbe("tertiaer"),
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
const vorschauBalkenZeileStil: CSSProperties = { display: "flex", alignItems: "center", gap: abstand("s") };
const vorschauBalkenStil: CSSProperties = {
  flex: "1 1 auto",
  height: "5px",
  borderRadius: "3px",
  backgroundColor: rubrikFarbe("ghostframe"),
  overflow: "hidden",
};
const vorschauFuellungStil = (prozent: number): CSSProperties => ({
  display: "block",
  width: `${prozent}%`,
  height: "100%",
  borderRadius: "3px",
  backgroundColor: rubrikFarbe("primaer"),
});
const vorschauProzentStil: CSSProperties = {
  flex: "0 0 auto",
  ...textstufe("meta"),
  fontWeight: 600,
  lineHeight: 1,
  color: rubrikFarbe("primaer"),
};

// Umschaltpille „Farben | Schriftart | Stil“ wie die Reiterleiste (REQ-043): Die aktive Pille wandert fließend.
const INNEN = 4;
const umschalterStil: CSSProperties = {
  position: "relative",
  boxSizing: "border-box",
  display: "flex",
  marginTop: abstand("l"),
  height: "44px",
  padding: `${INNEN}px`,
  borderRadius: "22px",
  backgroundColor: rezensionFarbe("reiterleisteFlaeche"),
};

// Pillen „Hell“ / „Dunkel“ (REQ-110): gleiche Leiste wie die Umschaltpille, mit kleinerem Abstand nach oben.
const gruppenStil: CSSProperties = {
  ...umschalterStil,
  marginTop: abstand("m"),
};

const umschalterPilleStil = (
  index: number,
  anzahl: number = REITER.length,
): CSSProperties => ({
  position: "absolute",
  top: `${INNEN}px`,
  bottom: `${INNEN}px`,
  left: `calc(${INNEN}px + (100% - ${2 * INNEN}px) * ${index / anzahl})`,
  width: `calc((100% - ${2 * INNEN}px) / ${anzahl})`,
  borderRadius: "18px",
  backgroundColor: rezensionFarbe("reiterAktivFlaeche"),
  boxShadow: reiterPilleSchatten,
  transition: `left ${UEBERGANG}`,
});

const umschalterKnopfStil = (aktiv: boolean): CSSProperties => ({
  ...knopf,
  position: "relative",
  zIndex: 1,
  flex: "1 1 0",
  padding: 0,
  border: "none",
  background: "none",
  ...textstufe("text"),
  fontWeight: 700,
  color: rezensionFarbe(aktiv ? "reiterAktivSchrift" : "reiterInaktivIcon"),
  transition: `color ${UEBERGANG}`,
});

const kreiseStil: CSSProperties = { display: 'flex', gap: abstand('xs'), flex: '0 0 auto' };
const farbkreisStil = (farbe: string): CSSProperties => ({
  display: "block",
  width: "18px",
  height: "18px",
  borderRadius: "50%",
  backgroundColor: farbe,
  boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${rubrikFarbe("dunkelbraun")} 18%, transparent)`,
});

// Mini-Skizze je Stil (REQ-071): Filterreihe und Bucheintrag mit Cover und Balken in den aktuellen Farben.
// Die Inline-Werte zeigen „Klassisch“; andere Stile formen die Skizze über dieselben zentralen Regeln um
// (Attribute data-stil-skizze/data-skizze-rolle, src/theme/stil.ts).
const skizzeStil: CSSProperties = {
  flex: "0 0 auto",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: "5px",
  width: "84px",
  padding: "6px",
  borderRadius: "10px",
  backgroundColor: rubrikFarbe("hintergrund"),
  boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${rubrikFarbe("dunkelbraun")} 12%, transparent)`,
};
const skizzeFilterReiheStil: CSSProperties = { display: "flex", gap: "3px" };
// Filter als Pille; der Strich darin steht für den Filtertext und folgt der Schriftfarbe (currentColor).
const skizzeFilterStil = (aktiv: boolean): CSSProperties => ({
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "22px",
  height: "9px",
  borderRadius: "5px",
  backgroundColor: rubrikFarbe(aktiv ? "primaer" : "ghost"),
  color: rubrikFarbe(aktiv ? "hintergrund" : "tertiaer"),
});
const skizzeFilterTextStil: CSSProperties = {
  display: "block",
  width: "12px",
  height: "2px",
  backgroundColor: "currentColor",
};
const skizzeEintragStil: CSSProperties = {
  display: "flex",
  gap: "5px",
  padding: "4px",
  borderRadius: "6px",
  backgroundColor: rubrikFarbe("kartenflaeche"),
  boxShadow: kartenSchatten,
};
const skizzeCoverStil: CSSProperties = {
  flex: "0 0 auto",
  boxSizing: "border-box",
  width: "14px",
  height: "21px",
  borderRadius: "2px",
  backgroundColor: rubrikFarbe("ghost"),
};
const skizzeTextStil: CSSProperties = {
  flex: "1 1 auto",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  gap: "4px",
};
const skizzeTitelStil: CSSProperties = {
  height: "4px",
  width: "80%",
  borderRadius: "2px",
  backgroundColor: rubrikFarbe("dunkelbraun"),
};
const skizzeBalkenStil: CSSProperties = {
  position: "relative",
  height: "4px",
  borderRadius: "2px",
  overflow: "hidden",
  backgroundColor: rubrikFarbe("ghostframe"),
};
const skizzeFuellungStil: CSSProperties = {
  display: "block",
  width: "60%",
  height: "100%",
  borderRadius: "2px",
  backgroundColor: rubrikFarbe("primaer"),
};

/** Mini-Skizze eines Stils in den aktuellen Farben (REQ-071 AK-2, AK-6). */
function StilSkizze({ id }: { id: StilId }) {
  return (
    <span data-stil-skizze={id} aria-hidden="true" style={skizzeStil}>
      <span data-skizze-filterreihe="" style={skizzeFilterReiheStil}>
        {[true, false, false].map((aktiv, i) => (
          <span
            key={i}
            data-skizze-filter={aktiv ? "aktiv" : "inaktiv"}
            data-aktiv={aktiv ? "true" : "false"}
            {...skizzeRolle("reiter")}
            style={skizzeFilterStil(aktiv)}
          >
            <span style={skizzeFilterTextStil} />
          </span>
        ))}
      </span>
      <span
        data-skizze-eintrag=""
        {...skizzeRolle("eintrag")}
        style={skizzeEintragStil}
      >
        <span
          data-skizze-cover=""
          {...skizzeRolle("cover")}
          style={skizzeCoverStil}
        />
        <span style={skizzeTextStil}>
          <span style={skizzeTitelStil} />
          <span
            data-skizze-balken=""
            {...skizzeRolle("balken")}
            style={skizzeBalkenStil}
          >
            <span
              {...skizzeRolle("balkenfuellung")}
              style={skizzeFuellungStil}
            />
          </span>
        </span>
      </span>
    </span>
  );
}

const markeStil: CSSProperties = {
  flex: "0 0 auto",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "22px",
  height: "22px",
  borderRadius: "50%",
};

/** Haken (gewählt) bzw. leerer Kreis am Zeilenende; auch im Blatt „„Für dich“ anpassen“ (REQ-114). */
export function Marke({ aktiv }: { aktiv: boolean }) {
  return aktiv ? (
    <span
      data-haken=""
      style={{ ...markeStil, backgroundColor: detailsFarbe("hakenFlaeche") }}
    >
      <Symbolbild name="haken" farbe={detailsFarbe("hakenIcon")} groesse={14} />
    </span>
  ) : (
    <span
      data-kreis=""
      style={{
        ...markeStil,
        border: `2px solid ${detailsFarbe("kreisRahmen")}`,
      }}
    />
  );
}

/** Feste Beispielbücher der Vorschau (REQ-159, Auslegung): nicht aus dem Bestand des Nutzers. */
const VORSCHAU_BUECHER: readonly { titel: string; autor: string; prozent: number; cover: string }[] = [
  { titel: "Die Bücherdiebin", autor: "Markus Zusak", prozent: 62, cover: rubrikFarbe("primaer") },
  { titel: "Der Name des Windes", autor: "Patrick Rothfuss", prozent: 28, cover: rubrikFarbe("tertiaer") },
];

/** Feste Filter der Vorschau (nicht antippbar, REQ-159); „Alle“ ist aktiv. */
const VORSCHAU_FILTER: readonly string[] = ["Alle", "Lese ich", "Gelesen"];

/**
 * Fixierte Live-Vorschau (REQ-159): Seitentitel „Bücher“, Filter, Abschnittstitel „Gerade am Lesen“ und zwei Bücher
 * mit Cover (Buchschatten, REQ-157), Titel, Autor, Fortschrittsbalken und Prozentangabe.
 */
function Vorschau() {
  const wahl = useDesign();
  const variablen = { ...farbVariablen(wahl.farbdesign), ...designVariablen(wahl) };
  return (
    <div
      data-design-vorschau=""
      data-farbdesign={wahl.farbdesign}
      data-schrift={wahl.schriftText}
      data-schrift-ueberschrift={wahl.schriftUeberschrift}
      data-schrift-text={wahl.schriftText}
      aria-hidden="true"
      style={vorschauStil(variablen)}
    >
      <span data-vorschau-seitentitel="" {...ueberschriftAttr} {...stilRolle("seitentitel")} style={vorschauSeitentitelStil}>
        Bücher
      </span>
      <span data-vorschau-filterreihe="" style={vorschauFilterReiheStil}>
        {VORSCHAU_FILTER.map((f, i) => (
          <span
            key={f}
            data-vorschau-filter={f}
            data-aktiv={i === 0 ? "true" : "false"}
            {...stilRolle("reiter")}
            style={vorschauFilterStil(i === 0)}
          >
            {f}
          </span>
        ))}
      </span>
      <span data-vorschau-abschnitt="" {...ueberschriftAttr} style={vorschauAbschnittStil}>
        {geradeAmLesenTitel}
      </span>
      {VORSCHAU_BUECHER.map((b) => (
        <span key={b.titel} data-vorschau-buch="" {...stilRolle("eintrag")} style={vorschauBuchStil}>
          <span data-vorschau-cover="" {...buchFormAttr(VORSCHAU_COVER)} style={vorschauCoverStil(b.cover)} />
          <span style={vorschauTextStil}>
            <span data-vorschau-titel="" {...stilRolle("buchtitel")} style={vorschauTitelStil}>
              {b.titel}
            </span>
            <span data-vorschau-autor="" style={vorschauAutorStil}>
              {b.autor}
            </span>
            <span style={vorschauBalkenZeileStil}>
              <span data-vorschau-balken="" {...stilRolle("balken")} style={vorschauBalkenStil}>
                <span {...stilRolle("balkenfuellung")} style={vorschauFuellungStil(b.prozent)} />
              </span>
              <span data-vorschau-prozent="" style={vorschauProzentStil}>{`${b.prozent} %`}</span>
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}

interface Props {
  /** Schließen über X, Herunterziehen, Tippen außerhalb oder Zurück-Taste; die Wahl bleibt erhalten (REQ-067 AK-4). */
  onSchliessen: () => void;
}

/** Feste Höhe des Fensters „Design“ in Prozent der Bildschirmhöhe (REQ-159). */
export const DESIGN_FENSTER_HOEHE_PROZENT = 75;

// Feste Höhe für alle Reiter; Kopf, Vorschau und Leiste bleiben stehen, nur der Reiterinhalt scrollt (REQ-159).
const designFensterStil = (versatz: number): CSSProperties => ({
  ...fensterStil(versatz),
  height: `${DESIGN_FENSTER_HOEHE_PROZENT}%`,
  maxHeight: `${DESIGN_FENSTER_HOEHE_PROZENT}%`,
  overflowY: "hidden",
  display: "flex",
  flexDirection: "column",
});
const fixiertStil: CSSProperties = { flex: "0 0 auto" };
const inhaltStil: CSSProperties = {
  flex: "1 1 auto",
  minHeight: 0,
  overflowY: "auto",
  overscrollBehavior: "contain",
};

/** Leiste im Stil der Leiste „Hell | Dunkel“ (REQ-110): „Hell | Dunkel“ bzw. „Überschriften | Text“ (REQ-159). */
function Unterleiste<T extends string>({
  eintraege,
  aktiv,
  onWaehlen,
  label,
  attr,
}: {
  eintraege: readonly { id: T; name: string }[];
  aktiv: T;
  onWaehlen: (id: T) => void;
  label: string;
  /** Kennung für Tests, z. B. "gruppen" → data-design-gruppen, data-design-gruppe="hell". */
  attr: "gruppen" | "schriftbereiche";
}) {
  const index = eintraege.findIndex((e) => e.id === aktiv);
  const einzeln = attr === "gruppen" ? "gruppe" : "schriftbereich";
  return (
    <div role="tablist" aria-label={label} {...{ [`data-design-${attr}`]: "" }} {...stilRolle("leiste")} style={gruppenStil}>
      <div
        aria-hidden="true"
        {...{ [`data-design-${attr}-pille`]: "", [`data-${attr}-index`]: index }}
        {...stilRolle("leistenpille")}
        style={umschalterPilleStil(index, eintraege.length)}
      />
      {eintraege.map((e) => {
        const istAktiv = e.id === aktiv;
        return (
          <button
            key={e.id}
            type="button"
            role="tab"
            aria-selected={istAktiv}
            {...{ [`data-design-${einzeln}`]: e.id }}
            data-aktiv={istAktiv ? "true" : "false"}
            onClick={() => onWaehlen(e.id)}
            {...stilRolle("reiter")}
            style={umschalterKnopfStil(istAktiv)}
          >
            {e.name}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Fenster „Design“ (REQ-067, REQ-159): feste Höhe 75 %, oben fixiert Kopf, Live-Vorschau und Leiste
 * „Farben | Schriftart | Stil“; darunter scrollt nur der Inhalt des Reiters: Farbdesigns mit „Hell | Dunkel“
 * (REQ-068, REQ-110, REQ-160), Schriften mit „Überschriften | Text“ (REQ-158) bzw. Stile (REQ-071).
 */
export default function FensterDesign({ onSchliessen }: Props) {
  const {
    farbdesign,
    schriftUeberschrift,
    schriftText,
    stil,
    farbdesignWaehlen,
    schriftWaehlen,
    stilWaehlen,
  } = useDesign();
  const [reiter, setReiter] = useState<DesignReiter>("farben");
  // Pille „Hell“ / „Dunkel“: beim Öffnen und bei jedem Wechsel zurück auf „Farben“ die des aktiven Designs, nicht gespeichert (REQ-110).
  const [gruppe, setGruppe] = useState<FarbdesignGruppe>(() =>
    farbdesignGruppe(farbdesign),
  );
  // Leiste „Überschriften | Text“: beim Wechsel auf „Schriftart“ zuerst „Überschriften“, nicht gespeichert (REQ-159).
  const [bereich, setBereich] = useState<SchriftBereich>("ueberschrift");
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);

  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });

  const schliessen = () => {
    verlassen();
    onSchliessen();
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
    const strecke = Math.max(
      zug.current.strecke,
      e.clientY - zug.current.start,
    );
    zug.current = null;
    if (Number.isFinite(strecke) && strecke >= SCHREIBFENSTER_ZUG_SCHWELLE) {
      schliessen();
      return;
    }
    setVersatz(0);
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };

  const index = REITER.findIndex((r) => r.id === reiter);
  const aktiveSchrift = bereich === "ueberschrift" ? schriftUeberschrift : schriftText;

  return (
    <>
      <div
        data-design-hintergrund=""
        onClick={schliessen}
        style={hintergrundStil}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Design"
        data-fenster-design=""
        data-fenster-hoehe={DESIGN_FENSTER_HOEHE_PROZENT}
        {...stilRolle("blatt")}
        style={designFensterStil(versatz)}
      >
        <div data-design-fixiert="" style={fixiertStil}>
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
            <h2 data-design-titel="" style={titelStil}>
              Design
            </h2>
            <button
              type="button"
              aria-label="Schließen"
              data-design-schliessen=""
              onClick={schliessen}
              style={schliessenStil}
            >
              <Symbolbild
                name="schliessen"
                farbe={rezensionFarbe("schliessenIcon")}
                groesse={18}
              />
            </button>
          </div>

          <Vorschau />

          <div
            role="tablist"
            aria-label="Design-Bereich"
            data-design-umschalter=""
            {...stilRolle("leiste")}
            style={umschalterStil}
          >
            <div
              aria-hidden="true"
              data-design-umschalter-pille=""
              data-reiter-index={index}
              {...stilRolle("leistenpille")}
              style={umschalterPilleStil(index)}
            />
            {REITER.map((r) => {
              const aktiv = r.id === reiter;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={aktiv}
                  data-design-reiter={r.id}
                  data-aktiv={aktiv ? "true" : "false"}
                  onClick={() => {
                    if (r.id === "farben" && reiter !== "farben")
                      setGruppe(farbdesignGruppe(farbdesign));
                    if (r.id === "schriftart" && reiter !== "schriftart")
                      setBereich("ueberschrift");
                    setReiter(r.id);
                  }}
                  {...stilRolle("reiter")}
                  style={umschalterKnopfStil(aktiv)}
                >
                  {r.name}
                </button>
              );
            })}
          </div>
        </div>

        <div data-design-inhalt={reiter} style={inhaltStil}>
          {reiter === "farben" ? (
            <>
              <Unterleiste eintraege={farbdesignGruppen} aktiv={gruppe} onWaehlen={setGruppe} label="Hell oder Dunkel" attr="gruppen" />
              <div
                role="radiogroup"
                aria-label="Farbdesigns"
                data-design-liste="farben"
                data-gruppe={gruppe}
                style={listeStil}
              >
                {farbdesignsDerGruppe(gruppe).map((id) => {
                  const aktiv = id === farbdesign;
                  const design = farbdesigns[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={aktiv}
                      data-farbdesign={id}
                      data-aktiv={aktiv ? "true" : "false"}
                      onClick={() => farbdesignWaehlen(id)}
                      {...stilRolle("eintrag")}
                      style={zeileStil(aktiv)}
                    >
                      <span data-farbdesign-name="" style={zeileNameStil}>
                        {design.name}
                      </span>
                      <span data-farbkreise="" style={kreiseStil}>
                        {designVorschauRubriken.map((rubrik) => (
                          <span
                            key={rubrik}
                            data-farbkreis={rubrik}
                            data-farbwert={design.werte[rubrik]}
                            style={farbkreisStil(design.werte[rubrik])}
                          />
                        ))}
                      </span>
                      <Marke aktiv={aktiv} />
                    </button>
                  );
                })}
              </div>
            </>
          ) : reiter === "schriftart" ? (
            <>
              <Unterleiste eintraege={schriftBereiche} aktiv={bereich} onWaehlen={setBereich} label="Überschriften oder Text" attr="schriftbereiche" />
              <div
                role="radiogroup"
                aria-label="Schriften"
                data-design-liste="schriftart"
                data-schriftbereich={bereich}
                style={listeStil}
              >
                {schriftenJeBereich[bereich].map((id) => {
                  const aktiv = id === aktiveSchrift;
                  const s = schriften[id];
                  // Ausnahme von der zentralen App-Schrift: Name und Beispiel in der eigenen Schrift (REQ-069).
                  const eigeneSchrift: CSSProperties = { fontFamily: s.folge };
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={aktiv}
                      data-schrift-zeile={id}
                      data-aktiv={aktiv ? "true" : "false"}
                      onClick={() => schriftWaehlen(bereich, id)}
                      {...stilRolle("eintrag")}
                      style={zeileStil(aktiv)}
                    >
                      <span
                        style={{
                          flex: "1 1 auto",
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        <span
                          data-schrift-name=""
                          style={{ ...zeileNameStil, ...eigeneSchrift }}
                        >
                          {s.name}
                        </span>
                        <span
                          data-schrift-beispiel=""
                          style={{
                            ...textstufe("meta"),
                            ...eigeneSchrift,
                            color: detailsFarbe("zeileWert"),
                          }}
                        >
                          {schriftBeispiel}
                        </span>
                      </span>
                      <Marke aktiv={aktiv} />
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div
              role="radiogroup"
              aria-label="Stile"
              data-design-liste="stil"
              style={listeStil}
            >
              {stilReihenfolge.map((id) => {
                const aktiv = id === stil;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={aktiv}
                    data-stil-zeile={id}
                    data-aktiv={aktiv ? "true" : "false"}
                    onClick={() => stilWaehlen(id)}
                    {...stilRolle("eintrag")}
                    style={zeileStil(aktiv)}
                  >
                    <StilSkizze id={id} />
                    <span
                      style={{
                        flex: "1 1 auto",
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <span data-stil-name="" style={zeileNameStil}>
                        {stile[id].name}
                      </span>
                      <span
                        data-stil-satz=""
                        style={{
                          ...textstufe("meta"),
                          fontStyle: "italic",
                          color: detailsFarbe("zeileWert"),
                        }}
                      >
                        {stile[id].satz}
                      </span>
                    </span>
                    <Marke aktiv={aktiv} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
