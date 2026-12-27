// Zentrale Farbdefinition der App (Design-Tokens), siehe REQ-002 "Farben"
// und CLAUDE.md "Farben auf Zuruf".
//
// Dies ist die EINZIGE Stelle im Code, an der Farbwerte stehen.
// Farbänderungen des CEO ("Primärfarbe auf #… ändern") werden nur hier
// in `farbrubriken` eingetragen. Rubriknamen sind hier ebenfalls änderbar.

export type FarbrubrikId =
  | "hintergrund"
  // Fläche aller Karten, heller als „Hintergrund“ (nach Wegfall der Papier-Körnung).
  | "kartenflaeche"
  | "primaer"
  | "sekundaer"
  | "tertiaer"
  | "ghost"
  | "ghostframe"
  | "dunkelbraun"
  | "flammerot"
  | "flammeorange"
  // REQ-046: je Bewertungskriterium eine eigene Farbrubrik (volle Farbe).
  | "sterne"
  | "tempo"
  | "weltenbau"
  | "spice"
  | "spannung"
  | "action"
  | "hauptfiguren"
  | "nebenfiguren"
  | "plottwist"
  | "traenen"
  | "romantik"
  | "humor"
  | "grusel"
  | "dialoge"
  // REQ-084: Seiten „aus beendeten Büchern“ im Statistik-Diagramm.
  | "gold";

export interface Farbrubrik {
  /** Anzeigename der Rubrik (vom CEO vergeben bzw. Arbeitsname). */
  name: string;
  /** Aktueller Standardwert. */
  wert: string;
}

/** Allgemeine Farbrubriken der App mit ihren aktuellen Standardwerten. */
export const farbrubriken: Record<FarbrubrikId, Farbrubrik> = {
  hintergrund: { name: "Hintergrund", wert: "#FAF6EB" },
  // Fläche aller Karten (Ausgabe, Profil › App, Bewertung, Rezension, Statistik, Listenkarten, Format).
  kartenflaeche: { name: "Kartenfläche", wert: "#FFFDF8" },
  primaer: { name: "Primär", wert: "#76312C" },
  sekundaer: { name: "Sekundär", wert: "#D9C8AE" },
  tertiaer: { name: "Tertiär", wert: "#6B5849" },
  // REQ-006: neue Rubriken, Standardwerte aus dem Referenzbild.
  ghost: { name: "Ghost", wert: "#ECE8DC" },
  ghostframe: { name: "GhostFrame", wert: "#DFD9CB" },
  // REQ-009: Buchtitel.
  dunkelbraun: { name: "Dunkelbraun", wert: "#392F25" },
  // REQ-027: Verlauf der Streak-Flamme (unten Rot, oben Orange).
  flammerot: { name: "Flamme Rot", wert: "#B5452F" },
  flammeorange: { name: "Flamme Orange", wert: "#E0904A" },
  // REQ-046: Bewertungskriterien (volle Farbe); die blasse Farbe wird berechnet (kriteriumBlass).
  sterne: { name: "Sterne", wert: "#D9A21B" },
  tempo: { name: "Tempo", wert: "#5B6FB0" },
  weltenbau: { name: "Weltenbau", wert: "#4E7D63" },
  spice: { name: "Spice", wert: "#B83A2E" },
  spannung: { name: "Spannung", wert: "#6D4C8D" },
  action: { name: "Action", wert: "#D9822B" },
  hauptfiguren: { name: "Hauptfiguren", wert: "#A0622D" },
  nebenfiguren: { name: "Nebenfiguren", wert: "#6B5849" },
  plottwist: { name: "Plot Twist", wert: "#8E3B67" },
  traenen: { name: "Tränen", wert: "#3F7CB8" },
  romantik: { name: "Romantik", wert: "#C2577A" },
  humor: { name: "Humor", wert: "#8EA33B" },
  grusel: { name: "Grusel", wert: "#45505A" },
  dialoge: { name: "Dialoge", wert: "#2F8F8A" },
  // REQ-084: Stapelteil „aus beendeten Büchern“ (Standardwert auf Zuruf, kein Akzeptanzkriterium).
  gold: { name: "Gold", wert: "#C9A23F" },
};

/** Farbdesigns (REQ-068, REQ-160): Jedes Design legt einen Wert für jede Farbrubrik fest. */
// Kennungen: Die Kennungen bis 0.16.1 bleiben erhalten, damit eine gespeicherte Wahl nach dem Update ohne
// Umschreiben gilt (REQ-160 AK-4): "klassisch" = „Pergament“, "salbei" = „Salbeigarten“, "nachtlektuere" = „Nachtwald“.
export type FarbdesignId =
  | "klassisch"
  | "salbei"
  | "raureif"
  | "minztraube"
  | "teerose"
  | "elfenbein"
  | "nachtlektuere"
  | "polarnacht"
  | "traubennacht"
  | "gothicromance"
  | "rauchquarz";

export interface Farbdesign {
  /** Anzeigename im Fenster „Design“. */
  name: string;
  /** Wert je Farbrubrik. */
  werte: Record<FarbrubrikId, string>;
  /**
   * Einordnung hell/dunkel (REQ-068, Pillen „Hell“ / „Dunkel“ REQ-110). Dunkles Design: Schatten und
   * Abdunklung werden aus „Hintergrund“ statt „Dunkelbraun“ abgeleitet, der Buchschatten ist schwarz (REQ-157).
   */
  dunkel: boolean;
}

/**
 * Werte von „Pergament“ (bis 0.16.1 „Klassisch“) = die Standardwerte aus `farbrubriken`, LIVE über Getter:
 * Eine Änderung der Rubriken („Farben auf Zuruf“, auch zur Laufzeit) wirkt sofort im Design „Pergament“.
 */
const pergamentWerte = Object.defineProperties(
  {} as Record<FarbrubrikId, string>,
  Object.fromEntries(
    (Object.keys(farbrubriken) as FarbrubrikId[]).map((id) => [
      id,
      { enumerable: true, get: () => farbrubriken[id].wert },
    ]),
  ),
);

/** Aufgehellte Flammen-, Kriterien- und Goldfarben für dunkle Designs (auf dunklem Hintergrund lesbar). */
const dunkleSonderfarben = {
  flammerot: "#E0644B",
  flammeorange: "#F0AD66",
  sterne: "#EBC04A",
  tempo: "#9AABE6",
  weltenbau: "#82C29C",
  spice: "#E8766A",
  spannung: "#B79AD6",
  action: "#EDAA60",
  hauptfiguren: "#D69C66",
  plottwist: "#D584B3",
  traenen: "#7FB6E8",
  romantik: "#EB98B2",
  humor: "#BCD06E",
  grusel: "#A4B0BC",
  dialoge: "#66C8C1",
  gold: "#E3C46B",
} as const;

/**
 * Zentrale Definition der Farbdesigns (REQ-068, REQ-160). Neue Designs nur auf Zuruf des CEO.
 * „Pergament“ = die Standardwerte aus `farbrubriken`. Bei allen übrigen Designs sind Hintergrund, Primär,
 * Sekundär, Tertiär, Dunkelbraun, Ghost und GhostFrame vom CEO vorgegeben, die übrigen Rubriken abgeleitet
 * (dunkle Designs: Kriterienfarben aufgehellt, damit sie auf dunklem Hintergrund lesbar bleiben).
 */
export const farbdesigns: Record<FarbdesignId, Farbdesign> = {
  // Kennung "klassisch" (bis 0.16.1 Name „Klassisch“, REQ-160 S17-4); Werte unverändert.
  klassisch: { name: "Pergament", dunkel: false, werte: pergamentWerte },
  // REQ-160 (S17-6): bisher „Salbei“ (Kennung "salbei" bleibt), neue Werte aus der Grünpalette des CEO.
  // „Schrift tertiär“ (#55644F) nur im REQ vermerkt.
  salbei: {
    name: "Salbeigarten",
    dunkel: false,
    werte: {
      ...pergamentWerte,
      hintergrund: "#F3F2ED",
      kartenflaeche: "#FBFAF7",
      primaer: "#3A5A40",
      sekundaer: "#C9D3B8",
      tertiaer: "#4A6E4B",
      dunkelbraun: "#2A3F33",
      ghost: "#E6E4DC",
      ghostframe: "#DAD7CD",
      weltenbau: "#588157",
      nebenfiguren: "#4A6E4B",
    },
  },
  raureif: {
    name: "Raureif",
    dunkel: false,
    werte: {
      ...pergamentWerte,
      hintergrund: "#F6F8FA",
      kartenflaeche: "#FCFDFE",
      primaer: "#2E5A7A",
      sekundaer: "#C9D8E3",
      tertiaer: "#5C6B78",
      dunkelbraun: "#1E2A35",
      ghost: "#EBF0F4",
      ghostframe: "#D8E0E7",
      traenen: "#2F6FA8",
      nebenfiguren: "#5C6B78",
      grusel: "#3E4A56",
    },
  },
  // Palette des CEO (REQ-068, 2026-11-25). „Schrift tertiär“ (#6E5468) ist nur im REQ vermerkt.
  minztraube: {
    name: "Minztraube",
    dunkel: false,
    werte: {
      ...pergamentWerte,
      hintergrund: "#F6F8FA",
      kartenflaeche: "#FCFDFE",
      primaer: "#9B287B",
      sekundaer: "#EBCFE3",
      tertiaer: "#5C164E",
      dunkelbraun: "#170F11",
      ghost: "#EBF0F4",
      ghostframe: "#D8E0E7",
      nebenfiguren: "#5C164E",
      // „Plot Twist“ wäre sonst fast gleich „Primär“.
      plottwist: "#6D4C8D",
      spannung: "#4F5FA8",
    },
  },
  // REQ-160 (S17-5). „Schrift tertiär“ (#6E5A62) nur im REQ vermerkt.
  teerose: {
    name: "Teerose",
    dunkel: false,
    werte: {
      ...pergamentWerte,
      hintergrund: "#FFF5EF",
      kartenflaeche: "#FFFBF8",
      primaer: "#6D6875",
      sekundaer: "#FFCDB2",
      tertiaer: "#7E5C66",
      dunkelbraun: "#3A3540",
      ghost: "#FBE6DC",
      ghostframe: "#F0D0C4",
      nebenfiguren: "#7E5C66",
      romantik: "#B5838D",
    },
  },
  // REQ-160 (S17-7): Hintergrund wie „Pergament“. „Schrift tertiär“ (#5E503F) nur im REQ vermerkt.
  elfenbein: {
    name: "Elfenbein",
    dunkel: false,
    werte: {
      ...pergamentWerte,
      hintergrund: "#FAF6EB",
      kartenflaeche: "#FFFDF8",
      primaer: "#49111C",
      sekundaer: "#DCCFC2",
      tertiaer: "#6B5A47",
      dunkelbraun: "#0A0908",
      ghost: "#E7E4E0",
      ghostframe: "#D3CBC2",
      nebenfiguren: "#6B5A47",
      // „Spice“ wäre sonst fast gleich „Primär“.
      spice: "#C4553A",
    },
  },
  // REQ-160 (S17-6): ersetzt „Nachtlektüre“ unter deren Kennung "nachtlektuere" (gespeicherte Wahl → Nachtwald).
  // „Schrift tertiär“ (#A9B59C) nur im REQ vermerkt.
  nachtlektuere: {
    name: "Nachtwald",
    dunkel: true,
    werte: {
      ...dunkleSonderfarben,
      hintergrund: "#18221D",
      kartenflaeche: "#212D27",
      primaer: "#A3B18A",
      sekundaer: "#3A5A40",
      tertiaer: "#B7C2A6",
      dunkelbraun: "#ECEAE2",
      ghost: "#202C26",
      ghostframe: "#344E41",
      nebenfiguren: "#B7C2A6",
    },
  },
  polarnacht: {
    name: "Polarnacht",
    dunkel: true,
    werte: {
      ...dunkleSonderfarben,
      hintergrund: "#0F1620",
      kartenflaeche: "#18222F",
      primaer: "#8EC5E8",
      sekundaer: "#24364A",
      tertiaer: "#9BABBB",
      dunkelbraun: "#E8F0F6",
      ghost: "#172030",
      ghostframe: "#253244",
      nebenfiguren: "#9BABBB",
    },
  },
  // Palette des CEO (REQ-068, 2026-11-25). „Schrift tertiär“ (#A88DA2) ist nur im REQ vermerkt.
  traubennacht: {
    name: "Traubennacht",
    dunkel: true,
    werte: {
      ...dunkleSonderfarben,
      hintergrund: "#170F11",
      kartenflaeche: "#24191D",
      primaer: "#D46BB6",
      sekundaer: "#5C164E",
      tertiaer: "#B79AB0",
      dunkelbraun: "#F6F8FA",
      ghost: "#22171B",
      ghostframe: "#402039",
      nebenfiguren: "#B79AB0",
      // „Plot Twist“ wäre sonst fast gleich „Primär“.
      plottwist: "#A98BE0",
      grusel: "#A4ACB4",
    },
  },
  // REQ-160 (S17-7), Werte vom 2026-11-26. „Schrift tertiär“ (#A39A90) nur im REQ vermerkt.
  gothicromance: {
    name: "Gothic Romance",
    dunkel: true,
    werte: {
      ...dunkleSonderfarben,
      hintergrund: "#0A0908",
      kartenflaeche: "#1A1716",
      primaer: "#A9927D",
      sekundaer: "#49111C",
      tertiaer: "#8C7E6E",
      dunkelbraun: "#F2F4F3",
      ghost: "#161413",
      ghostframe: "#5E503F",
      nebenfiguren: "#8C7E6E",
    },
  },
  // REQ-160 (S17-5). „Schrift tertiär“ (#C9A9AE) nur im REQ vermerkt.
  rauchquarz: {
    name: "Rauchquarz",
    dunkel: true,
    werte: {
      ...dunkleSonderfarben,
      hintergrund: "#1F1C23",
      kartenflaeche: "#2A262F",
      primaer: "#FFB4A2",
      sekundaer: "#4A4550",
      tertiaer: "#D4AAB0",
      dunkelbraun: "#FFE3D3",
      ghost: "#29252E",
      ghostframe: "#45404D",
      nebenfiguren: "#D4AAB0",
      // „Romantik“ wäre sonst fast gleich „Primär“.
      romantik: "#E5989B",
    },
  },
};

