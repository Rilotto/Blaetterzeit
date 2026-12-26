import { beziehungAusDaten, karteAusDaten, kartenBildIds, type Beziehung, type Karte } from '../domain/figuren';
import type { FigurenRepository } from './FigurenRepository';

/** Figuren und Orte im Arbeitsspeicher (Tests und Rückfall). */
export class InMemoryFigurenRepository implements FigurenRepository {
  private karten = new Map<string, Karte>();
  private beziehungen = new Map<string, Beziehung>();
  private bilder = new Map<string, string>();

  async alleKarten(): Promise<Karte[]> {
    return [...this.karten.values()].map((k) => karteAusDaten(k)!);
  }

  /** Im Arbeitsspeicher liegen nur geprüfte Karten. */
  async unlesbareKarten(): Promise<string[]> {
    return [];
  }

  async speichernKarte(karte: Karte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Karte');
    const bleiben = kartenBildIds(neu);
    for (const id of kartenBildIds(this.karten.get(neu.id))) if (!bleiben.includes(id)) this.bilder.delete(id);
    this.karten.set(neu.id, neu);
  }

  async loeschenKarte(id: string): Promise<void> {
    for (const bild of kartenBildIds(this.karten.get(id))) this.bilder.delete(bild);
    this.karten.delete(id);
  }

  async alleBeziehungen(): Promise<Beziehung[]> {
    return [...this.beziehungen.values()].map((b) => beziehungAusDaten(b)!);
  }

  async speichernBeziehung(beziehung: Beziehung): Promise<void> {
    const neu = beziehungAusDaten(beziehung);
    if (!neu) throw new Error('Keine gültige Beziehung');
    this.beziehungen.set(neu.id, neu);
  }

  async loeschenBeziehung(id: string): Promise<void> {
    this.beziehungen.delete(id);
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
