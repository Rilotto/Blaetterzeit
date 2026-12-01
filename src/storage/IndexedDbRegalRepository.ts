import { ohneBuch, regalAusDaten, type Regal } from '../domain/regal';
import type { RegalRepository } from './RegalRepository';
import { DB_NAME, STORE_REGALE, abgeschlossen, anfrage, oeffnen } from './indexedDb';

/** Regale dauerhaft im Browser (Web-Prototyp, REQ-132, Migration 12): ein Datensatz je Bibliothek. */
export class IndexedDbRegalRepository implements RegalRepository {
  private db: Promise<IDBDatabase>;

  constructor(fabrik: IDBFactory = indexedDB, name: string = DB_NAME) {
    this.db = oeffnen(fabrik, name);
  }

  bereit(): Promise<void> {
    return this.db.then(() => undefined);
  }

  async regal(listeId: string): Promise<Regal | undefined> {
    const store = (await this.db).transaction(STORE_REGALE, 'readonly').objectStore(STORE_REGALE);
    return regalAusDaten(await anfrage(store.get(listeId)));
  }

  async regale(): Promise<Regal[]> {
    const store = (await this.db).transaction(STORE_REGALE, 'readonly').objectStore(STORE_REGALE);
    const saetze = (await anfrage(store.getAll())) as unknown[];
    return saetze.map(regalAusDaten).filter((r): r is Regal => r !== undefined);
  }

  async regalSpeichern(regal: Regal): Promise<void> {
    const sauber = regalAusDaten(regal);
    if (!sauber) throw new Error('Kein gültiges Regal');
    const tx = (await this.db).transaction(STORE_REGALE, 'readwrite');
    const fertig = abgeschlossen(tx);
    tx.objectStore(STORE_REGALE).put(sauber);
    await fertig;
  }

  async regalEntfernen(listeId: string): Promise<void> {
    const tx = (await this.db).transaction(STORE_REGALE, 'readwrite');
    const fertig = abgeschlossen(tx);
    tx.objectStore(STORE_REGALE).delete(listeId);
    await fertig;
  }

  async buchEntfernen(listeId: string, buchId: string): Promise<void> {
    const r = await this.regal(listeId);
    if (r && r.objekte.some((o) => o.buchId === buchId)) await this.regalSpeichern(ohneBuch(r, buchId));
  }

  async buchUeberallEntfernen(buchId: string): Promise<void> {
    for (const r of await this.regale()) if (r.objekte.some((o) => o.buchId === buchId)) await this.regalSpeichern(ohneBuch(r, buchId));
  }
}
