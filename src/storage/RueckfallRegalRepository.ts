import type { Regal } from '../domain/regal';
import { InMemoryRegalRepository } from './InMemoryRegalRepository';
import type { RegalRepository } from './RegalRepository';
import { speicherziel, type RueckfallOptionen } from './speicherziel';

/**
 * Wartet auf den dauerhaften Regalspeicher; lässt er sich nicht einrichten, im Arbeitsspeicher (wie REQ-034, AK-7;
 * nicht in der Android-App, REQ-189).
 */
export class RueckfallRegalRepository implements RegalRepository {
  private readonly ziel: () => Promise<RegalRepository>;

  constructor(einrichten: () => Promise<RegalRepository>, optionen?: RueckfallOptionen) {
    this.ziel = speicherziel(einrichten, (): RegalRepository => new InMemoryRegalRepository(), optionen);
  }

  async regal(listeId: string): Promise<Regal | undefined> {
    return (await this.ziel()).regal(listeId);
  }
  async regale(): Promise<Regal[]> {
    return (await this.ziel()).regale();
  }
  async regalSpeichern(regal: Regal): Promise<void> {
    return (await this.ziel()).regalSpeichern(regal);
  }
  async regalEntfernen(listeId: string): Promise<void> {
    return (await this.ziel()).regalEntfernen(listeId);
  }
  async buchEntfernen(listeId: string, buchId: string): Promise<void> {
    return (await this.ziel()).buchEntfernen(listeId, buchId);
  }
  async buchUeberallEntfernen(buchId: string): Promise<void> {
    return (await this.ziel()).buchUeberallEntfernen(buchId);
  }
}