/** Reihenfolge der Farbdesigns, innerhalb der Gruppen „Hell“ und „Dunkel“ maßgeblich (REQ-160 AK-1, AK-2). */
export const farbdesignReihenfolge: readonly FarbdesignId[] = [
  "klassisch",
  "salbei",
  "raureif",
  "minztraube",
  "teerose",
  "elfenbein",
  "nachtlektuere",
  "polarnacht",
  "traubennacht",
  "gothicromance",
  "rauchquarz",
];

/** Gespeicherte Kennung → Farbdesign; ungültig → undefined (Kennungen bis 0.16.1 gelten unverändert, REQ-160 AK-4). */
export const farbdesignAusGespeichert = (wert: unknown): FarbdesignId | undefined =>
  istFarbdesignId(wert) ? wert : undefined;

/** Gruppen der Pillen „Hell“ / „Dunkel“ im Fenster „Design“ (REQ-110). */
export type FarbdesignGruppe = "hell" | "dunkel";

export const farbdesignGruppen: readonly {
  id: FarbdesignGruppe;
  name: string;
}[] = [
  { id: "hell", name: "Hell" },
  { id: "dunkel", name: "Dunkel" },
];

/** Gruppe eines Farbdesigns laut zentraler Einordnung (REQ-068). */
export const farbdesignGruppe = (id: FarbdesignId): FarbdesignGruppe =>
  farbdesigns[id].dunkel ? "dunkel" : "hell";

/** Farbdesigns einer Gruppe in der festen Reihenfolge (REQ-068, REQ-110). */
export const farbdesignsDerGruppe = (
  gruppe: FarbdesignGruppe,
): FarbdesignId[] =>
  farbdesignReihenfolge.filter((id) => farbdesignGruppe(id) === gruppe);

/** Farbdesign ohne Nutzerwahl (REQ-160 AK-3). */
export const standardFarbdesign: FarbdesignId = "klassisch";

export const istFarbdesignId = (wert: unknown): wert is FarbdesignId =>
  typeof wert === "string" &&
  (farbdesignReihenfolge as readonly string[]).includes(wert);

/** Farbrubriken der fünf Farbkreise je Design (REQ-068). */
export const designVorschauRubriken: readonly FarbrubrikId[] = [
  "hintergrund",
  "primaer",
  "sekundaer",
  "tertiaer",
  "dunkelbraun",
];

/**
 * Warme Schattenfarbe (REQ-065 AK-11), aus den Rubriken des aktiven Designs abgeleitet
 * (CSS-Variable `--bz-schattenfarbe`, gesetzt in farbVariablen).
 */
export const schattenFarbe = "var(--bz-schattenfarbe)";

export type NavigationsFarbrolle =
  | "navigationshintergrund"
  | "hervorhebungsfarbe"
  | "aktivfarbe"
  | "inaktivfarbe";

/** Aus welcher Farbrubrik jede Farbrolle der Hauptnavigation ihre Farbe bezieht. */
export const navigationsFarbrollen: Record<NavigationsFarbrolle, FarbrubrikId> =
  {
    navigationshintergrund: "hintergrund",
    hervorhebungsfarbe: "sekundaer",
    aktivfarbe: "primaer",
    inaktivfarbe: "tertiaer",
  };

/** Farbrollen der Seite „Bücher“ (REQ-005, REQ-006, REQ-009 bis REQ-012). */
export type BuecherFarbrolle =
  | "ueberschrift"
  | "filterschaltflaecheHintergrund"
  | "filterschaltflaecheVordergrund"
  | "plusschaltflaecheHintergrund"
  | "plusschaltflaecheVordergrund"
  | "filterAktivHintergrund"
  | "filterAktivSchrift"
  | "filterInaktivHintergrund"
  | "filterInaktivRahmen"
  | "filterInaktivSchrift"
  | "abschnittsueberschrift"
  | "alleAnsehen"
  | "buchtitel"
  | "coverplatzhalterFlaeche"
  | "coverplatzhalterIcon"
  | "leerplatzhalterFlaeche"
  | "leerplatzhalterRahmen"
  | "leerplatzhalterIcon"
  | "leerplatzhalterText"
  | "abschnittsplatzhalterText";

/** Aus welcher Farbrubrik jede Farbrolle der Seite „Bücher“ ihre Farbe bezieht (Tabellen „Farben“ der REQs). */
export const buecherFarbrollen: Record<BuecherFarbrolle, FarbrubrikId> = {
  ueberschrift: "tertiaer",
  filterschaltflaecheHintergrund: "hintergrund",
  filterschaltflaecheVordergrund: "tertiaer",
  plusschaltflaecheHintergrund: "primaer",
  plusschaltflaecheVordergrund: "hintergrund",
  filterAktivHintergrund: "tertiaer",
  filterAktivSchrift: "hintergrund",
  filterInaktivHintergrund: "ghost",
  filterInaktivRahmen: "ghostframe",
  filterInaktivSchrift: "tertiaer",
  abschnittsueberschrift: "tertiaer",
  alleAnsehen: "primaer",
  buchtitel: "dunkelbraun",
  coverplatzhalterFlaeche: "ghost",
  coverplatzhalterIcon: "primaer",
  leerplatzhalterFlaeche: "ghost",
  leerplatzhalterRahmen: "ghostframe",
  leerplatzhalterIcon: "primaer",
  leerplatzhalterText: "primaer",
  abschnittsplatzhalterText: "primaer",
};

/** Farbrollen des Fensters „Buchdetails“ mit Auswahlmenü, Kamera und Zuschnitt (REQ-013 bis REQ-018). */
export type BuchdetailsFarbrolle =
  | "kopfzeilenSymbol"
  | "coverflaeche"
  | "covertitel"
  | "bereichsflaeche"
  | "bereichsrahmen"
  | "bereichsbeschriftung"
  | "rueckseitentext"
  | "seitenanzeigeAktiv"
  | "seitenanzeigeInaktiv"
  | "titel"
  | "auswahlmenueFlaeche"
  | "auswahlmenueSchrift"
  | "auswahlmenueIcon"
  | "kameraFlaeche"
  | "kameraHinweis"
  | "ausloeserFlaeche"
  | "ausloeserRahmen"
  | "zuschnittFlaeche"
  | "zuschnittEckpunkt"
  | "zuschnittRahmen"
  | "bestaetigenFlaeche"
  | "bestaetigenSchrift";

/**
 * Aus welcher Farbrubrik jede Farbrolle der Buchdetails ihre Farbe bezieht.
 * Auswahlmenü (REQ-015): im Referenzbild gemessen Fläche ≈ #F6F2E7 (leicht durchscheinend),
 * Schrift und Icons ≈ #271E15. Es gibt keine eigene Rubrik dafür; zugeordnet sind die
 * nächstliegenden bestehenden Rubriken „Hintergrund“ bzw. „Dunkelbraun“.
 */
export const buchdetailsFarbrollen: Record<BuchdetailsFarbrolle, FarbrubrikId> =
  {
    kopfzeilenSymbol: "tertiaer",
    coverflaeche: "primaer",
    covertitel: "hintergrund",
    bereichsflaeche: "ghost",
    bereichsrahmen: "ghostframe",
    bereichsbeschriftung: "primaer",
    rueckseitentext: "dunkelbraun",
    seitenanzeigeAktiv: "primaer",
    seitenanzeigeInaktiv: "tertiaer",
    titel: "tertiaer",
    auswahlmenueFlaeche: "hintergrund",
    auswahlmenueSchrift: "dunkelbraun",
    auswahlmenueIcon: "dunkelbraun",
    kameraFlaeche: "hintergrund",
    kameraHinweis: "tertiaer",
    ausloeserFlaeche: "hintergrund",
    ausloeserRahmen: "primaer",
    zuschnittFlaeche: "hintergrund",
    zuschnittEckpunkt: "primaer",
    zuschnittRahmen: "primaer",
    bestaetigenFlaeche: "primaer",
    bestaetigenSchrift: "hintergrund",
  };

