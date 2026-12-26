import type { Beziehung, Karte } from '../domain/figuren';
import type { FigurenRepository } from './FigurenRepository';
import { InMemoryFigurenRepository } from './InMemoryFigurenRepository';
import { speicherziel, type RueckfallOptionen } from './speicherziel';

/**
 * Wartet auf den dauerhaften Figurenspeicher; lässt er sich nicht einrichten, im Arbeitsspeicher (wie REQ-034, AK-7;
 * nicht in der Android-App, REQ-189).
 */
export class RueckfallFigurenRepository implements FigurenRepository {
  private readonly ziel: () => Promise<FigurenRepository>;

  constructor(einrichten: () => Promise<FigurenRepository>, optionen?: RueckfallOptionen) {
    this.ziel = speicherziel(einrichten, (): FigurenRepository => new InMemoryFigurenRepository(), optionen);
  }

  async alleKarten(): Promise<Karte[]> {
    return (await this.ziel()).alleKarten();
  }
  async unlesbareKarten(): Promise<string[]> {
    return (await this.ziel()).unlesbareKarten();
  }
  async speichernKarte(karte: Karte): Promise<void> {
    return (await this.ziel()).speichernKarte(karte);
  }
  async loeschenKarte(id: string): Promise<void> {
    return (await this.ziel()).loeschenKarte(id);
  }
  async alleBeziehungen(): Promise<Beziehung[]> {
    return (await this.ziel()).alleBeziehungen();
  }
  async speichernBeziehung(beziehung: Beziehung): Promise<void> {
    return (await this.ziel()).speichernBeziehung(beziehung);
  }
  async loeschenBeziehung(id: string): Promise<void> {
    return (await this.ziel()).loeschenBeziehung(id);
  }
  async bildSpeichern(bild: string): Promise<string> {
    return (await this.ziel()).bildSpeichern(bild);
  }
  async bildLaden(id: string): Promise<string | undefined> {
    return (await this.ziel()).bildLaden(id);
  }
  async bildLoeschen(id: string): Promise<void> {
    return (await this.ziel()).bildLoeschen(id);
  }
  async bildListe(): Promise<string[]> {
    return (await this.ziel()).bildListe();
  }
}
