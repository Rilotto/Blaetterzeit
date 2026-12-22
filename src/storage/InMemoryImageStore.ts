import type { Bildbereich, Bildvorlage, ImageStore } from './ImageStore';

const schluessel = (buchId: string, bereich: Bildbereich) => `${buchId}|${bereich}`;

/** Bilder im Arbeitsspeicher (Tests und Rückfall, wenn kein dauerhafter Speicher verfügbar ist). */
export class InMemoryImageStore implements ImageStore {
  private bilder = new Map<string, string>();
  private vorlagen = new Map<string, Bildvorlage>();

  async get(buchId: string, bereich: Bildbereich): Promise<string | undefined> {
    return this.bilder.get(schluessel(buchId, bereich));
  }

  async put(buchId: string, bereich: Bildbereich, dataUrl: string, vorlage?: Bildvorlage | 'behalten'): Promise<void> {
    const k = schluessel(buchId, bereich);
    this.bilder.set(k, dataUrl);
    if (vorlage === 'behalten') return;
    if (vorlage) this.vorlagen.set(k, { ...vorlage });
    else this.vorlagen.delete(k);
  }

  async getVorlage(buchId: string, bereich: Bildbereich): Promise<Bildvorlage | undefined> {
    const v = this.vorlagen.get(schluessel(buchId, bereich));
    return v && { ...v };
  }

  async remove(buchId: string, bereich: Bildbereich): Promise<void> {
    this.bilder.delete(schluessel(buchId, bereich));
    this.vorlagen.delete(schluessel(buchId, bereich));
  }
}