/** Farbrollen „Lesestatus und Fortschritt“ in den Buchdetails (REQ-021 bis REQ-028). */
export type FortschrittFarbrolle =
  | "autor"
  | "statuspilleFlaeche"
  | "statuspilleSchrift"
  | "statuspilleIcon"
  | "statuspillePfeile"
  | "statusmenueFlaeche"
  | "statusmenueSchrift"
  | "statusmenueIcon"
  | "balkenLeer"
  | "balkenFuellung"
  | "fortschrittText"
  | "fortschrittHerz"
  | "statistikFlaeche"
  | "statistikRahmen"
  | "statistikTrennlinie"
  | "statistikText"
  | "flammeUmriss"
  | "flammeUnten"
  | "flammeOben"
  | "flammeZahlAktiv"
  | "flammeZahlInaktiv"
  | "blattFlaeche"
  | "ziehgriff"
  | "blattUeberschrift"
  | "blattUntertitel"
  | "schliessenFlaeche"
  | "schliessenRahmen"
  | "schliessenIcon"
  | "umschalterAktiv"
  | "umschalterInaktiv"
  | "umschalterSchrift"
  | "eingabeFlaeche"
  | "eingabeRahmen"
  | "eingabeSchrift"
  | "sichernFlaeche"
  | "sichernSchrift"
  | "hinweis"
  | "eingabeFehler"
  | "flammeAusgegraut"
  | "flammeZahlAusgegraut"
  // Zeile „Gelesen am“ und Monatsansicht im Menü „Aktuelle Seite“ (REQ-149).
  | "gelesenAmBeschriftung"
  | "gelesenAmWert"
  | "kalenderFlaeche"
  | "kalenderRahmen"
  | "kalenderTitel"
  | "kalenderPfeil"
  | "kalenderWochentag"
  | "kalenderTag"
  | "kalenderGesperrt"
  | "kalenderHeute"
  | "kalenderGewaehltFlaeche"
  | "kalenderGewaehltSchrift"
  | "kalenderPunkt"
  // Startseite „Gerade am Lesen“, Variante B (REQ-102): groß „72 %“, darunter „Seite x von y“.
  | "startProzent"
  | "startSeiten";

/** Aus welcher Farbrubrik jede Farbrolle „Lesestatus und Fortschritt“ ihre Farbe bezieht (Farbangaben der REQs 021–028). */
export const fortschrittFarbrollen: Record<FortschrittFarbrolle, FarbrubrikId> =
  {
    autor: "tertiaer",
    statuspilleFlaeche: "primaer",
    statuspilleSchrift: "hintergrund",
    statuspilleIcon: "hintergrund",
    statuspillePfeile: "hintergrund",
    // Statusmenü wie das Auswahlmenü der Buchdarstellung (REQ-022, AK-8).
    statusmenueFlaeche: buchdetailsFarbrollen.auswahlmenueFlaeche,
    statusmenueSchrift: buchdetailsFarbrollen.auswahlmenueSchrift,
    statusmenueIcon: buchdetailsFarbrollen.auswahlmenueIcon,
    balkenLeer: "ghostframe",
    balkenFuellung: "primaer",
    fortschrittText: "dunkelbraun",
    fortschrittHerz: "primaer",
    statistikFlaeche: "ghost",
    statistikRahmen: "ghostframe",
    statistikTrennlinie: "ghostframe",
    statistikText: "dunkelbraun",
    flammeUmriss: "ghostframe",
    flammeUnten: "flammerot",
    flammeOben: "flammeorange",
    flammeZahlAktiv: "hintergrund",
    // Ausgegraute Gesamt-Streak-Flamme (REQ-108): gestern gelesen, heute noch nicht. Fläche GhostFrame, Zahl Dunkelbraun.
    flammeAusgegraut: "ghostframe",
    flammeZahlAusgegraut: "dunkelbraun",
    // „gedeckt“ (REQ-027): abgeschwächt dargestellt, siehe flammeZahlInaktiv unten.
    flammeZahlInaktiv: "tertiaer",
    blattFlaeche: "hintergrund",
    ziehgriff: "tertiaer",
    blattUeberschrift: "dunkelbraun",
    blattUntertitel: "tertiaer",
    schliessenFlaeche: "ghost",
    schliessenRahmen: "ghostframe",
    schliessenIcon: "dunkelbraun",
    umschalterAktiv: "ghost",
    umschalterInaktiv: "ghostframe",
    umschalterSchrift: "dunkelbraun",
    eingabeFlaeche: "ghost",
    eingabeRahmen: "ghostframe",
    eingabeSchrift: "dunkelbraun",
    sichernFlaeche: "primaer",
    sichernSchrift: "hintergrund",
    hinweis: "primaer",
    // Hervorhebung eines ungültigen Feldes wie „JAHR“ (REQ-031; REQ-063, REQ-064).
    eingabeFehler: "primaer",
    // „Gelesen am“ (REQ-149): heute umrandet, gewählter Tag als gefüllter Kreis in „Primär“, Punkt je Sitzungstag.
    gelesenAmBeschriftung: "dunkelbraun",
    gelesenAmWert: "primaer",
    kalenderFlaeche: "ghost",
    kalenderRahmen: "ghostframe",
    kalenderTitel: "dunkelbraun",
    kalenderPfeil: "dunkelbraun",
    kalenderWochentag: "tertiaer",
    kalenderTag: "dunkelbraun",
    kalenderGesperrt: "ghostframe",
    kalenderHeute: "primaer",
    kalenderGewaehltFlaeche: "primaer",
    kalenderGewaehltSchrift: "hintergrund",
    kalenderPunkt: "primaer",
    startProzent: "primaer",
    startSeiten: "tertiaer",
  };

/** Farbrollen „Buch anlegen“: Menü „Buch hinzufügen“ (REQ-029) und Blatt „Manueller Eintrag“ (REQ-030 bis REQ-032). */
export type BuchAnlegenFarbrolle =
  | "menueFlaeche"
  | "menueRahmen"
  | "menueIconKachel"
  | "menueIcon"
  | "menueOptionTitel"
  | "menueOptionUntertitel"
  | "blattFlaeche"
  | "ziehgriff"
  | "blattUeberschrift"
  | "schliessenFlaeche"
  | "schliessenRahmen"
  | "schliessenIcon"
  | "coverFeldFlaeche"
  | "coverFeldRahmen"
  | "coverFeldInhalt"
  | "formularFlaeche"
  | "formularRahmen"
  | "feldBeschriftung"
  | "platzhalter"
  | "eingabe"
  | "trennlinie"
  | "erscheinungsdatum"
  | "hinzufuegenFlaeche"
  | "hinzufuegenSchrift"
  | "fehler";

/** Aus welcher Farbrubrik jede Farbrolle „Buch anlegen“ ihre Farbe bezieht (Tabellen „Farben“ in REQ-029/REQ-030/REQ-031). */
export const buchAnlegenFarbrollen: Record<BuchAnlegenFarbrolle, FarbrubrikId> =
  {
    menueFlaeche: "hintergrund",
    menueRahmen: "ghostframe",
    menueIconKachel: "ghost",
    menueIcon: "primaer",
    menueOptionTitel: "dunkelbraun",
    menueOptionUntertitel: "tertiaer",
    blattFlaeche: "hintergrund",
    ziehgriff: "tertiaer",
    blattUeberschrift: "dunkelbraun",
    schliessenFlaeche: "ghost",
    schliessenRahmen: "ghostframe",
    schliessenIcon: "dunkelbraun",
    coverFeldFlaeche: "ghost",
    coverFeldRahmen: "ghostframe",
    coverFeldInhalt: "tertiaer",
    formularFlaeche: "ghost",
    formularRahmen: "ghostframe",
    feldBeschriftung: "dunkelbraun",
    platzhalter: "tertiaer",
    eingabe: "dunkelbraun",
    trennlinie: "ghostframe",
    erscheinungsdatum: "primaer",
    hinzufuegenFlaeche: "primaer",
    hinzufuegenSchrift: "hintergrund",
    // Hinweis „Bitte gib einen Titel ein“ und Hervorhebung eines ungültigen Jahres (REQ-031).
    fehler: "primaer",
  };

/** Farbrollen der Übersichten (REQ-036 bis REQ-038, REQ-040, REQ-042), Zuordnung nach den Referenzbildern. */
export type UebersichtFarbrolle =
  | "suchfeldFlaeche"
  | "suchfeldRahmen"
  | "suchfeldIcon"
  | "suchfeldText"
  | "suchfeldPlatzhalter"
  | "anzahl"
  | "umschalterFlaeche"
  | "umschalterRahmen"
  | "umschalterAktivFlaeche"
  | "umschalterAktivIcon"
  | "umschalterInaktivIcon"
  | "sortierFlaeche"
  | "sortierRahmen"
  | "sortierSchrift"
  | "kartenFlaeche"
  | "kartenRahmen"
  | "buchtitel"
  | "autor"
  | "autorIcon"
  | "balkenLeer"
  | "balkenFuellung"
  | "fortschrittText"
  | "statuschipFlaeche"
  | "statuschipSchrift";

/** Aus welcher Farbrubrik jede Farbrolle der Übersichten ihre Farbe bezieht (nur bestehende Rubriken). */
export const uebersichtFarbrollen: Record<UebersichtFarbrolle, FarbrubrikId> = {
  suchfeldFlaeche: "hintergrund",
  suchfeldRahmen: "ghostframe",
  suchfeldIcon: "dunkelbraun",
  suchfeldText: "dunkelbraun",
  suchfeldPlatzhalter: "tertiaer",
  anzahl: "tertiaer",
  umschalterFlaeche: "hintergrund",
  umschalterRahmen: "ghostframe",
  umschalterAktivFlaeche: "dunkelbraun",
  umschalterAktivIcon: "hintergrund",
  umschalterInaktivIcon: "tertiaer",
  sortierFlaeche: "hintergrund",
  sortierRahmen: "ghostframe",
  sortierSchrift: "dunkelbraun",
  kartenFlaeche: "kartenflaeche",
  kartenRahmen: "ghostframe",
  buchtitel: "dunkelbraun",
  autor: "tertiaer",
  autorIcon: "primaer",
  balkenLeer: "ghostframe",
  balkenFuellung: "primaer",
  fortschrittText: "tertiaer",
  statuschipFlaeche: "ghost",
  statuschipSchrift: "primaer",
};

/** CSS-Ausdruck einer Farbrolle der Übersichten, z. B. `var(--bz-farbe-ghostframe)`. */
export const uebersichtFarbe = (rolle: UebersichtFarbrolle): string =>
  rubrikFarbe(uebersichtFarbrollen[rolle]);

/** Name der CSS-Variable einer Farbrubrik, z. B. `--bz-farbe-primaer`. */
export const rubrikVariable = (id: FarbrubrikId): string => `--bz-farbe-${id}`;

/** CSS-Ausdruck, der die Farbe einer Farbrubrik liefert, z. B. `var(--bz-farbe-hintergrund)`. */
export const rubrikFarbe = (id: FarbrubrikId): string =>
  `var(${rubrikVariable(id)})`;

/**
 * Hervorhebung ungültiger Felder (REQ-064): helle Farbdesigns „Primär“, dunkle ein eigenes Rot, weil „Primär“ dort wie
 * normale Schrift wirkt. Mindestens 3 : 1 zu jeder dunklen Feldfläche. Gesetzt in `farbVariablen`.
 */
export const fehlerRotDunkel = "#F2685E";
export const fehlerFarbe = `var(--bz-fehlerfarbe, ${rubrikFarbe("primaer")})`;

/** CSS-Ausdruck einer Farbrolle der Seite „Bücher“, z. B. `var(--bz-farbe-tertiaer)`. */
export const buecherFarbe = (rolle: BuecherFarbrolle): string =>
  rubrikFarbe(buecherFarbrollen[rolle]);

/** CSS-Ausdruck einer Farbrolle der Buchdetails, z. B. `var(--bz-farbe-tertiaer)`. */
export const buchdetailsFarbe = (rolle: BuchdetailsFarbrolle): string =>
  rubrikFarbe(buchdetailsFarbrollen[rolle]);

/**
 * Inaktiver Punkt der Seitenanzeige unter dem Buch (REQ-168): Rolle `seitenanzeigeInaktiv` abgeschwächt, schwächer als
 * die Pille, in jedem hellen Farbdesign mindestens 3 : 1 zum Hintergrund.
 */
export const seitenanzeigePunkt = `color-mix(in srgb, ${rubrikFarbe(buchdetailsFarbrollen.seitenanzeigeInaktiv)} 75%, transparent)`;

