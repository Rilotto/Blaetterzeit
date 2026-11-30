// Hintergrundbild (REQ-128): Ablage, Wahl, Abdeckung und Zuschnitt-Rechnung. Reine Logik ohne Darstellung.
import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { Ecken } from '@/bild/entzerren';
import type { Bildbereich, EinstellungRepository, ImageStore } from '@/storage';

/**
 * Ablage: jedes Bild über die Bildablage (ImageStore, ADR-0002) unter seiner eigenen UUID im Bereich „cover“
 * (wie das Listenbild, REQ-100). Bild-, Listen- und Buch-IDs sind UUIDs und kollidieren nicht; damit gilt dieselbe
 * dauerhafte Ablage wie für Buchcover ohne Schemaänderung. Reihenfolge, aktive Wahl und Abdeckung stehen in den
 * Einstellungen (EinstellungRepository).
 */
export const HINTERGRUND_BEREICH: Bildbereich = 'cover';

/** Voreinstellung des Reglers „Abdeckung“ in Prozent (REQ-128, AK-5). */
export const STANDARD_ABDECKUNG = 60;

/** Werte der Zeile „Hintergrundbild“ im Profil (REQ-128, AK-1). */
export const WERT_KEIN_BILD = 'Kein Bild';
export const WERT_EIGENES_BILD = 'Eigenes Bild';

/** Rückfrage beim Löschen einer Miniatur (REQ-128). */
export const LOESCHEN_RUECKFRAGE = 'Bild löschen?';

export interface HintergrundBild {
  id: string;
  /** Bild als Data-URL. */
  url: string;
}

export interface HintergrundZustand {
  /** Hochgeladene Bilder, zuletzt hochgeladenes zuerst. */
  bilder: readonly HintergrundBild[];
  /** UUID des aktiven Bildes; `undefined` = „Kein Bild“. */
  aktiv: string | undefined;
  /** Deckkraft der Schicht in der Hintergrundfarbe der Palette, 0–100. */
  abdeckung: number;
  /** Gespeicherte Werte gelesen? */
  geladen: boolean;
}

/** Gespeicherte Abdeckung lesen: ganze Zahl 0–100, sonst die Voreinstellung. */
export function abdeckungAusText(text: string | undefined): number {
  if (text === undefined || text.trim() === '') return STANDARD_ABDECKUNG;
  const n = Number(text);
  return Number.isFinite(n) ? abdeckungBegrenzen(n) : STANDARD_ABDECKUNG;
}

export const abdeckungBegrenzen = (n: number): number => Math.min(100, Math.max(0, Math.round(n)));

/** Gespeicherte Liste der Bild-UUIDs lesen; Unlesbares ergibt eine leere Liste. */
export function idsAusText(text: string | undefined): string[] {
  if (!text) return [];
  try {
    const wert: unknown = JSON.parse(text);
    if (!Array.isArray(wert)) return [];
    return [...new Set(wert.filter((x): x is string => typeof x === 'string' && x !== ''))];
  } catch {
    return [];
  }
}

/** Data-URL des aktiven Bildes; `undefined` ohne aktives Bild. */
export const aktivesBild = (z: HintergrundZustand): string | undefined => z.bilder.find((b) => b.id === z.aktiv)?.url;

/** Wert der Zeile „Hintergrundbild“ (REQ-128, AK-1). */
export const hintergrundWert = (z: HintergrundZustand): string => (aktivesBild(z) ? WERT_EIGENES_BILD : WERT_KEIN_BILD);

const LEER: HintergrundZustand = { bilder: [], aktiv: undefined, abdeckung: STANDARD_ABDECKUNG, geladen: false };

/**
 * Zustand und Aktionen des Hintergrundbilds. Eine Instanz je App (HintergrundAnbieter), damit die Wahl im Fenster
 * „Hintergrundbild“ sofort app-weit sichtbar ist. Jede Aktion speichert sofort dauerhaft (kein „Sichern“).
 */
export class HintergrundSteuerung {
  private zustand: HintergrundZustand = LEER;
  private readonly hoerer = new Set<() => void>();
  private readonly einstellungen: EinstellungRepository;
  private readonly bildspeicher: ImageStore;
  private abdeckungGesetzt = false;
  /** Erfüllt sich, sobald die gespeicherten Werte gelesen sind. */
  readonly bereit: Promise<void>;

  constructor(einstellungen: EinstellungRepository, bildspeicher: ImageStore) {
    this.einstellungen = einstellungen;
    this.bildspeicher = bildspeicher;
    this.bereit = this.laden().catch((f: unknown) => {
      console.warn('Hintergrundbild nicht lesbar:', f);
      this.setzen({ geladen: true });
    });
  }

  lesen = (): HintergrundZustand => this.zustand;

  abonnieren = (hoerer: () => void): (() => void) => {
    this.hoerer.add(hoerer);
    return () => this.hoerer.delete(hoerer);
  };

