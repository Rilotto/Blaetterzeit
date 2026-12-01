import type { Regal } from '../domain/regal';
import { InMemoryRegalRepository } from './InMemoryRegalRepository';
import type { RegalRepository } from './RegalRepository';

/** Wartet auf den dauerhaften Regalspeicher; lässt er sich nicht einrichten, im Arbeitsspeicher (wie REQ-034, AK-7). */
export class RueckfallRegalRepository implements RegalRepository {
  private ziel: Promise<RegalRepository>;

  constructor(einrichten: () => Promise<RegalRepository>, beiFehler?: (fehler: unknown) => void) {
    this.ziel = (async () => {
      try {
        return await einrichten();
      } catch (fehler) {
        beiFehler?.(fehler);
        return new InMemoryRegalRepository();
      }
    })();
  }

  async regal(listeId: string): Promise<Regal | undefined> {
    return (await this.ziel).regal(listeId);
  }
  async regale(): Promise<Regal[]> {
    return (await this.ziel).regale();
  }
  async regalSpeichern(regal: Regal): Promise<void> {
    return (await this.ziel).regalSpeichern(regal);
  }
  async regalEntfernen(listeId: string): Promise<void> {
    return (await this.ziel).regalEntfernen(listeId);
  }
  async buchEntfernen(listeId: string, buchId: string): Promise<void> {
    return (await this.ziel).buchEntfernen(listeId, buchId);
  }
  async buchUeberallEntfernen(buchId: string): Promise<void> {
    return (await this.ziel).buchUeberallEntfernen(buchId);
  }
}