/** CSS-Ausdruck einer Farbrolle „Lesestatus und Fortschritt“, z. B. `var(--bz-farbe-primaer)`. */
export const fortschrittFarbe = (rolle: FortschrittFarbrolle): string =>
  rolle === "eingabeFehler" ? fehlerFarbe : rubrikFarbe(fortschrittFarbrollen[rolle]);

/** Gedeckte Zahl „0“ in der Flamme bei Streak 0 (REQ-027), aus der Rolle `flammeZahlInaktiv` abgeschwächt. */
export const flammeZahlGedeckt = `color-mix(in srgb, ${rubrikFarbe(fortschrittFarbrollen.flammeZahlInaktiv)} 55%, transparent)`;

/** Untere Kante der Pille „Sichern“ (Referenzbild REQ-024/REQ-025), aus „Primär“ und „Dunkelbraun“ abgeleitet. */
export const sichernKante = `0 4px 0 color-mix(in srgb, ${rubrikFarbe("primaer")} 70%, ${rubrikFarbe("dunkelbraun")})`;

/** CSS-Ausdruck einer Farbrolle „Buch anlegen“, z. B. `var(--bz-farbe-ghost)`. */
export const buchAnlegenFarbe = (rolle: BuchAnlegenFarbrolle): string =>
  rolle === "fehler" ? fehlerFarbe : rubrikFarbe(buchAnlegenFarbrollen[rolle]);

/**
 * Abdunklung hinter Menüs (Menü „Buch hinzufügen“, REQ-029; Vorbild Menü „Aktuelle Seite“, REQ-024).
 * Aus „Dunkelbraun“ abgeleitet, damit kein eigener Farbwert entsteht. Stärke prüft der CEO im Prototyp.
 */
export const abdunklung = `color-mix(in srgb, ${schattenFarbe} 28%, transparent)`;

/** Schatten des Menüs „Buch hinzufügen“ (Referenzbild), aus „Dunkelbraun“ abgeleitet. */
export const plusMenueSchatten = `0 10px 30px color-mix(in srgb, ${schattenFarbe} 18%, transparent)`;

/** Weicher Schatten der Coverfläche in den Buchdetails (Referenzbild), aus „Dunkelbraun“ abgeleitet. */
export const buchdetailsCoverSchatten = `0 10px 24px color-mix(in srgb, ${schattenFarbe} 22%, transparent)`;

/** Schatten der Lupe im Zuschnitt (REQ-070), aus „Dunkelbraun“ abgeleitet. */
export const zuschnittLupeSchatten = `0 4px 14px color-mix(in srgb, ${schattenFarbe} 35%, transparent)`;

/** Schatten des Auswahlmenüs (REQ-015, Referenzbild), aus „Dunkelbraun“ abgeleitet. */
export const auswahlmenueSchatten = `0 8px 28px color-mix(in srgb, ${schattenFarbe} 20%, transparent)`;

/** Leicht durchscheinende Fläche des Auswahlmenüs (Referenzbild: Inhalt darunter schimmert durch). */
export const auswahlmenueFlaeche = `color-mix(in srgb, ${rubrikFarbe(buchdetailsFarbrollen.auswahlmenueFlaeche)} 92%, transparent)`;

/**
 * Dezenter Schatten der Coverflächen (REQ-009). Die Schattenfarbe ist aus der
 * Rubrik „Dunkelbraun“ abgeleitet (abgeschwächt), damit kein eigener Farbwert entsteht.
 */
export const coverSchatten = `0 2px 6px color-mix(in srgb, ${schattenFarbe} 25%, transparent)`;

/**
 * Setzt alle Farb-CSS-Variablen auf ein Element (z. B. `<html>`), damit auch
 * Bereiche außerhalb der App-Wurzel (html/body) die Farbrubriken nutzen können.
 */
export function farbVariablenAnwenden(
  ziel: HTMLElement,
  design: FarbdesignId = standardFarbdesign,
): void {
  for (const [name, wert] of Object.entries(farbVariablen(design))) {
    ziel.style.setProperty(name, wert);
  }
}

/** Name der CSS-Variable einer Navigations-Farbrolle, z. B. `--bz-nav-aktivfarbe`. */
export const navRolleVariable = (rolle: NavigationsFarbrolle): string =>
  `--bz-nav-${rolle}`;

/** CSS-Ausdruck, der die Farbe einer Navigations-Farbrolle liefert. */
export const navFarbe = (rolle: NavigationsFarbrolle): string =>
  `var(${navRolleVariable(rolle)})`;

/**
 * Alle Farb-CSS-Variablen: die Rubriken mit ihren Werten und die
 * Navigations-Farbrollen als Verweis auf ihre Rubrik.
 */
export function farbVariablen(
  design: FarbdesignId = standardFarbdesign,
): Record<string, string> {
  return farbVariablenAus(farbdesigns[design].werte, farbdesigns[design].dunkel);
}

/** Wie `farbVariablen`, aber aus einem Satz Werte ohne Farbdesign (Tageszeiten des Stils „Fensterplatz“, REQ-199). */
export function farbVariablenAus(werte: Readonly<Record<FarbrubrikId, string>>, dunkel: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const id of Object.keys(farbrubriken) as FarbrubrikId[]) {
    vars[rubrikVariable(id)] = werte[id];
  }
  for (const [rolle, rubrik] of Object.entries(navigationsFarbrollen) as [
    NavigationsFarbrolle,
    FarbrubrikId,
  ][]) {
    vars[navRolleVariable(rolle)] = `var(${rubrikVariable(rubrik)})`;
  }
  // Warme Schatten: hell aus „Dunkelbraun“, dunkel aus abgedunkeltem „Hintergrund“ (sonst leuchtende Schatten).
  vars["--bz-schattenfarbe"] = dunkel
    ? `color-mix(in srgb, var(${rubrikVariable("hintergrund")}) 35%, black)`
    : `var(${rubrikVariable("dunkelbraun")})`;
  vars["--bz-fehlerfarbe"] = dunkel ? fehlerRotDunkel : `var(${rubrikVariable("primaer")})`;
  return vars;
}

/** Farbrollen der Buchdetails: Reiterleiste (REQ-043), Reiter „Rezension“ (REQ-044, REQ-047) und Schreibfenster (REQ-049). */
export type RezensionFarbrolle =
  | "reiterleisteFlaeche"
  | "reiterAktivFlaeche"
  | "reiterAktivSchrift"
  | "reiterInaktivIcon"
  | "abschnittsueberschrift"
  | "abschnittsIcon"
  | "karteFlaeche"
  | "karteRahmen"
  | "trennlinie"
  | "kriteriumName"
  | "stufentext"
  | "schreibfeldPlatzhalter"
  | "schreibfeldText"
  | "stiftIcon"
  | "fensterFlaeche"
  | "ziehgriff"
  | "fensterTitel"
  | "fensterAutor"
  | "schliessenFlaeche"
  | "schliessenRahmen"
  | "schliessenIcon"
  | "eingabePlatzhalter"
  | "eingabeText"
  | "sichernFlaeche"
  | "sichernSchrift";

/** Aus welcher Farbrubrik jede Farbrolle ihre Farbe bezieht (nach REF-rezension-01/-04, nur bestehende Rubriken). */
export const rezensionFarbrollen: Record<RezensionFarbrolle, FarbrubrikId> = {
  reiterleisteFlaeche: "ghostframe",
  reiterAktivFlaeche: "primaer",
  reiterAktivSchrift: "hintergrund",
  reiterInaktivIcon: "tertiaer",
  abschnittsueberschrift: "tertiaer",
  abschnittsIcon: "primaer",
  karteFlaeche: "kartenflaeche",
  karteRahmen: "sekundaer",
  trennlinie: "sekundaer",
  kriteriumName: "dunkelbraun",
  stufentext: "tertiaer",
  schreibfeldPlatzhalter: "tertiaer",
  schreibfeldText: "dunkelbraun",
  stiftIcon: "primaer",
  fensterFlaeche: "hintergrund",
  ziehgriff: "tertiaer",
  fensterTitel: "dunkelbraun",
  fensterAutor: "tertiaer",
  schliessenFlaeche: "hintergrund",
  schliessenRahmen: "sekundaer",
  schliessenIcon: "dunkelbraun",
  eingabePlatzhalter: "tertiaer",
  eingabeText: "dunkelbraun",
  sichernFlaeche: "primaer",
  sichernSchrift: "hintergrund",
};

/** CSS-Ausdruck einer Farbrolle der Reiterleiste bzw. des Reiters „Rezension“. */
export const rezensionFarbe = (rolle: RezensionFarbrolle): string =>
  rubrikFarbe(rezensionFarbrollen[rolle]);

/** Farbrubrik je Bewertungskriterium (REQ-046); Schlüssel = Kriterium-ID aus src/domain/bewertung.ts. */
export const kriteriumFarbrubriken = {
  sterne: "sterne",
  tempo: "tempo",
  weltenbau: "weltenbau",
  spice: "spice",
  spannung: "spannung",
  action: "action",
  hauptfiguren: "hauptfiguren",
  nebenfiguren: "nebenfiguren",
  plotTwist: "plottwist",
  traenen: "traenen",
  romantik: "romantik",
  humor: "humor",
  grusel: "grusel",
  dialoge: "dialoge",
} as const satisfies Record<string, FarbrubrikId>;

export type KriteriumFarbe = keyof typeof kriteriumFarbrubriken;

/** Anteil der vollen Farbe in der blassen Farbe (Rest: „Hintergrund“). Kein Akzeptanzkriterium. */
export const BLASS_ANTEIL = 25;

/** Volle Farbe eines Kriteriums (angewähltes Symbol, REQ-046 AK-3). */
export const kriteriumVoll = (id: KriteriumFarbe): string =>
  rubrikFarbe(kriteriumFarbrubriken[id]);

/**
 * Blasse Farbe eines Kriteriums (REQ-046 AK-4): automatisch aus der vollen Farbe und „Hintergrund“ gemischt.
 * Da beide als CSS-Variable eingehen, folgt sie jeder Änderung der vollen Farbe ohne eigenen Wert.
 */
export const kriteriumBlass = (id: KriteriumFarbe): string =>
  `color-mix(in srgb, ${kriteriumVoll(id)} ${BLASS_ANTEIL}%, ${rubrikFarbe("hintergrund")})`;

/** Leichter Schatten der aktiven Reiterpille (REQ-043, Referenzbild), aus „Dunkelbraun“ abgeleitet. */
export const reiterPilleSchatten = `0 2px 6px color-mix(in srgb, ${schattenFarbe} 18%, transparent)`;

/** Farbrollen des Reiters „Details“ (REQ-051 bis REQ-056) und des Fensters „Format“ (REQ-058), nach REF-details-01 bis -03. */
export type DetailsFarbrolle =
  | "ueberschrift"
  | "bearbeiten"
  | "pilleGefuelltFlaeche"
  | "pilleGefuelltSchrift"
  | "pilleGestricheltRahmen"
  | "pilleGestricheltSchrift"
  | "sammlungRahmen"
  | "sammlungSchrift"
  | "karteFlaeche"
  | "karteRahmen"
  | "trennlinie"
  | "zeileBezeichnung"
  | "zeileWert"
  | "zeilePfeil"
  | "preisLeer"
  | "zeileFehler"
  | "kachelFlaeche"
  | "kachelRahmen"
  | "kachelGewaehltFlaeche"
  | "kachelGewaehltRahmen"
  | "kachelSchrift"
  | "kachelGewaehltSchrift"
  | "kachelIcon"
  | "hakenFlaeche"
  | "hakenIcon"
  | "kreisRahmen"
  | "unterKachelFlaeche"
  | "buchDunkel"
  | "buchAkzent"
  | "sonderPilleFlaeche"
  | "sonderPilleSchrift"
  | "sonderPilleGewaehltSchrift"
  | "sonderGewaehlt"
  | "exemplarFrage"
  | "exemplarFlaeche"
  | "exemplarGewaehltFlaeche"
  | "exemplarSchrift"
  | "exemplarGewaehltSchrift";