  private setzen(teil: Partial<HintergrundZustand>) {
    this.zustand = { ...this.zustand, ...teil };
    for (const h of this.hoerer) h();
  }

  private async laden(): Promise<void> {
    const [idsText, aktivText, abdeckungText] = await Promise.all([
      this.einstellungen.lesen('hintergrundBilder'),
      this.einstellungen.lesen('hintergrundBild'),
      this.einstellungen.lesen('hintergrundAbdeckung'),
    ]);
    const ids = idsAusText(idsText);
    const urls = await Promise.all(ids.map((id) => this.bildspeicher.get(id, HINTERGRUND_BEREICH).catch(() => undefined)));
    // Fehlende Dateien (z. B. extern gelöscht) erscheinen nicht im Raster.
    const bilder = ids.flatMap((id, i) => (urls[i] ? [{ id, url: urls[i] }] : []));
    const aktiv = bilder.some((b) => b.id === aktivText) ? aktivText : undefined;
    this.setzen({
      bilder,
      aktiv,
      abdeckung: this.abdeckungGesetzt ? this.zustand.abdeckung : abdeckungAusText(abdeckungText),
      geladen: true,
    });
  }

  private async listeSpeichern(): Promise<void> {
    await this.einstellungen.speichern('hintergrundBilder', JSON.stringify(this.zustand.bilder.map((b) => b.id)));
  }

  private async aktivSpeichern(): Promise<void> {
    await this.einstellungen.speichern('hintergrundBild', this.zustand.aktiv ?? '');
  }

  /** „Kein Bild“ (`undefined`) oder eine Miniatur wählen: sofort übernehmen und speichern. */
  async waehlen(id: string | undefined): Promise<void> {
    await this.bereit;
    if (id !== undefined && !this.zustand.bilder.some((b) => b.id === id)) return;
    if (id === this.zustand.aktiv) return;
    this.setzen({ aktiv: id });
    await this.aktivSpeichern();
  }

  /** Zugeschnittenes Bild dauerhaft speichern, vorn ins Raster setzen und aktiv machen (REQ-128, AK-2). */
  async hinzufuegen(dataUrl: string, id: string = crypto.randomUUID()): Promise<string> {
    await this.bereit;
    await this.bildspeicher.put(id, HINTERGRUND_BEREICH, dataUrl);
    this.setzen({ bilder: [{ id, url: dataUrl }, ...this.zustand.bilder.filter((b) => b.id !== id)], aktiv: id });
    await this.listeSpeichern();
    await this.aktivSpeichern();
    return id;
  }

  /** Bild dauerhaft entfernen; war es aktiv, gilt danach „Kein Bild“ (REQ-128, AK-3). */
  async loeschen(id: string): Promise<void> {
    await this.bereit;
    const warAktiv = this.zustand.aktiv === id;
    this.setzen({ bilder: this.zustand.bilder.filter((b) => b.id !== id), ...(warAktiv ? { aktiv: undefined } : {}) });
    await this.listeSpeichern();
    if (warAktiv) await this.aktivSpeichern();
    await this.bildspeicher.remove(id, HINTERGRUND_BEREICH);
  }

  /** Regler „Abdeckung“: sofort sichtbar und dauerhaft gespeichert (REQ-128, AK-5). */
  async abdeckungSetzen(prozent: number): Promise<void> {
    const wert = abdeckungBegrenzen(prozent);
    this.abdeckungGesetzt = true;
    if (wert !== this.zustand.abdeckung) this.setzen({ abdeckung: wert });
    await this.einstellungen.speichern('hintergrundAbdeckung', String(wert));
  }
}

/** Steuerung der App (App.tsx); ohne Anbieter (Tests einzelner Seiten) `null`. */
export const HintergrundKontext = createContext<HintergrundSteuerung | null>(null);

/**
 * Steuerung aus dem Anbieter; ohne Anbieter eine eigene für die übergebenen Speicher (z. B. ProfilAnsicht im Test).
 */
export function useHintergrundSteuerung(einstellungen: EinstellungRepository, bildspeicher: () => ImageStore): HintergrundSteuerung {
  const kontext = useContext(HintergrundKontext);
  const eigene = useMemo(
    () => (kontext ? null : new HintergrundSteuerung(einstellungen, bildspeicher())),
    // bildspeicher ist eine Fabrik; neu erzeugt wird nur bei anderem Einstellungsspeicher.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kontext, einstellungen],
  );
  return kontext ?? eigene!;
}

/** Aktueller Zustand einer Steuerung (rendert bei jeder Änderung neu). */
export const useHintergrundZustand = (s: HintergrundSteuerung | null): HintergrundZustand =>
  useSyncExternalStore(s ? s.abonnieren : leerAbonnieren, s ? s.lesen : leerLesen);

const leerAbonnieren = () => () => undefined;
const leerLesen = () => LEER;

