import { ohneBuch, regalAusDaten, regalKopie, type Regal } from '../domain/regal';
import type { RegalRepository } from './RegalRepository';

/** Regale im Arbeitsspeicher (Tests, Rückfall). */
export class InMemoryRegalRepository implements RegalRepository {
  private alle = new Map<string, Regal>();

  async regal(listeId: string): Promise<Regal | undefined> {
    const r = this.alle.get(listeId);
    return r ? regalKopie(r) : undefined;
  }

  async regale(): Promise<Regal[]> {
    return [...this.alle.values()].map(regalKopie);
  }

  async regalSpeichern(regal: Regal): Promise<void> {
    const sauber = regalAusDaten(regal);
    if (!sauber) throw new Error('Kein gültiges Regal');
    this.alle.set(sauber.listeId, regalKopie(sauber));
  }

  async regalEntfernen(listeId: string): Promise<void> {
    this.alle.delete(listeId);
  }

  async buchEntfernen(listeId: string, buchId: string): Promise<void> {
    const r = this.alle.get(listeId);
    if (r) this.alle.set(listeId, ohneBuch(r, buchId));
  }

  async buchUeberallEntfernen(buchId: string): Promise<void> {
    for (const [id, r] of this.alle) this.alle.set(id, ohneBuch(r, buchId));
  }
}