/** Aus welcher Farbrubrik jede Farbrolle des Reiters „Details“ ihre Farbe bezieht (nur bestehende Rubriken). */
export const detailsFarbrollen: Record<DetailsFarbrolle, FarbrubrikId> = {
  ueberschrift: "dunkelbraun",
  bearbeiten: "primaer",
  pilleGefuelltFlaeche: "primaer",
  pilleGefuelltSchrift: "hintergrund",
  pilleGestricheltRahmen: "sekundaer",
  pilleGestricheltSchrift: "primaer",
  sammlungRahmen: "sekundaer",
  sammlungSchrift: "primaer",
  karteFlaeche: "kartenflaeche",
  karteRahmen: "sekundaer",
  trennlinie: "sekundaer",
  zeileBezeichnung: "dunkelbraun",
  zeileWert: "tertiaer",
  zeilePfeil: "tertiaer",
  preisLeer: "primaer",
  // Ungültiges Feld in der Karte „Ausgabe“ (Seiten im Manuellen Eintrag, REQ-060, AK-5) wie „JAHR“.
  zeileFehler: "primaer",
  kachelFlaeche: "kartenflaeche",
  kachelRahmen: "sekundaer",
  kachelGewaehltFlaeche: "ghost",
  kachelGewaehltRahmen: "primaer",
  kachelSchrift: "tertiaer",
  kachelGewaehltSchrift: "primaer",
  kachelIcon: "tertiaer",
  hakenFlaeche: "primaer",
  hakenIcon: "hintergrund",
  kreisRahmen: "sekundaer",
  unterKachelFlaeche: "ghost",
  buchDunkel: "primaer",
  buchAkzent: "action",
  sonderPilleFlaeche: "ghost",
  sonderPilleSchrift: "tertiaer",
  sonderPilleGewaehltSchrift: "primaer",
  sonderGewaehlt: "dunkelbraun",
  exemplarFrage: "tertiaer",
  exemplarFlaeche: "ghost",
  exemplarGewaehltFlaeche: "hintergrund",
  exemplarSchrift: "tertiaer",
  exemplarGewaehltSchrift: "dunkelbraun",
};

/** CSS-Ausdruck einer Farbrolle des Reiters „Details“ bzw. des Fensters „Format“. */
export const detailsFarbe = (rolle: DetailsFarbrolle): string =>
  rolle === "zeileFehler" ? fehlerFarbe : rubrikFarbe(detailsFarbrollen[rolle]);

/** Blasse Fläche einer gewählten Sonderausgabe (Referenzbild), aus „Primär“ und „Hintergrund“ gemischt. */
export const sonderPilleGewaehltFlaeche = `color-mix(in srgb, ${rubrikFarbe("primaer")} 14%, ${rubrikFarbe("hintergrund")})`;

/** Helles Buch (Taschenbuch, Kleinformat) im Fenster „Format“, aus „Primär“ und „Hintergrund“ gemischt. */
export const buchHellFlaeche = `color-mix(in srgb, ${rubrikFarbe("primaer")} 45%, ${rubrikFarbe("hintergrund")})`;

/** Farbrollen „Barcode scannen“: Scan-Bildschirm (REQ-061) und Auswahlfenster (REQ-062), nur bestehende Rubriken. */
export type BarcodeFarbrolle =
  | "scanFlaeche"
  | "scanText"
  | "scanRahmen"
  | "schliessenFlaeche"
  | "schliessenIcon"
  | "lampeFlaeche"
  | "lampeIcon"
  | "auswahlFlaeche"
  | "auswahlUeberschrift"
  | "auswahlText"
  | "trefferFlaeche"
  | "trefferRahmen"
  | "trefferTitel"
  | "trefferText"
  | "quelle"
  | "zurueckIcon";

/** Aus welcher Farbrubrik jede Farbrolle „Barcode scannen“ ihre Farbe bezieht (nach REF-barcode-01-scan). */
export const barcodeFarbrollen: Record<BarcodeFarbrolle, FarbrubrikId> = {
  // Fläche nur sichtbar, wenn kein natives Kamerabild dahinter liegt (Web, Start der Kamera).
  scanFlaeche: "dunkelbraun",
  scanText: "hintergrund",
  scanRahmen: "hintergrund",
  schliessenFlaeche: "hintergrund",
  schliessenIcon: "dunkelbraun",
  lampeFlaeche: "dunkelbraun",
  lampeIcon: "hintergrund",
  auswahlFlaeche: "hintergrund",
  auswahlUeberschrift: "dunkelbraun",
  auswahlText: "tertiaer",
  trefferFlaeche: "ghost",
  trefferRahmen: "ghostframe",
  trefferTitel: "dunkelbraun",
  trefferText: "tertiaer",
  quelle: "primaer",
  zurueckIcon: "dunkelbraun",
};

/** CSS-Ausdruck einer Farbrolle „Barcode scannen“. */
export const barcodeFarbe = (rolle: BarcodeFarbrolle): string =>
  rubrikFarbe(barcodeFarbrollen[rolle]);

/** Weicher, warmer Schatten von Karten statt eines harten Rahmens (REQ-065 AK-11). */
export const kartenSchatten = `0 1px 2px color-mix(in srgb, ${schattenFarbe} 10%, transparent), 0 6px 18px color-mix(in srgb, ${schattenFarbe} 12%, transparent)`;

/** Farbrollen der 3D-Ansicht (REQ-074, REQ-076, REQ-078). */
export type Ansicht3dFarbrolle =
  | "modellFlaeche"
  | "modellTitel"
  | "rueckseiteFlaeche"
  | "rueckseitentext"
  | "schleier"
  | "titel"
  | "autor"
  | "schliessenFlaeche"
  | "schliessenIcon"
  | "pilleFlaeche"
  | "pilleSchrift"
  | "hinweisFlaeche"
  | "hinweisSchrift";

/**
 * Aus welcher Farbrubrik jede Farbrolle der 3D-Ansicht ihre Farbe bezieht. Cover, Rücken und Rückseite ohne
 * Bild sind „Primär“ (REQ-076); alle übrigen Zuordnungen prüft der CEO im Prototyp.
 */
export const ansicht3dFarbrollen: Record<Ansicht3dFarbrolle, FarbrubrikId> = {
  modellFlaeche: "primaer",
  modellTitel: "hintergrund",
  // Rückseite mit Text statt Foto: Farbe der leeren Felder (REQ-177).
  rueckseiteFlaeche: "ghost",
  rueckseitentext: "dunkelbraun",
  schleier: "hintergrund",
  titel: "dunkelbraun",
  autor: "tertiaer",
  schliessenFlaeche: "hintergrund",
  schliessenIcon: "dunkelbraun",
  pilleFlaeche: "tertiaer",
  pilleSchrift: "hintergrund",
  hinweisFlaeche: "dunkelbraun",
  hinweisSchrift: "hintergrund",
};

/** CSS-Ausdruck einer Farbrolle der 3D-Ansicht, z. B. `var(--bz-farbe-primaer)`. */
export const ansicht3dFarbe = (rolle: Ansicht3dFarbrolle): string =>
  rubrikFarbe(ansicht3dFarbrollen[rolle]);

/** Farbrollen des Seitenmusters (Buchseiten: Schnitt, Ober- und Unterkante ohne Bild). */
export type SeitenmusterFarbrolle = "flaeche" | "linie";

/**
 * Feste, designunabhängige Farben des Seitenmusters (CEO-Vorgabe 2026-11-22: Buchseiten immer warmweiß,
 * egal welches Design). Standardwerte auf Zuruf – werden von den Farbdesigns NICHT überschrieben,
 * deshalb direkte Farbwerte statt CSS-Variable einer Farbrubrik.
 */
export const seitenmusterFarben: Record<SeitenmusterFarbrolle, Farbrubrik> = {
  flaeche: { name: "Seiten Fläche", wert: "#F4EDE0" },
  linie: { name: "Seiten Linie", wert: "#E2D6C2" },
};

/**
 * Kontrastfarben für Schrift und Herz-Icon auf einer vom Nutzer gesetzten Buchfarbe (REQ-163, Auslegung): hell auf
 * dunkler, dunkel auf heller Buchfarbe. Feste Werte (die Buchfarbe ist ebenfalls designunabhängig), auf Zuruf.
 */
export type BuchfarbeKontrastRolle = "hell" | "dunkel";
export const buchfarbeKontrastFarben: Record<BuchfarbeKontrastRolle, Farbrubrik> = {
  hell: { name: "Kontrast hell", wert: "#FBF7F0" },
  dunkel: { name: "Kontrast dunkel", wert: "#2B211C" },
};
/**
 * Grenze hell/dunkel als relative Leuchtdichte (WCAG) der Buchfarbe: darüber dunkle, sonst helle Kontrastfarbe.
 * 0,179 ≈ Punkt gleichen Kontrasts zu Weiß und Schwarz. Zentral, auf Zuruf änderbar.
 */
export const BUCHFARBE_KONTRAST_GRENZE = 0.179;

/**
 * Feste Farben des Farbwählers im Reiter „Farbe“ (REQ-163): Regenbogen-Spur des Farbton-Reglers (0°–360°), Verläufe
 * des Farbfelds (Weiß → Farbton waagerecht, Schwarz von unten) und die Marke im Farbfeld. Designunabhängig.
 */
export const farbwaehlerFarben = {
  regenbogen:
    "linear-gradient(to right, #FF0000 0%, #FFFF00 16.67%, #00FF00 33.33%, #00FFFF 50%, #0000FF 66.67%, #FF00FF 83.33%, #FF0000 100%)",
  feldWeiss: "#FFFFFF",
  feldSchwarz: "#000000",
  markeRahmen: "#FFFFFF",
  markeSchatten: "0 0 0 1px rgba(0, 0, 0, 0.4)",
} as const;

/** Farbwert einer Farbrolle des Seitenmusters (unabhängig vom aktiven Farbdesign). */
export const seitenmusterFarbe = (rolle: SeitenmusterFarbrolle): string =>
  seitenmusterFarben[rolle].wert;

/** Farbrollen des Regalbretts (REQ-124, REQ-125): Walnussholz und Schmiedeeisen. */
export type HolzFarbrolle = "oberkante" | "brett" | "maserung" | "eisen";

/**
 * Feste, designunabhängige Farben des Regalbretts (REQ-124 AK-9): in allen Farbdesigns gleich, auch in dunklen.
 * Standardwerte auf Zuruf – werden von den Farbdesigns NICHT überschrieben, deshalb direkte Farbwerte statt
 * CSS-Variable einer Farbrubrik (wie das Seitenmuster).
 */
export const holzFarben: Record<HolzFarbrolle, Farbrubrik> = {
  oberkante: { name: "Holz Oberkante", wert: "#5E3F2A" },
  brett: { name: "Holz Brett", wert: "#3F2818" },
  maserung: { name: "Holz Maserung", wert: "#2B1A0F" },
  eisen: { name: "Eisen", wert: "#2B2622" },
};

/** Farbwert einer Farbrolle des Regalbretts (unabhängig vom aktiven Farbdesign). */
export const holzFarbe = (rolle: HolzFarbrolle): string => holzFarben[rolle].wert;

