import { bildIds, karteAusDaten, type BingoKarte } from '../domain/bingo';
import { ersetzenVerboten, type BingoRepository } from './BingoRepository';

/** Bingokarten im Arbeitsspeicher (Tests und Rückfall). */
export class InMemoryBingoRepository implements BingoRepository {
  private karten = new Map<number, BingoKarte>();
  private bilder = new Map<string, string>();

  async alle(): Promise<BingoKarte[]> {
    return [...this.karten.values()].sort((a, b) => a.jahr - b.jahr).map((k) => karteAusDaten(k)!);
  }

  /** Im Arbeitsspeicher liegen nur geprüfte Karten. */
  async unlesbareJahre(): Promise<number[]> {
    return [];
  }

  async laden(jahr: number): Promise<BingoKarte | undefined> {
    return karteAusDaten(this.karten.get(jahr));
  }

  async speichern(karte: BingoKarte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Bingokarte');
    const alt = this.karten.get(neu.jahr);
    const verbot = ersetzenVerboten(alt !== undefined, alt, neu);
    if (verbot) throw verbot;
    const bleiben = bildIds(neu);
    for (const id of bildIds(alt)) if (!bleiben.includes(id)) this.bilder.delete(id);
    this.karten.set(neu.jahr, neu);
  }

  async loeschen(jahr: number): Promise<void> {
    for (const id of bildIds(this.karten.get(jahr))) this.bilder.delete(id);
    this.karten.delete(jahr);
  }

  async bildSpeichern(bild: string): Promise<string> {
    const id = crypto.randomUUID();
    this.bilder.set(id, bild);
    return id;
  }

  async bildLaden(id: string): Promise<string | undefined> {
    return this.bilder.get(id);
  }

  async bildLoeschen(id: string): Promise<void> {
    this.bilder.delete(id);
  }

  async bildListe(): Promise<string[]> {
    return [...this.bilder.keys()];
  }
}
