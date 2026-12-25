import { InMemoryImageStore } from './InMemoryImageStore';
import type { Bildbereich, Bildvorlage, ImageStore } from './ImageStore';
import { speicherziel, type RueckfallOptionen } from './speicherziel';

/**
 * Wartet auf einen dauerhaften Speicher. Lässt er sich nicht einrichten (z. B. IndexedDB im
 * Artefakt gesperrt, SQLite nicht verfügbar), arbeitet er mit einem Speicher im Arbeitsspeicher
 * weiter, damit die App bedienbar bleibt. In der Android-App gibt es das nicht (REQ-189).
 */
export class RueckfallImageStore implements ImageStore {
  private readonly ziel: () => Promise<ImageStore>;

  constructor(einrichten: () => Promise<ImageStore>, optionen?: RueckfallOptionen) {
    this.ziel = speicherziel(einrichten, (): ImageStore => new InMemoryImageStore(), optionen);
  }

  async get(buchId: string, bereich: Bildbereich) {
    return (await this.ziel()).get(buchId, bereich);
  }

  async put(buchId: string, bereich: Bildbereich, dataUrl: string, vorlage?: Bildvorlage | 'behalten') {
    return (await this.ziel()).put(buchId, bereich, dataUrl, vorlage);
  }

  async getVorlage(buchId: string, bereich: Bildbereich) {
    return (await this.ziel()).getVorlage(buchId, bereich);
  }

  async remove(buchId: string, bereich: Bildbereich) {
    return (await this.ziel()).remove(buchId, bereich);
  }
}