/** Leichte Farbunterschiede benachbarter Buchrücken im Statistik-Diagramm (REQ-201): Anteil Weiß bzw. Schwarz. */
const rueckenToene = ["", "white 14%", "black 16%", "white 7%"] as const;
/** Farbe des i-ten Buchrückens aus einer Farbrolle. */
export const rueckenFarbe = (farbe: string, i: number): string => {
  const ton = rueckenToene[i % rueckenToene.length];
  return ton ? `color-mix(in srgb, ${farbe}, ${ton})` : farbe;
};
/** Lichtkante eines Buchrückens. */
export const rueckenLicht = "linear-gradient(90deg, transparent 8%, rgb(255 255 255 / 18%) 8% 22%, transparent 22%)";

/** Einfaches Walnussbrett (Oberkante 3 px, darunter das Brett) für die Regalbretter im Stil „Fensterplatz“. */
export const brettVerlauf = `linear-gradient(${holzFarben.oberkante.wert} 0 3px, ${holzFarben.brett.wert} 3px)`;

/** Schatten unter dem 3D-Modell bzw. der X-Schaltfläche, aus „Dunkelbraun“ abgeleitet. */
export const ansicht3dSchatten = `0 6px 18px color-mix(in srgb, ${schattenFarbe} 22%, transparent)`;

/** Farbrollen der Seite „Statistik“ (REQ-079 bis REQ-090), Zuordnung nach REF-statistik-01 bis -07. */
export type StatistikFarbrolle =
  | "ueberschrift"
  | "pillenleisteFlaeche"
  | "pillenleisteRahmen"
  | "pilleAktivFlaeche"
  | "pilleAktivSchrift"
  | "pilleInaktivSchrift"
  | "pfeilRahmen"
  | "pfeilIcon"
  | "zeitraumTitel"
  | "zeitraumJahr"
  | "karteFlaeche"
  | "karteRahmen"
  | "kachelFlaeche"
  | "kachelRahmen"
  | "kachelGewaehltRahmen"
  | "kachelZahl"
  | "kachelBezeichnung"
  | "kennzahl"
  | "kennzahlEinheit"
  | "vergleich"
  | "hilfslinie"
  | "skala"
  | "balkenLeer"
  | "balkenSessions"
  | "balkenBeendet"
  | "balkenBuecher"
  | "achse"
  | "legende"
  | "serieText"
  | "serieZahl"
  | "wochentag"
  | "tagFlaeche"
  | "tagZahl"
  | "heuteRahmen"
  | "monatKuerzel"
  | "miniFeld"
  | "lesetagFeld";

/** Aus welcher Farbrubrik jede Farbrolle der Seite „Statistik“ ihre Farbe bezieht (neu nur „Gold“, REQ-084/REQ-090). */
export const statistikFarbrollen: Record<StatistikFarbrolle, FarbrubrikId> = {
  ueberschrift: "dunkelbraun",
  pillenleisteFlaeche: "kartenflaeche",
  pillenleisteRahmen: "sekundaer",
  pilleAktivFlaeche: "primaer",
  pilleAktivSchrift: "hintergrund",
  pilleInaktivSchrift: "tertiaer",
  pfeilRahmen: "sekundaer",
  pfeilIcon: "tertiaer",
  zeitraumTitel: "dunkelbraun",
  zeitraumJahr: "tertiaer",
  karteFlaeche: "kartenflaeche",
  karteRahmen: "sekundaer",
  kachelFlaeche: "kartenflaeche",
  kachelRahmen: "sekundaer",
  kachelGewaehltRahmen: "primaer",
  kachelZahl: "dunkelbraun",
  kachelBezeichnung: "tertiaer",
  kennzahl: "dunkelbraun",
  kennzahlEinheit: "tertiaer",
  vergleich: "tertiaer",
  hilfslinie: "ghostframe",
  skala: "tertiaer",
  balkenLeer: "ghostframe",
  balkenSessions: "primaer",
  balkenBeendet: "gold",
  balkenBuecher: "primaer",
  achse: "tertiaer",
  legende: "tertiaer",
  serieText: "tertiaer",
  serieZahl: "dunkelbraun",
  wochentag: "tertiaer",
  tagFlaeche: "ghost",
  tagZahl: "tertiaer",
  heuteRahmen: "primaer",
  monatKuerzel: "tertiaer",
  miniFeld: "ghost",
  lesetagFeld: "primaer",
};

/** CSS-Ausdruck einer Farbrolle der Seite „Statistik“, z. B. `var(--bz-farbe-gold)`. */
export const statistikFarbe = (rolle: StatistikFarbrolle): string =>
  rubrikFarbe(statistikFarbrollen[rolle]);

/** Blasse Fläche der gewählten Kachel (REF-statistik-01), aus „Primär“ und „Kartenfläche“ gemischt. */
export const statistikKachelGewaehltFlaeche = `color-mix(in srgb, ${rubrikFarbe("primaer")} 14%, ${rubrikFarbe("kartenflaeche")})`;

/**
 * Farbrollen der Listen (Sagas, Sammlungen, Bibliotheken): Abschnitt in den Buchdetails, Blatt „Zu einer …
 * hinzufügen“, Listenübersicht, geöffnete Liste und Saga-Zeile unter dem Autor (REQ-095 bis REQ-099).
 */
export type ListenFarbrolle =
  | "ueberschrift"
  | "zurueckIcon"
  | "plusFlaeche"
  | "plusIcon"
  | "stift"
  | "karteFlaeche"
  | "trennlinie"
  | "name"
  | "anzahl"
  | "leerText"
  | "haekchenRahmen"
  | "haekchenFlaeche"
  | "haekchenIcon"
  | "bandBeschriftung"
  | "bandFeldFlaeche"
  | "bandFeldRahmen"
  | "bandFeldSchrift"
  | "fehler"
  | "loeschenSchrift"
  | "rueckfrageText"
  | "neinFlaeche"
  | "neinSchrift"
  | "sagaZeile"
  | "auswahlFlaeche"
  | "auswahlRahmen"
  | "bildFeldFlaeche"
  | "bildFeldRahmen"
  | "bildFeldInhalt";

/** Aus welcher Farbrubrik jede Farbrolle der Listen ihre Farbe bezieht (nur bestehende Rubriken). */
export const listenFarbrollen: Record<ListenFarbrolle, FarbrubrikId> = {
  ueberschrift: "dunkelbraun",
  zurueckIcon: "dunkelbraun",
  plusFlaeche: "primaer",
  plusIcon: "hintergrund",
  stift: "primaer",
  karteFlaeche: "kartenflaeche",
  trennlinie: "sekundaer",
  name: "dunkelbraun",
  anzahl: "tertiaer",
  leerText: "tertiaer",
  haekchenRahmen: "sekundaer",
  haekchenFlaeche: "primaer",
  haekchenIcon: "hintergrund",
  bandBeschriftung: "tertiaer",
  bandFeldFlaeche: "ghost",
  bandFeldRahmen: "ghostframe",
  bandFeldSchrift: "dunkelbraun",
  // Ungültiges Feld (Band, Name) wie das ungültige Feld im Blatt „ISBN“ (REQ-063): Primär.
  fehler: "primaer",
  loeschenSchrift: "primaer",
  rueckfrageText: "dunkelbraun",
  neinFlaeche: "ghost",
  neinSchrift: "dunkelbraun",
  // „Band 1 · The Empyrean“ unter dem Autor (REQ-099) wie die Autorzeile in Tertiär.
  sagaZeile: "tertiaer",
  // Markiertes Buch im Blatt „Bücher auswählen“ (REQ-098, AK-7): Fläche Ghost, Rahmen Primär.
  auswahlFlaeche: "ghost",
  auswahlRahmen: "primaer",
  // Bildfeld im Blatt „Liste bearbeiten“ (REQ-100) wie das Feld „Cover hinzufügen“ (REQ-032).
  bildFeldFlaeche: "ghost",
  bildFeldRahmen: "ghostframe",
  bildFeldInhalt: "tertiaer",
};

/** CSS-Ausdruck einer Farbrolle der Listen. */
export const listenFarbe = (rolle: ListenFarbrolle): string =>
  rolle === "fehler" ? fehlerFarbe : rubrikFarbe(listenFarbrollen[rolle]);

/** Farbrollen der Startseite (REQ-101 bis REQ-104, REQ-106). */
export type StartFarbrolle =
  | "datum"
  | "gruss"
  | "tageszeitIcon"
  | "abschnittsueberschrift"
  | "karteFlaeche"
  | "buchtitel"
  | "autor"
  | "leerText"
  | "jahreszielText"
  | "jahreszielFestlegen"
  | "jahreszielLinie"
  | "jahreszielLinieRest"
  | "regalHinweis"
  | "zitatText"
  | "zitatQuelle"
  | "zitatZeichen";

export const startFarbrollen: Record<StartFarbrolle, FarbrubrikId> = {
  datum: "tertiaer",
  gruss: "dunkelbraun",
  // Tageszeit-Icon in der Akzentfarbe (REQ-101, AK-5: Farbrubrik „Primär“).
  tageszeitIcon: "primaer",
  abschnittsueberschrift: "tertiaer",
  karteFlaeche: "kartenflaeche",
  buchtitel: "dunkelbraun",
  autor: "tertiaer",
  // Hinweis „Gerade kein Buch offen“ wie Platzhaltertexte (REQ-004) in Tertiär.
  leerText: "tertiaer",
  jahreszielText: "dunkelbraun",
  jahreszielFestlegen: "primaer",
  // Fortschrittslinie (REQ-104): gefüllter Teil Primär, Rest abgeschwächt (Ghostframe).
  jahreszielLinie: "primaer",
  jahreszielLinieRest: "ghostframe",
  // Hinweis „Dein erstes Buch <Jahr> wartet“ auf dem leeren Brett (REQ-124) wie Platzhaltertexte in Tertiär.
  regalHinweis: "tertiaer",
  zitatText: "dunkelbraun",
  zitatQuelle: "tertiaer",
  zitatZeichen: "primaer",
};

/** CSS-Ausdruck einer Farbrolle der Startseite. */
export const startFarbe = (rolle: StartFarbrolle): string =>
  rubrikFarbe(startFarbrollen[rolle]);

/** Farbrollen des Reiters „Notizbuch“ und des Blatts „Zitat“ (REQ-105). */
export type NotizbuchFarbrolle =
  | "buchtext"
  | "zitatText"
  | "sprecher"
  | "verknuepfung"
  | "seite"
  | "trennlinie"
  | "plusFlaeche"
  | "plusIcon"
  | "feldFehler"
  | "loeschenSchrift";

export const notizbuchFarbrollen: Record<NotizbuchFarbrolle, FarbrubrikId> = {
  buchtext: "dunkelbraun",
  zitatText: "dunkelbraun",
  sprecher: "tertiaer",
  verknuepfung: "primaer",
  seite: "tertiaer",
  trennlinie: "ghostframe",
  plusFlaeche: "primaer",
  plusIcon: "hintergrund",
  // Leeres Zitat bzw. ungültige Seite wie das ungültige Feld im Blatt „ISBN“ (REQ-063): Primär.
  feldFehler: "primaer",
  loeschenSchrift: "primaer",
};

/** CSS-Ausdruck einer Farbrolle des Reiters „Notizbuch“. */
export const notizbuchFarbe = (rolle: NotizbuchFarbrolle): string =>
  rubrikFarbe(notizbuchFarbrollen[rolle]);

/**
 * Farbrollen der Rückfragefenster „Dieses Buch hast du schon“ (REQ-126) und „‚<Titel>‘ wirklich löschen?“ (REQ-127)
 * sowie des Textes „Buch löschen“ in den Buchdetails (REQ-127).
 */
