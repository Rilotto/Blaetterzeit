// Abläufe für Figuren, Orte und Beziehungen über die Repository-Schnittstellen (ADR-0002, REQ-190 bis REQ-197).
import {
  beziehungenAuffrischen,
  figurEntfernen,
  kartenBildIds,
  sagaAbgleichen,
  vorBuchLoeschen,
  type Karte,
  type SagaStand,
} from '@/domain/figuren';
import type { BookRepository, FigurenRepository, ListenRepository, ZitatRepository } from '@/storage';

// Alle Zugriffe je Speicher laufen nacheinander: Kein Abgleich überschreibt eine gleichzeitige Änderung, und das Aufräumen
// trifft nie ein gerade abgelegtes Bild, dessen Karte noch nicht gespeichert ist.
const ketten = new WeakMap<FigurenRepository, Promise<unknown>>();

/** Reiht einen Zugriff ein. Nicht verschachteln: Die Abläufe unten reihen sich selbst ein. */
export function figurenEinreihen<T>(figuren: FigurenRepository, arbeit: () => Promise<T>): Promise<T> {
  const ergebnis = (ketten.get(figuren) ?? Promise.resolve()).then(arbeit);
  ketten.set(figuren, ergebnis.catch(() => undefined));
  return ergebnis;
}

export interface FigurenUmgebung {
  figuren: FigurenRepository;
  listen: ListenRepository;
  buecher: BookRepository | (() => Promise<BookRepository>);
}

async function standLesen(u: FigurenUmgebung): Promise<SagaStand> {
  const buchspeicher = typeof u.buecher === 'function' ? await u.buecher() : u.buecher;
  const [listen, zugehoerigkeiten, buecher] = await Promise.all([u.listen.listen(), u.listen.zugehoerigkeiten(), buchspeicher.list()]);
  return { listen, zugehoerigkeiten, buecher };
}

async function speichernWennGeaendert(u: FigurenUmgebung, alt: readonly Karte[], neu: readonly Karte[], stand: SagaStand): Promise<void> {
  for (const [i, k] of neu.entries()) if (k !== alt[i]) await u.figuren.speichernKarte(k);
  const beziehungen = await u.figuren.alleBeziehungen();
  for (const [i, b] of beziehungenAuffrischen(beziehungen, stand.buecher).entries()) if (b !== beziehungen[i]) await u.figuren.speichernBeziehung(b);
}

/**
 * Gleicht die Karten mit den Sagas ab (REQ-190); nach jeder Änderung an Sagas oder ihren Büchern und beim Start. Lässt sich
 * etwas nicht lesen, ändert sich nichts. Scheitert nie; der nächste Abgleich holt Versäumtes nach.
 */
export function figurenAbgleichen(u: FigurenUmgebung): Promise<void> {
  return figurenEinreihen(u.figuren, async () => {
    const karten = await u.figuren.alleKarten();
    if (karten.length === 0) return;
    const stand = await standLesen(u);
    await speichernWennGeaendert(u, karten, sagaAbgleichen(karten, stand), stand);
  }).catch((f: unknown) => console.warn('Figuren und Orte konnten nicht abgeglichen werden:', f));
}

/** Löscht Bilder, auf die keine Karte verweist (Abbruch zwischen Bild und Karte); nur wenn alle Karten lesbar sind. */
export function figurenBilderAufraeumen(figuren: FigurenRepository): Promise<void> {
  return figurenEinreihen(figuren, async () => {
    const abgelegt = await figuren.bildListe();
    if (abgelegt.length === 0 || (await figuren.unlesbareKarten()).length > 0) return;
    const benutzt = new Set((await figuren.alleKarten()).flatMap(kartenBildIds));
    for (const id of abgelegt) if (!benutzt.has(id)) await figuren.bildLoeschen(id);
  }).catch((f: unknown) => console.warn('Bilder der Figuren und Orte konnten nicht aufgeräumt werden:', f));
}

/**
 * Speichert eine Karte samt neuen Bildern. `bauen` legt mit `ablegen` neue Bilder (Data-URL) ab und liefert die Karte mit
 * den Kennungen; scheitert etwas, werden diese Bilder wieder gelöscht. `gespeichert` ist die Karte im Speicher; ihre
 * Zugehörigkeit (`sagaId`, `buchId`) bleibt, die ändert nur der Abgleich. Liefert die gespeicherte Karte.
 */
export function karteSichern<K extends Karte>(
  figuren: FigurenRepository,
  id: string,
  bauen: (ablegen: (bild: string) => Promise<string>, gespeichert: K | undefined) => Promise<K>,
): Promise<K> {
  return figurenEinreihen(figuren, async () => {
    const neueBilder: string[] = [];
    try {
      const gespeichert = (await figuren.alleKarten()).find((k): k is K => k.id === id);
      const gebaut = await bauen(async (bild) => {
        const bildId = await figuren.bildSpeichern(bild);
        neueBilder.push(bildId);
        return bildId;
      }, gespeichert);
      const karte = gespeichert ? { ...gebaut, sagaId: gespeichert.sagaId, buchId: gespeichert.buchId } : gebaut;
      await figuren.speichernKarte(karte);
      return karte;
    } catch (f) {
      for (const bildId of neueBilder) await figuren.bildLoeschen(bildId).catch(() => undefined);
      throw f;
    }
  });
}

/**
 * Löscht eine Figur bzw. einen Ort samt Bildern. Bei Figuren auch ihre Beziehungen und ihre Erwähnung in Orten und Szenen;
 * Zitate behalten den Namen (REQ-191). Die Karte kommt zuletzt: Nach einem Fehler lässt sie sich erneut löschen.
 */
export function karteLoeschen(id: string, figuren: FigurenRepository, zitate: ZitatRepository): Promise<void> {
  return figurenEinreihen(figuren, async () => {
    const folgen = figurEntfernen(id, { karten: await figuren.alleKarten(), beziehungen: await figuren.alleBeziehungen(), zitate: await zitate.alle() });
    for (const z of folgen.zitate) await zitate.speichern(z);
    for (const o of folgen.orte) await figuren.speichernKarte(o);
    for (const b of folgen.beziehungIds) await figuren.loeschenBeziehung(b);
    await figuren.loeschenKarte(id);
  });
}

/**
 * Vor dem Löschen eines Buches (REQ-190), solange es und seine Zugehörigkeiten noch da sind: hält Band und Titel an den
 * Einträgen fest und sichert die Karten seiner Sagas. Liefert die Karten, die mit dem Buch zu löschen sind. Scheitert,
 * wenn sich etwas nicht lesen oder speichern lässt; das Buch darf dann nicht gelöscht werden.
 */
export function figurenVorBuchLoeschen(buchId: string, u: FigurenUmgebung): Promise<string[]> {
  return figurenEinreihen(u.figuren, async () => {
    const karten = await u.figuren.alleKarten();
    if (karten.length === 0) return [];
    const stand = await standLesen(u);
    const danach = vorBuchLoeschen(karten, buchId, stand);
    await speichernWennGeaendert(u, karten, danach.karten, stand);
    return danach.loeschen;
  });
}
