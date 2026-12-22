import type { Bildbereich, Bildvorlage, ImageStore } from './ImageStore';
import { DB_NAME, STORE_BILDER, abgeschlossen, anfrage, oeffnen } from './indexedDb';

const STORE = STORE_BILDER;

const schluessel = (buchId: string, bereich: Bildbereich) => `${buchId}|${bereich}`;
/** Vorlagen (REQ-169) liegen im selben Store unter eigenem Schlüssel; der Store wird nur über Schlüssel gelesen. */
const vorlagenSchluessel = (buchId: string, bereich: Bildbereich) => `${schluessel(buchId, bereich)}|vorlage`;

/** Bilder dauerhaft im Browser (Web-Prototyp). */
export class IndexedDbImageStore implements ImageStore {
  private db: Promise<IDBDatabase>;

  constructor(fabrik: IDBFactory = indexedDB, name: string = DB_NAME) {
    this.db = oeffnen(fabrik, name);
  }

  /** Erfüllt sich, sobald die Datenbank geöffnet ist; schlägt fehl, wenn IndexedDB nicht nutzbar ist. */
  bereit(): Promise<void> {
    return this.db.then(() => undefined);
  }

  private async speicher(modus: IDBTransactionMode): Promise<IDBObjectStore> {
    return (await this.db).transaction(STORE, modus).objectStore(STORE);
  }

  async get(buchId: string, bereich: Bildbereich): Promise<string | undefined> {
    const wert = await anfrage((await this.speicher('readonly')).get(schluessel(buchId, bereich)));
    return typeof wert === 'string' ? wert : undefined;
  }

  async put(buchId: string, bereich: Bildbereich, dataUrl: string, vorlage?: Bildvorlage | 'behalten'): Promise<void> {
    // Bild und Vorlage in einer Transaktion: Sie passen immer zusammen.
    const s = await this.speicher('readwrite');
    s.put(dataUrl, schluessel(buchId, bereich));
    if (vorlage === undefined) s.delete(vorlagenSchluessel(buchId, bereich));
    else if (vorlage !== 'behalten') s.put(vorlage, vorlagenSchluessel(buchId, bereich));
    await abgeschlossen(s.transaction);
  }

  async getVorlage(buchId: string, bereich: Bildbereich): Promise<Bildvorlage | undefined> {
    const wert: unknown = await anfrage((await this.speicher('readonly')).get(vorlagenSchluessel(buchId, bereich)));
    return (wert as Bildvorlage | undefined) ?? undefined;
  }

  async remove(buchId: string, bereich: Bildbereich): Promise<void> {
    const s = await this.speicher('readwrite');
    s.delete(schluessel(buchId, bereich));
    s.delete(vorlagenSchluessel(buchId, bereich));
    await abgeschlossen(s.transaction);
  }
}