export type RueckfrageFarbrolle =
  | "fensterFlaeche"
  | "titel"
  | "text"
  | "buchtitel"
  | "format"
  | "hauptFlaeche"
  | "hauptSchrift"
  | "nebenFlaeche"
  | "nebenSchrift"
  | "nebenRahmen"
  | "buchLoeschen";

export const rueckfrageFarbrollen: Record<RueckfrageFarbrolle, FarbrubrikId> = {
  fensterFlaeche: "kartenflaeche",
  titel: "dunkelbraun",
  text: "dunkelbraun",
  buchtitel: "dunkelbraun",
  format: "tertiaer",
  // Hauptknopf („Trotzdem anlegen“, „Löschen“) wie „Sichern“: Primär.
  hauptFlaeche: "primaer",
  hauptSchrift: "hintergrund",
  // Weitere Knöpfe wie „Abbrechen“ bei „Liste löschen?“ (REQ-098): Ghost.
  nebenFlaeche: "ghost",
  nebenSchrift: "dunkelbraun",
  nebenRahmen: "ghostframe",
  // „Buch löschen“ als Text in Primär (REQ-127, AK-1).
  buchLoeschen: "primaer",
};

/** CSS-Ausdruck einer Farbrolle der Rückfragefenster (REQ-126, REQ-127). */
export const rueckfrageFarbe = (rolle: RueckfrageFarbrolle): string =>
  rubrikFarbe(rueckfrageFarbrollen[rolle]);

/** Farbrollen der Auswahlfenster für Genres, Tropes und Inhaltswarnungen (REQ-170 bis REQ-174). */
export type AuswahlFarbrolle =
  | "feldFlaeche"
  | "feldRahmen"
  | "feldIcon"
  | "feldPlatzhalter"
  | "feldSchrift"
  | "ueberschrift"
  | "aktion"
  | "pilleFlaeche"
  | "pilleRahmen"
  | "pilleSchrift"
  | "pilleGewaehltFlaeche"
  | "pilleGewaehltSchrift"
  | "neuRahmen"
  | "neuSchrift"
  | "zaehler"
  | "zeileName"
  | "zeileVerwendung"
  | "trennlinie";

export const auswahlFarbrollen: Record<AuswahlFarbrolle, FarbrubrikId> = {
  feldFlaeche: "kartenflaeche",
  feldRahmen: "sekundaer",
  feldIcon: "tertiaer",
  feldPlatzhalter: "tertiaer",
  feldSchrift: "dunkelbraun",
  ueberschrift: "tertiaer",
  aktion: "primaer",
  pilleFlaeche: "kartenflaeche",
  pilleRahmen: "sekundaer",
  pilleSchrift: "dunkelbraun",
  // Gewählt: vollfarbig wie die gefüllten Pillen der Buchdetails.
  pilleGewaehltFlaeche: "primaer",
  pilleGewaehltSchrift: "hintergrund",
  neuRahmen: "tertiaer",
  neuSchrift: "tertiaer",
  zaehler: "tertiaer",
  zeileName: "dunkelbraun",
  zeileVerwendung: "tertiaer",
  trennlinie: "ghostframe",
};

/** CSS-Ausdruck einer Farbrolle der Auswahlfenster. */
export const auswahlFarbe = (rolle: AuswahlFarbrolle): string =>
  rubrikFarbe(auswahlFarbrollen[rolle]);

/**
 * Farbrollen des Reiters „Bibliothek“ (Ausstellungsregal, REQ-131 bis REQ-139): Leisten, Fenster und Menüs in den
 * Farbrubriken des aktiven Designs.
 */
export type BibliothekFarbrolle =
  | "leisteFlaeche"
  | "leisteText"
  | "leisteTextSchwach"
  | "werkzeugAktiv"
  | "pilleRahmen"
  | "pilleAktivFlaeche"
  | "pilleAktivSchrift"
  | "knopfFlaeche"
  | "knopfSchrift"
  | "hauptFlaeche"
  | "hauptSchrift"
  | "trennlinie"
  | "entfernen"
  | "hakenFlaeche"
  | "hakenRahmen"
  | "hakenIcon"
  | "kennzeichenFlaeche"
  | "kennzeichenSchrift"
  // REQ-154: Karten wie auf der Startseite, Hinweis in einer Ghost-Karte.
  | "karteFlaeche"
  | "hinweisFlaeche"
  | "hinweisRahmen"
  | "hinweisSchrift";

export const bibliothekFarbrollen: Record<BibliothekFarbrolle, FarbrubrikId> = {
  leisteFlaeche: "hintergrund",
  leisteText: "dunkelbraun",
  leisteTextSchwach: "tertiaer",
  // Aktive Auswahl-Kachel in der Sekundär-Fläche wie die Hervorhebung der Hauptnavigation (REQ-154).
  werkzeugAktiv: "sekundaer",
  pilleRahmen: "ghostframe",
  pilleAktivFlaeche: "primaer",
  pilleAktivSchrift: "hintergrund",
  knopfFlaeche: "ghost",
  knopfSchrift: "dunkelbraun",
  hauptFlaeche: "primaer",
  hauptSchrift: "hintergrund",
  trennlinie: "ghostframe",
  // „Aus der Bibliothek entfernen“ in Rot (REQ-138; Farbrolle für Warnungen).
  entfernen: "flammerot",
  hakenFlaeche: "gold",
  hakenRahmen: "sekundaer",
  hakenIcon: "hintergrund",
  kennzeichenFlaeche: "ghost",
  kennzeichenSchrift: "tertiaer",
  // Werkzeugleiste, Leisten und Menüs als Karte wie „Gerade am Lesen“ (REQ-154).
  karteFlaeche: "kartenflaeche",
  // Hinweis der Werkzeugleiste in einer Ghost-Karte (REQ-154, AK-4).
  hinweisFlaeche: "ghost",
  hinweisRahmen: "ghostframe",
  hinweisSchrift: "dunkelbraun",
};

/** CSS-Ausdruck einer Farbrolle des Reiters „Bibliothek“. */
export const bibliothekFarbe = (rolle: BibliothekFarbrolle): string =>
  rubrikFarbe(bibliothekFarbrollen[rolle]);

/** Feste, designunabhängige Farben auf der Wand (Text auf „Helles Holz“, Auswahl, Zielrahmen, Leuchtrahmen). */
export type BibliothekFesteFarbrolle =
  | "wandTitel"
  | "wandText"
  | "kopfPille"
  | "kopfPilleRahmen"
  | "kopfIcon"
  // REQ-151: Hintergründe der Kopfknöpfe bei Kopfschrift „Hell“ (dunkle Pille, helle Icons).
  | "kopfPilleHell"
  | "kopfPilleRahmenHell"
  | "abbrechenFlaecheHell"
  | "auswahl"
  | "zielrahmen"
  | "leuchtrahmen"
  | "leuchtrahmenHell"
  | "hinweisFlaeche"
  | "hinweisSchrift"
  | "plusBrett"
  | "plusBrettHell"
  | "plusBrettDunkel"
  | "plusKreis"
  | "plusIcon"
  | "eingabeFlaeche"
  | "abbrechenFlaeche"
  | "zielrahmenFlaeche"
  | "brettKnopfFlaeche"
  | "brettKnopfRahmen"
  | "brettKnopfSchrift"
  | "tippFlaeche"
  | "menueAbdunklung"
  | "brettSteuerSchrift"
  | "brettName"
  | "pin"
  // REQ-151: Kopfschrift „Hell“ (Titel, Bücheranzahl, Pfeilchen, Kopfknöpfe), in allen Farbdesigns gleich.
  | "kopfschriftHell";

export const bibliothekFesteFarben: Record<BibliothekFesteFarbrolle, Farbrubrik> = {
  wandTitel: { name: "Wand Titel", wert: "#2F2219" },
  wandText: { name: "Wand Text", wert: "#5B4533" },
  // Kopfschrift „Dunkel“ (REQ-151): dunkle Icons auf heller Pille; „Hell“: helle Icons auf dunkler Pille.
  kopfPille: { name: "Kopf Pille", wert: "rgba(250, 246, 235, 0.72)" },
  kopfPilleRahmen: { name: "Kopf Pille Rahmen", wert: "rgba(47, 34, 25, 0.18)" },
  kopfIcon: { name: "Kopf Icon", wert: "#2F2219" },
  kopfPilleHell: { name: "Kopf Pille (Kopfschrift hell)", wert: "rgba(30, 20, 20, 0.45)" },
  kopfPilleRahmenHell: { name: "Kopf Pille Rahmen (Kopfschrift hell)", wert: "rgba(255, 255, 255, 0.18)" },
  abbrechenFlaecheHell: { name: "Abbrechen Fläche (Kopfschrift hell)", wert: "rgba(30, 20, 20, 0.45)" },
  auswahl: { name: "Auswahl", wert: "#E9C46A" },
  zielrahmen: { name: "Zielrahmen", wert: "#FFFFFF" },
  // Goldener, pulsierender Leuchtrahmen neu platzierter Bücher (REQ-137, auf Zuruf änderbar).
  leuchtrahmen: { name: "Leuchtrahmen", wert: "#F5C84A" },
  leuchtrahmenHell: { name: "Leuchtrahmen hell", wert: "#FFF3C4" },
  hinweisFlaeche: { name: "Hinweis Fläche", wert: "rgba(40, 28, 24, 0.95)" },
  hinweisSchrift: { name: "Hinweis Schrift", wert: "#FFFFFF" },
  plusBrett: { name: "Plus-Brett", wert: "#AAAAAA" },
  plusBrettHell: { name: "Plus-Brett hell", wert: "#BBBBBB" },
  plusBrettDunkel: { name: "Plus-Brett dunkel", wert: "#999999" },
  plusKreis: { name: "Plus-Kreis", wert: "rgba(255, 255, 255, 0.85)" },
  plusIcon: { name: "Plus-Icon", wert: "#333333" },
  eingabeFlaeche: { name: "Titel-Eingabe Fläche", wert: "rgba(255, 255, 255, 0.25)" },
  abbrechenFlaeche: { name: "Abbrechen Fläche", wert: "rgba(250, 246, 235, 0.72)" },
  zielrahmenFlaeche: { name: "Zielrahmen Fläche", wert: "rgba(255, 255, 255, 0.12)" },
  brettKnopfFlaeche: { name: "Brett-Knopf Fläche", wert: "rgba(20, 14, 14, 0.8)" },
  brettKnopfRahmen: { name: "Brett-Knopf Rahmen", wert: "rgba(255, 255, 255, 0.35)" },
  brettKnopfSchrift: { name: "Brett-Knopf Schrift", wert: "#FFB4AB" },
  tippFlaeche: { name: "Tipp Fläche", wert: "rgba(250, 246, 235, 0.94)" },
  menueAbdunklung: { name: "Menü Abdunklung", wert: "rgba(0, 0, 0, 0.4)" },
  // Werkzeug „Bretter“ (REQ-144): Knöpfe am Brett, Brettname, Pin fixierter Bücher (REQ-143).
  brettSteuerSchrift: { name: "Brett-Steuerung Schrift", wert: "#FFFFFF" },
  brettName: { name: "Brettname", wert: "#F3EAD8" },
  pin: { name: "Pin", wert: "#FFFFFF" },
  // Helles, fast weißes Creme (REQ-151, Standardwert auf Zuruf änderbar, kein Akzeptanzkriterium).
  kopfschriftHell: { name: "Kopfschrift hell", wert: "#FBF6EA" },
};

