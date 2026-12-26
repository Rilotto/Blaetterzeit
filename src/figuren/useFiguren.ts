import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  figurenSortieren,
  giltIn,
  kartenstilAus,
  orteSortieren,
  sichtbareKarten,
  zitateVerknuepfen,
  type Beziehung,
  type BuchAngabe,
  type Figur,
  type Karte,
  type Kartenstil,
  type Ort,
  type SagaStand,
  type Szene,
} from '@/domain/figuren';
import type { Zitat } from '@/domain/zitat';
import type { BookRepository, EinstellungRepository, FigurenRepository, ListenRepository, ZitatRepository } from '@/storage';
import { figurenEinreihen, karteLoeschen, karteSichern } from './figurenSpeicher';

/** Geöffnete Karte; Szenen gehören zu ihrem Ort. */
export type KartenZiel = { art: 'figur' | 'ort'; id: string } | { art: 'szene'; ortId: string; id: string };
/** Geöffnetes Blatt zum Anlegen (ohne `id`) bzw. Ändern. */
export type FigurenBlatt = { art: 'figur' | 'ort'; id?: string } | { art: 'szene'; ortId: string; id?: string };

export interface FigurenStand extends SagaStand {
  karten: Karte[];
  beziehungen: Beziehung[];
  zitate: Zitat[];
  stil: Kartenstil;
  /** Anzahl der Karten, die sich nicht lesen lassen. */
  unlesbar: number;
}

interface Quellen {
  buch: BuchAngabe | undefined;
  figuren: FigurenRepository;
  listen: ListenRepository;
  buecher: () => Promise<BookRepository>;
  zitate: ZitatRepository;
  einstellungen: EinstellungRepository;
  /** Erst laden, wenn „Figuren & Orte“ oder das Notizbuch offen ist. */
  aktiv: boolean;
  /** Ändert er sich (Reiter, Sagas), wird neu geladen. */
  schluessel: unknown;
}

type Bauen<K extends Karte> = Parameters<typeof karteSichern<K>>[2];

const istFigur = (k: Karte): k is Figur => k.art === 'figur';
const istOrt = (k: Karte): k is Ort => k.art === 'ort';

