import { beziehungAusDaten, karteAusDaten, kartenBildIds, type Beziehung, type Karte } from '../domain/figuren';
import { unlesbarFehler, type FigurenRepository } from './FigurenRepository';
import { DB_NAME, STORE_FIGUREN_BEZIEHUNGEN, STORE_FIGUREN_BILDER, STORE_FIGUREN_KARTEN, abgeschlossen, anfrage, oeffnen } from './indexedDb';

/** Figuren und Orte dauerhaft im Browser (Web-Prototyp, REQ-190, Version 18). Karte und Bilder ändern sich in einer Transaktion. */
export class IndexedDbFigurenRepository implements FigurenRepository {
  private db: Promise<IDBDatabase>;

  constructor(fabrik: IDBFactory = indexedDB, name: string = DB_NAME) {
    this.db = oeffnen(fabrik, name);
  }

  bereit(): Promise<void> {
    return this.db.then(() => undefined);
  }

  private async lesen<T>(store: string, abfrage: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return anfrage(abfrage((await this.db).transaction(store, 'readonly').objectStore(store)));
  }

  /** Ersetzt bzw. löscht (`neu` fehlt) einen Satz, außer er ist unlesbar; `danach` läuft in derselben Transaktion. */
  private async ersetzen<T extends { id: string }>(
    store: string,
    id: string,
    neu: T | undefined,
    lesen: (daten: unknown) => T | undefined,
    danach?: (alt: T | undefined, tx: IDBTransaction) => void,
  ): Promise<void> {
    const tx = (await this.db).transaction([store, STORE_FIGUREN_BILDER], 'readwrite');
    const fertig = abgeschlossen(tx);
    const saetze = tx.objectStore(store);
    const req = saetze.get(id);
    let verbot: Error | undefined;
    req.onsuccess = () => {
      const alt = lesen(req.result);
      if (req.result !== undefined && !alt) {
        verbot = unlesbarFehler(id);
        return tx.abort();
      }
      if (neu) saetze.put(neu);
      else saetze.delete(id);
      danach?.(alt, tx);
    };
    await fertig.catch((fehler: unknown) => {
      throw verbot ?? fehler;
    });
  }

  private karteErsetzen(id: string, neu: Karte | undefined): Promise<void> {
    const bleiben = kartenBildIds(neu);
    return this.ersetzen(STORE_FIGUREN_KARTEN, id, neu, karteAusDaten, (alt, tx) => {
      for (const bild of kartenBildIds(alt)) if (!bleiben.includes(bild)) tx.objectStore(STORE_FIGUREN_BILDER).delete(bild);
    });
  }

  async alleKarten(): Promise<Karte[]> {
    return (await this.lesen<unknown[]>(STORE_FIGUREN_KARTEN, (s) => s.getAll())).flatMap((d) => karteAusDaten(d) ?? []);
  }

  async unlesbareKarten(): Promise<string[]> {
    const saetze = await this.lesen<unknown[]>(STORE_FIGUREN_KARTEN, (s) => s.getAll());
    return saetze.filter((d) => !karteAusDaten(d)).map((d) => String((d as { id: unknown }).id));
  }

  async speichernKarte(karte: Karte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Karte');
    await this.karteErsetzen(neu.id, neu);
  }

  loeschenKarte(id: string): Promise<void> {
    return this.karteErsetzen(id, undefined);
  }

  async alleBeziehungen(): Promise<Beziehung[]> {
    return (await this.lesen<unknown[]>(STORE_FIGUREN_BEZIEHUNGEN, (s) => s.getAll())).flatMap((d) => beziehungAusDaten(d) ?? []);
  }

  async speichernBeziehung(beziehung: Beziehung): Promise<void> {
    const neu = beziehungAusDaten(beziehung);
    if (!neu) throw new Error('Keine gültige Beziehung');
    await this.ersetzen(STORE_FIGUREN_BEZIEHUNGEN, neu.id, neu, beziehungAusDaten);
  }

  loeschenBeziehung(id: string): Promise<void> {
    return this.ersetzen(STORE_FIGUREN_BEZIEHUNGEN, id, undefined, beziehungAusDaten);
  }

  private async bilderAendern(aendern: (s: IDBObjectStore) => void): Promise<void> {
    const tx = (await this.db).transaction(STORE_FIGUREN_BILDER, 'readwrite');
    const fertig = abgeschlossen(tx);
    aendern(tx.objectStore(STORE_FIGUREN_BILDER));
    await fertig;
  }

  async bildSpeichern(bild: string): Promise<string> {
    const id = crypto.randomUUID();
    await this.bilderAendern((s) => s.put(bild, id));
    return id;
  }

  async bildLaden(id: string): Promise<string | undefined> {
    return (await this.lesen<unknown>(STORE_FIGUREN_BILDER, (s) => s.get(id))) as string | undefined;
  }

  bildLoeschen(id: string): Promise<void> {
    return this.bilderAendern((s) => s.delete(id));
  }

  async bildListe(): Promise<string[]> {
    return (await this.lesen(STORE_FIGUREN_BILDER, (s) => s.getAllKeys())).map(String);
  }
}