/** Schatten und Verläufe im Regal (feste Werte, auf Zuruf änderbar). */
export const regalSchatten = {
  brett: "0 3px 5px rgba(0, 0, 0, 0.35)",
  buch: "1px 0 2px rgba(0, 0, 0, 0.35)",
  gegriffen: "drop-shadow(0 8px 10px rgba(0, 0, 0, 0.45))",
  text: "0 1px 3px #000000",
  ruecken: "linear-gradient(90deg, rgba(0, 0, 0, 0.2), transparent 25%, transparent 75%, rgba(0, 0, 0, 0.2))",
} as const;

export const bibliothekFesteFarbe = (rolle: BibliothekFesteFarbrolle): string =>
  bibliothekFesteFarben[rolle].wert;

/** Farbrollen des Jahresbingos (REQ-181 bis REQ-186), nach docs/requirements/referenzen/bingo-vorschau. */
export type BingoFarbrolle =
  | "titel"
  | "hinweis"
  | "grossFlaeche"
  | "feldFlaeche"
  | "feldRahmen"
  | "feldText"
  | "leer"
  | "geschafftFlaeche"
  | "geschafftText"
  | "reihenRahmen"
  | "stickerLinie"
  | "stickerFlaeche"
  | "stickerGewaehlt"
  | "aktionRahmen"
  | "aktionSchrift"
  | "stempel"
  | "stempelRand";

export const bingoFarbrollen: Record<BingoFarbrolle, FarbrubrikId> = {
  titel: "tertiaer",
  hinweis: "tertiaer",
  grossFlaeche: "hintergrund",
  feldFlaeche: "kartenflaeche",
  feldRahmen: "sekundaer",
  feldText: "dunkelbraun",
  leer: "tertiaer",
  geschafftFlaeche: "ghostframe",
  geschafftText: "tertiaer",
  reihenRahmen: "primaer",
  stickerLinie: "primaer",
  stickerFlaeche: "kartenflaeche",
  stickerGewaehlt: "primaer",
  aktionRahmen: "sekundaer",
  aktionSchrift: "primaer",
  stempel: "primaer",
  stempelRand: "hintergrund",
};

/** CSS-Ausdruck einer Farbrolle des Jahresbingos. */
export const bingoFarbe = (rolle: BingoFarbrolle): string => rubrikFarbe(bingoFarbrollen[rolle]);

/** Halbdeckender Grund hinter dem Text auf einem Feld mit Bild (REQ-182, AK-7). */
export const bingoBildtextFlaeche = `color-mix(in srgb, ${rubrikFarbe("kartenflaeche")} 80%, transparent)`;

/** Farben des Konfettis (REQ-184): drei der Palette, dazu Gold und Apricot; als Farbwerte, weil Canvas keine Variablen kennt. */
export const bingoKonfettiFarben = (id: FarbdesignId): string[] => {
  const { primaer, sekundaer, tertiaer } = farbdesigns[id].werte;
  return [primaer, sekundaer, tertiaer, "#FFD75E", "#F3B9A4"];
};

/** Schatten unter einem Sticker aus der Galerie und unter einem gezogenen Feld. */
export const bingoStickerSchatten = `drop-shadow(0 1px 2px color-mix(in srgb, ${schattenFarbe} 35%, transparent))`;
export const bingoZiehSchatten = `0 8px 20px color-mix(in srgb, ${schattenFarbe} 30%, transparent)`;

/** Farbrollen des Buchfilters (REQ-187, REQ-188): Trichter, Blatt „Filter“, Pillen der aktiven Filter, leeres Ergebnis. */
export type BuchfilterFarbrolle =
  | "trichterFlaeche"
  | "trichterRahmen"
  | "trichterIcon"
  | "trichterAktiv"
  | "plaketteFlaeche"
  | "plaketteSchrift"
  | "ausschluss"
  | "aktivFlaeche"
  | "aktivSchrift"
  | "hinweis"
  | "symbolFlaeche"
  | "symbol"
  | "leerText"
  | "nebenknopfRahmen"
  | "nebenknopfSchrift";

export const buchfilterFarbrollen: Record<BuchfilterFarbrolle, FarbrubrikId> = {
  trichterFlaeche: "kartenflaeche",
  trichterRahmen: "ghostframe",
  trichterIcon: "tertiaer",
  trichterAktiv: "primaer",
  plaketteFlaeche: "primaer",
  plaketteSchrift: "hintergrund",
  ausschluss: "primaer",
  aktivFlaeche: "sekundaer",
  aktivSchrift: "dunkelbraun",
  hinweis: "tertiaer",
  symbolFlaeche: "ghost",
  symbol: "tertiaer",
  leerText: "dunkelbraun",
  nebenknopfRahmen: "sekundaer",
  nebenknopfSchrift: "primaer",
};

/** CSS-Ausdruck einer Farbrolle des Buchfilters. */
export const buchfilterFarbe = (rolle: BuchfilterFarbrolle): string =>
  rubrikFarbe(buchfilterFarbrollen[rolle]);

/** Farbrollen der Speicherwarnung (REQ-189). */
export type SpeicherwarnungFarbrolle =
  | "symbolFlaeche"
  | "symbol"
  | "ueberschrift"
  | "text"
  | "karteFlaeche"
  | "karteTitel";

export const speicherwarnungFarbrollen: Record<SpeicherwarnungFarbrolle, FarbrubrikId> = {
  symbolFlaeche: "ghost",
  symbol: "primaer",
  ueberschrift: "tertiaer",
  text: "dunkelbraun",
  karteFlaeche: "kartenflaeche",
  karteTitel: "primaer",
};

/** CSS-Ausdruck einer Farbrolle der Speicherwarnung. */
export const speicherwarnungFarbe = (rolle: SpeicherwarnungFarbrolle): string =>
  rubrikFarbe(speicherwarnungFarbrollen[rolle]);

/** Farbrollen des Reiters „Figuren & Orte“ mit Blättern und schlichter Kartenansicht (REQ-190 bis REQ-194, REQ-197). */
export type FigurenFarbrolle =
  | "plus"
  | "bildFlaeche"
  | "bildBuchstabe"
  | "name"
  | "neuFlaeche"
  | "neuRahmen"
  | "neuSchrift"
  | "herz"
  | "herzRand"
  | "text"
  | "nebentext"
  | "akzent"
  | "gewaehlt"
  | "trennlinie"
  | "flaeche"
  | "markeSchrift"
  | "fehler"
  | "kopfSymbol";

export const figurenFarbrollen: Record<FigurenFarbrolle, FarbrubrikId> = {
  plus: "primaer",
  bildFlaeche: "ghost",
  bildBuchstabe: "tertiaer",
  name: "dunkelbraun",
  neuFlaeche: "ghost",
  neuRahmen: "sekundaer",
  neuSchrift: "primaer",
  herz: "primaer",
  herzRand: "hintergrund",
  text: "dunkelbraun",
  nebentext: "tertiaer",
  // Aktueller Beziehungsstand, Buch und Seite einer Szene, Hinweise.
  akzent: "primaer",
  gewaehlt: "primaer",
  trennlinie: "ghostframe",
  flaeche: "kartenflaeche",
  markeSchrift: "hintergrund",
  fehler: "primaer",
  kopfSymbol: "tertiaer",
};

/** CSS-Ausdruck einer Farbrolle von „Figuren & Orte“. */
export const figurenFarbe = (rolle: FigurenFarbrolle): string =>
  rubrikFarbe(figurenFarbrollen[rolle]);

/** Großansicht der Bilder (REQ-192): in allen Farbdesigns dunkel. */
export const grossansichtFarben = {
  grund: "#16100E",
  schrift: "#FFFFFF",
  zaehler: "#D8CFC4",
} as const;

/**
 * Feste Farben der Kartenstile (REQ-195). Papier, Plakatgrund und Goldrahmen sehen in jedem Farbdesign gleich aus.
 * `akzent` gilt, wenn „Primär“ auf `vergleich` keinen Kontrast von 4,5 : 1 erreicht (src/figuren/stile/gemeinsam.tsx).
 */
export const kartenFarben = {
  reisetagebuch: {
    grund: "#F4EAD4",
    papier:
      "radial-gradient(circle at 20% 10%, #FFFAF0 0, transparent 50%), radial-gradient(circle at 90% 80%, #E9D9BA 0, transparent 45%)",
    /** Dunkelste Stelle des Papiers. */
    vergleich: "#E9D9BA",
    akzent: "#76312C",
    text: "#392F25",
    nebentext: "#6B5849",
    linie: "#B59F7D",
    bildFlaeche: "#E6D8BB",
    zettel: "#FFFDF8",
    bunteZettel: ["#FFFDF8", "#ECD3CC", "#D8E0CF", "#F3E3B8"],
    notiz: "#F9EECB",
    notizLinie: "#DCC994",
    klebebandRot: "#C98F86",
    klebebandGruen: "#8FA58A",
    schatten: "#392F25",
    siegelTief: "#00000045",
    siegelHoch: "#FFFFFF38",
    siegelSchrift: "#F3D9D2",
  },
  filmplakat: {
    grund: "#1F1216",
    vergleich: "#1F1216",
    akzent: "#F0CDB6",
    text: "#FFFFFF",
    nebentext: "#D3B7AC",
    linie: "#FFFFFF2E",
    bildFlaeche: "#3A2329",
    pilleRahmen: "#FFFFFF88",
    pilleFlaeche: "#00000033",
    /** Übergang vom Bild in den Grund. */
    verlauf: "linear-gradient(#1F121600 46%, #1F1216D9 82%, #1F1216 99%), linear-gradient(#1A121699, #1A121600 18%)",
    verlaufQuer: "linear-gradient(#1F121600 40%, #1F1216D9 82%, #1F1216 99%), linear-gradient(#1A121699, #1A121600 34%)",
    /** Kopf über gescrolltem Inhalt. */
    kopf: "linear-gradient(#1F1216 62%, #1F121600)",
    ohneBild: "radial-gradient(circle at 78% 0, #6A3A40 0, #1F121600 62%)",
    schriftSchatten: "0 1px 14px #1F1216B3",
  },
  sammelkarte: {
    grund: "#4C1F1D",
    wand: "radial-gradient(circle at 50% 38%, #8A4A42 0, #4C1F1D 62%, #351413 100%)",
    symbol: "#F3DFC8",
    goldlinie: "#C9A23F",
    abzeichenRand: "#E9CF87",
    abzeichenSchrift: "#FBEED2",
    herzRand: "#FFFFFF",
    seitenanzeige: "#FFFFFF",
    schatten: "0 18px 38px #00000099",
    glanz: "linear-gradient(118deg, #FFFFFF00 30%, #FFFFFF55 42%, #FFE9B833 48%, #FFE9B800 58%)",
  },
} as const;

/** Goldschimmer am Rand von Lieblingsfiguren (REQ-196), unabhängig vom Farbdesign. */
export const schimmerFarben = {
  rand: "linear-gradient(135deg, #E3C579, #B98F3A 32%, #ECD596 55%, #B48A36 78%, #DFC072)",
  glanz:
    "conic-gradient(#FFF8DC00 0 18%, #FFF3C9AA 30%, #FFFDF3 36%, #FFF3C9AA 42%, #FFF8DC00 54% 72%, #FFF3C955 82%, #FFF8DC00 92%)",
  schein: "0 0 16px 2px #DCB14ECC, 0 0 34px 5px #E6C46A66",
} as const;

/** Neutrale Zeichnung in den Vorschauen des Fensters „Charakterkarten“ (REQ-195). */
export const kartenVorschauFarben = {
  himmelOben: "#4B4560",
  himmelMitte: "#8A6A7C",
  himmelUnten: "#C99B86",
  mond: "#FBEED2",
  berge: "#2A3350",
  haar: "#3A2520",
  haut: "#DDB096",
  gewand: "#66303A",
  band: "#76312C",
  gold: "#C9A23F",
  karte: "#FAF6EB",
} as const;