// ---------------------------------------------------------------------------------------------------------------
// Zuschnitt (REQ-128, AK-2): fester Rahmen im Seitenverhältnis des Bildschirms (Hochformat), Bild verschieb- und
// zoombar. Der Rahmen ist immer ganz mit Bild gefüllt (wie „cover“); Zoom 1 = größtmöglicher Ausschnitt.
// ---------------------------------------------------------------------------------------------------------------

/** Größter Zoomfaktor des Zuschnitts. */
export const MAX_ZOOM = 5;

/** Seitenverhältnis (Breite/Höhe) des Bildschirms im Hochformat; ohne Maße 9:19.5. */
export function bildschirmVerhaeltnis(breite: number, hoehe: number): number {
  if (!(breite > 0) || !(hoehe > 0)) return 9 / 19.5;
  return Math.min(breite, hoehe) / Math.max(breite, hoehe);
}

/** Stellung im Zuschnitt: Zoom ≥ 1 und Mittelpunkt des Ausschnitts in normierten Bildkoordinaten (0…1). */
export interface Stellung {
  zoom: number;
  mitteX: number;
  mitteY: number;
}

/** Ausschnitt in normierten Bildkoordinaten (0…1). */
export interface NormAusschnitt {
  x: number;
  y: number;
  b: number;
  h: number;
}

export const START_STELLUNG: Stellung = { zoom: 1, mitteX: 0.5, mitteY: 0.5 };

const begrenzt = (w: number, min: number, max: number) => Math.min(max, Math.max(min, w));

/** Breite und Höhe des sichtbaren Ausschnitts (normiert) bei Bildverhältnis `bild`, Rahmenverhältnis `rahmen`. */
export function ausschnittGroesse(bild: number, rahmen: number, zoom: number): { b: number; h: number } {
  const z = begrenzt(Number.isFinite(zoom) ? zoom : 1, 1, MAX_ZOOM);
  if (!(bild > 0) || !(rahmen > 0)) return { b: 1 / z, h: 1 / z };
  // Bild breiter als Rahmen: volle Höhe, Breite anteilig; sonst volle Breite, Höhe anteilig.
  return bild > rahmen ? { b: rahmen / bild / z, h: 1 / z } : { b: 1 / z, h: bild / rahmen / z };
}

/** Stellung so begrenzen, dass der Ausschnitt ganz im Bild liegt. */
export function stellungBegrenzen(s: Stellung, bild: number, rahmen: number): Stellung {
  const zoom = begrenzt(Number.isFinite(s.zoom) ? s.zoom : 1, 1, MAX_ZOOM);
  const g = ausschnittGroesse(bild, rahmen, zoom);
  return { zoom, mitteX: begrenzt(s.mitteX, g.b / 2, 1 - g.b / 2), mitteY: begrenzt(s.mitteY, g.h / 2, 1 - g.h / 2) };
}

/** Sichtbarer Ausschnitt einer (begrenzten) Stellung. */
export function ausschnitt(s: Stellung, bild: number, rahmen: number): NormAusschnitt {
  const t = stellungBegrenzen(s, bild, rahmen);
  const g = ausschnittGroesse(bild, rahmen, t.zoom);
  return { x: t.mitteX - g.b / 2, y: t.mitteY - g.h / 2, b: g.b, h: g.h };
}

/** Verschieben um `dx`/`dy` Pixel bei einem Rahmen von `rahmenBreite`×`rahmenHoehe` Pixeln (Bild folgt dem Finger). */
export function verschieben(s: Stellung, dx: number, dy: number, rahmenBreite: number, rahmenHoehe: number, bild: number, rahmen: number): Stellung {
  if (!(rahmenBreite > 0) || !(rahmenHoehe > 0)) return s;
  const g = ausschnittGroesse(bild, rahmen, s.zoom);
  return stellungBegrenzen({ ...s, mitteX: s.mitteX - (dx / rahmenBreite) * g.b, mitteY: s.mitteY - (dy / rahmenHoehe) * g.h }, bild, rahmen);
}

/** Zoomen um den Faktor `faktor` (Mittelpunkt bleibt, soweit möglich). */
export const zoomen = (s: Stellung, faktor: number, bild: number, rahmen: number): Stellung =>
  stellungBegrenzen({ ...s, zoom: s.zoom * (Number.isFinite(faktor) && faktor > 0 ? faktor : 1) }, bild, rahmen);

/** Ausschnitt als Ecken für den Zuschnitt aus Sprint 03 (`zuschneiden`, REQ-017): achsenparalleles Rechteck. */
export const ausschnittEcken = (a: NormAusschnitt): Ecken => [
  { x: a.x, y: a.y },
  { x: a.x + a.b, y: a.y },
  { x: a.x + a.b, y: a.y + a.h },
  { x: a.x, y: a.y + a.h },
];
