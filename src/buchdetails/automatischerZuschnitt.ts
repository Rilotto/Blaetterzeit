// Automatischer Zuschnitt auf das Seitenverhältnis des Buches (REQ-115, REQ-169).
import { mittigZuschneiden, zuschneiden } from '@/bild/bildverarbeitung';
import { verhaeltnisGleich } from '@/bild/mittigerAusschnitt';
import { BILDBEREICHE, type Bildbereich, type Bildvorlage, type ImageStore } from '@/storage/ImageStore';
import { bildAenderungEinreihen } from './bildWarteschlange';
import { seitenverhaeltnis, type MassQuelle } from './masse';

/**
 * Online-Cover übernehmen (REQ-115, AK-1/AK-2): schneidet ein Coverfoto aus einer Online-Quelle
 * (Barcode-Scan REQ-062, „Online suchen“ REQ-117) einmal mittig auf das Cover-Seitenverhältnis zu, das
 * sich aus den Angaben des Treffers ergibt (Maße, sonst Format und Standardmaße nach REQ-077).
 * Bei einem Fehler bleibt das Bild unverändert.
 */
export async function onlineCoverZuschneiden(cover: string, angaben: MassQuelle = {}): Promise<string> {
  return mittigZuschneiden(cover, seitenverhaeltnis('cover', angaben)).catch((fehler: unknown) => {
    console.warn('Cover konnte nicht zugeschnitten werden:', fehler);
    return cover;
  });
}

/** Bild aus seinem Ausgangsbild (REQ-169): mit Eckpunkten geradegezogen, sonst mittig zugeschnitten. */
export const ausVorlage = (vorlage: Bildvorlage, verhaeltnis: number): Promise<string> =>
  vorlage.ecken ? zuschneiden(vorlage.bild, vorlage.ecken, verhaeltnis) : mittigZuschneiden(vorlage.bild, verhaeltnis);

/** Bereiche, deren maßgebliches Seitenverhältnis sich von `alt` zu `neu` ändert (REQ-115, AK-4/AK-5). */
export function geaenderteBereiche(alt: MassQuelle, neu: MassQuelle): Bildbereich[] {
  return BILDBEREICHE.filter((b) => !verhaeltnisGleich(seitenverhaeltnis(b, alt), seitenverhaeltnis(b, neu)));
}

/**
 * Nach einer gesicherten Änderung von Format, Maßen oder Seitenzahl (REQ-115, AK-4 bis AK-6): erzeugt die Bilder der
 * betroffenen Bereiche im neuen Seitenverhältnis neu aus dem Ausgangsbild (REQ-169); ohne Ausgangsbild (vor 0.18.2
 * gespeichert) wird das vorhandene Bild mittig zugeschnitten. Bei einem Fehler bleibt das bisherige Bild. Speichert nur
 * über die ImageStore-Schnittstelle (ADR-0002), das Ausgangsbild bleibt stehen. Läuft in der Warteschlange des
 * Buches: Bild und Ausgangsbild werden erst gelesen, wenn frühere Bildänderungen fertig sind. Liefert die neu
 * gespeicherten Bilder.
 */
export function bilderNeuZuschneiden(
  speicher: ImageStore,
  buchId: string,
  alt: MassQuelle,
  neu: MassQuelle,
): Promise<Partial<Record<Bildbereich, string>>> {
  return bildAenderungEinreihen(speicher, buchId, () => neuZuschneiden(speicher, buchId, alt, neu));
}

async function neuZuschneiden(speicher: ImageStore, buchId: string, alt: MassQuelle, neu: MassQuelle) {
  const ergebnis: Partial<Record<Bildbereich, string>> = {};
  for (const bereich of geaenderteBereiche(alt, neu)) {
    const bild = await speicher.get(buchId, bereich);
    if (!bild) continue;
    const zugeschnitten = await speicher
      .getVorlage(buchId, bereich)
      .then((vorlage) => ausVorlage(vorlage ?? { bild }, seitenverhaeltnis(bereich, neu)))
      .catch((fehler: unknown) => {
        console.warn('Bild konnte nicht neu zugeschnitten werden:', fehler);
        return bild;
      });
    if (zugeschnitten === bild) continue;
    await speicher.put(buchId, bereich, zugeschnitten, 'behalten');
    ergebnis[bereich] = zugeschnitten;
  }
  return ergebnis;
}
