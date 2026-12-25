import { InMemoryProfilRepository } from './InMemoryProfilRepository';
import type { ProfilRepository } from './ProfilRepository';
import { speicherziel, type RueckfallOptionen } from './speicherziel';

/**
 * Wartet auf den dauerhaften Profilspeicher; lässt er sich nicht einrichten, im Arbeitsspeicher (wie REQ-034, AK-7;
 * nicht in der Android-App, REQ-189).
 */
export class RueckfallProfilRepository implements ProfilRepository {
  private readonly ziel: () => Promise<ProfilRepository>;

  constructor(einrichten: () => Promise<ProfilRepository>, optionen?: RueckfallOptionen) {
    this.ziel = speicherziel(einrichten, (): ProfilRepository => new InMemoryProfilRepository(), optionen);
  }

  async nameLesen(): Promise<string | undefined> {
    return (await this.ziel()).nameLesen();
  }
  async nameSpeichern(name: string | undefined): Promise<void> {
    return (await this.ziel()).nameSpeichern(name);
  }
  async jahreszielLesen(jahr: number): Promise<number | undefined> {
    return (await this.ziel()).jahreszielLesen(jahr);
  }
  async jahreszielSpeichern(jahr: number, ziel: number | undefined): Promise<void> {
    return (await this.ziel()).jahreszielSpeichern(jahr, ziel);
  }
}
