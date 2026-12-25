import { bildIds, karteAusDaten, type BingoKarte } from '../domain/bingo';
import { ersetzenVerboten, type BingoRepository } from './BingoRepository';
import { DB_NAME, STORE_BINGO_BILDER, STORE_BINGO_KARTEN, abgeschlossen, anfrage, oeffnen } from './indexedDb';

/** Bingokarten dauerhaft im Browser (Web-Prototyp, REQ-181, Version 17). Karte und Bilder ändern sich in einer Transaktion. */
export class IndexedDbBingoRepository implements BingoRepository {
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

  async alle(): Promise<BingoKarte[]> {
    // Schlüssel ist das Jahr: getAll liefert aufsteigend.
    const saetze = await this.lesen<unknown[]>(STORE_BINGO_KARTEN, (s) => s.getAll());
    return saetze.map(karteAusDaten).filter((k): k is BingoKarte => k !== undefined);
  }

  async unlesbareJahre(): Promise<number[]> {
    const saetze = await this.lesen<unknown[]>(STORE_BINGO_KARTEN, (s) => s.getAll());
    return saetze.filter((s) => !karteAusDaten(s)).map((s) => Number((s as { jahr: unknown }).jahr));
  }

  async laden(jahr: number): Promise<BingoKarte | undefined> {
    return karteAusDaten(await this.lesen<unknown>(STORE_BINGO_KARTEN, (s) => s.get(jahr)));
  }

  private async ersetzen(jahr: number, neu: BingoKarte | undefined): Promise<void> {
    const tx = (await this.db).transaction([STORE_BINGO_KARTEN, STORE_BINGO_BILDER], 'readwrite');
    const fertig = abgeschlossen(tx);
    const karten = tx.objectStore(STORE_BINGO_KARTEN);
    const alt = karten.get(jahr);
    let verbot: Error | undefined;
    alt.onsuccess = () => {
      verbot = neu && ersetzenVerboten(alt.result !== undefined, karteAusDaten(alt.result), neu);
      if (verbot) return tx.abort();
      const bleiben = bildIds(neu);
      for (const id of bildIds(karteAusDaten(alt.result))) if (!bleiben.includes(id)) tx.objectStore(STORE_BINGO_BILDER).delete(id);
      if (neu) karten.put(neu);
      else karten.delete(jahr);
    };
    await fertig.catch((fehler: unknown) => {
      throw verbot ?? fehler;
    });
  }

  async speichern(karte: BingoKarte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Bingokarte');
    await this.ersetzen(neu.jahr, neu);
  }

  loeschen(jahr: number): Promise<void> {
    return this.ersetzen(jahr, undefined);
  }

  private async bilderAendern(aendern: (s: IDBObjectStore) => void): Promise<void> {
    const tx = (await this.db).transaction(STORE_BINGO_BILDER, 'readwrite');
    const fertig = abgeschlossen(tx);
    aendern(tx.objectStore(STORE_BINGO_BILDER));
    await fertig;
  }

  async bildSpeichern(bild: string): Promise<string> {
    const id = crypto.randomUUID();
    await this.bilderAendern((s) => s.put(bild, id));
    return id;
  }

  async bildLaden(id: string): Promise<string | undefined> {
    return (await this.lesen<unknown>(STORE_BINGO_BILDER, (s) => s.get(id))) as string | undefined;
  }

  bildLoeschen(id: string): Promise<void> {
    return this.bilderAendern((s) => s.delete(id));
  }

  async bildListe(): Promise<string[]> {
    return (await this.lesen(STORE_BINGO_BILDER, (s) => s.getAllKeys())).map(String);
  }
}