/** Daten, Abläufe und geöffnete Fenster von „Figuren & Orte“ (REQ-190 bis REQ-197) für ein Buch. */
export function useFiguren({ buch, figuren, listen, buecher, zitate, einstellungen, schluessel, aktiv }: Quellen) {
  const [geladen, setGeladen] = useState<FigurenStand | undefined>(undefined);
  const [ladefehler, setLadefehler] = useState(false);
  const [version, setVersion] = useState(0);
  const [stapel, setStapel] = useState<KartenZiel[]>([]);
  const [blatt, setBlatt] = useState<FigurenBlatt | null>(null);
  const lauf = useRef(0);
  const buecherRef = useRef(buecher);
  useEffect(() => {
    buecherRef.current = buecher;
  });

  const neuLaden = useCallback(async () => {
    const nr = ++lauf.current;
    try {
      const stand = await figurenEinreihen(figuren, async (): Promise<FigurenStand> => {
        const [karten, unlesbar, beziehungen, l, zugehoerigkeiten, b, z, stil] = await Promise.all([
          figuren.alleKarten(),
          figuren.unlesbareKarten(),
          figuren.alleBeziehungen(),
          listen.listen(),
          listen.zugehoerigkeiten(),
          buecherRef.current().then((r) => r.list()),
          zitate.alle(),
          einstellungen.lesen('kartenstil').catch(() => undefined),
        ]);
        return { karten, unlesbar: unlesbar.length, beziehungen, listen: l, zugehoerigkeiten, buecher: b, zitate: z, stil: kartenstilAus(stil) };
      });
      if (nr !== lauf.current) return;
      setGeladen(stand);
      setLadefehler(false);
    } catch (fehler) {
      console.warn('Figuren und Orte konnten nicht geladen werden:', fehler);
      if (nr === lauf.current) setLadefehler(true);
    }
  }, [figuren, listen, zitate, einstellungen]);

  useEffect(() => {
    if (aktiv) void neuLaden();
  }, [aktiv, neuLaden, schluessel]);

  // Ausschnitte bleiben, solange die Buchdetails offen sind; ganze Bilder werden nur in der Großansicht geladen.
  const ausschnitte = useRef(new Map<string, Promise<string | undefined>>());
  const ausschnitt = useCallback(
    (id: string) => {
      let p = ausschnitte.current.get(id);
      if (!p) {
        p = figuren.bildLaden(id).catch(() => {
          // Nicht merken: Das nächste Anzeigen versucht es erneut.
          ausschnitte.current.delete(id);
          return undefined;
        });
        ausschnitte.current.set(id, p);
      }
      return p;
    },
    [figuren],
  );
  const ganzesBild = useCallback((id: string) => figuren.bildLaden(id), [figuren]);

  // Das geöffnete Buch kann hier schon neuer sein als im Speicher (Titel, Band).
  const stand = useMemo(
    () => geladen && { ...geladen, buecher: geladen.buecher.map((b) => (buch && b.id === buch.id ? buch : b)) },
    [geladen, buch],
  );
  const sichtbar = useMemo(() => {
    const karten = stand && buch ? sichtbareKarten(stand.karten, buch, stand.zugehoerigkeiten, stand.buecher) : [];
    return { figuren: figurenSortieren(karten.filter(istFigur)), orte: orteSortieren(karten.filter(istOrt)) };
  }, [stand, buch]);

  const nachAenderung = async () => {
    await neuLaden();
    setVersion((v) => v + 1);
  };

  const ortVon = (id: string): Ort | undefined => sichtbar.orte.find((o) => o.id === id);
  const szeneVon = (ortId: string, id: string): Szene | undefined =>
    ortVon(ortId)?.szenen.find((s) => s.id === id && buch !== undefined && stand !== undefined && giltIn(s.buch, buch, stand.buecher));
  const gibtEs = (z: KartenZiel): boolean =>
    z.art === 'szene' ? szeneVon(z.ortId, z.id) !== undefined : (z.art === 'ort' ? sichtbar.orte : sichtbar.figuren).some((k: Karte) => k.id === z.id);
  // Gelöschte und in diesem Band nicht mehr sichtbare Karten fallen weg.
  const offen = stapel.filter(gibtEs);

  return {
    buch,
    stand,
    ladefehler,
    /** Steigt nach jeder Änderung, die Zitate betreffen kann. */
    version,
    figuren: sichtbar.figuren,
    orte: sichtbar.orte,
    ortVon,
    szeneVon,
    ausschnitt,
    ganzesBild,
    neuLaden,

    stapel: offen,
    oeffnen: (ziel: KartenZiel) => setStapel([...offen, ziel]),
    zurueck: () => setStapel(offen.slice(0, -1)),
    schliessen: () => setStapel([]),
    blatt,
    setBlatt,

    /** Sichert eine Figur und verknüpft Zitate mit ihrem Namen (REQ-197). */
    async figurSichern(id: string, bauen: Bauen<Figur>): Promise<Figur> {
      const figur = await karteSichern(figuren, id, bauen);
      // Die Figur ist gespeichert. Misslingt das Verknüpfen, holt es das nächste Sichern nach.
      await figurenEinreihen(figuren, async () => {
        const [karten, alle, zug] = await Promise.all([figuren.alleKarten(), zitate.alle(), listen.zugehoerigkeiten()]);
        for (const z of zitateVerknuepfen(figur, alle, karten.filter(istFigur), zug)) await zitate.speichern(z);
      }).catch((fehler: unknown) => console.warn('Zitate konnten nicht verknüpft werden:', fehler));
      await nachAenderung();
      return figur;
    },
    async ortSichern(id: string, bauen: Bauen<Ort>): Promise<void> {
      await karteSichern(figuren, id, bauen);
      await nachAenderung();
    },
    async karteLoeschen(id: string): Promise<void> {
      await karteLoeschen(id, figuren, zitate);
      await nachAenderung();
    },
    async lieblingUmschalten(id: string): Promise<void> {
      await karteSichern<Figur>(figuren, id, async (_ablegen, f) => {
        if (!f) throw new Error('Figur nicht mehr vorhanden');
        const { liebling, ...rest } = f;
        return liebling ? rest : { ...rest, liebling: true };
      });
      await neuLaden();
    },
    /** `bauen` bekommt die gespeicherte Beziehung, damit keine Änderung verloren geht. */
    async beziehungSichern(id: string, bauen: (gespeichert: Beziehung | undefined) => Beziehung): Promise<void> {
      await figurenEinreihen(figuren, async () => figuren.speichernBeziehung(bauen((await figuren.alleBeziehungen()).find((b) => b.id === id))));
      await neuLaden();
    },
    async beziehungLoeschen(id: string): Promise<void> {
      await figurenEinreihen(figuren, () => figuren.loeschenBeziehung(id));
      await neuLaden();
    },
  };
}

export type Figurensteuerung = ReturnType<typeof useFiguren>;
/** Steuerung mit geladenem Stand, wie sie Karten und Blätter brauchen. */
export type FigurenBereit = Figurensteuerung & { buch: BuchAngabe; stand: FigurenStand };
export const istBereit = (f: Figurensteuerung): f is FigurenBereit => f.buch !== undefined && f.stand !== undefined;
