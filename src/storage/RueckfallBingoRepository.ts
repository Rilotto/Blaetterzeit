import type { BingoKarte } from '../domain/bingo';
import type { BingoRepository } from './BingoRepository';
import { InMemoryBingoRepository } from './InMemoryBingoRepository';
import { speicherziel, type RueckfallOptionen } from './speicherziel';

/**
 * Wartet auf den dauerhaften Bingospeicher; lässt er sich nicht einrichten, im Arbeitsspeicher (wie REQ-034, AK-7;
 * nicht in der Android-App, REQ-189).
 */
export class RueckfallBingoRepository implements BingoRepository {
  private readonly ziel: () => Promise<BingoRepository>;

  constructor(einrichten: () => Promise<BingoRepository>, optionen?: RueckfallOptionen) {
    this.ziel = speicherziel(einrichten, (): BingoRepository => new InMemoryBingoRepository(), optionen);
  }

  async alle(): Promise<BingoKarte[]> {
    return (await this.ziel()).alle();
  }
  async unlesbareJahre(): Promise<number[]> {
    return (await this.ziel()).unlesbareJahre();
  }
  async laden(jahr: number): Promise<BingoKarte | undefined> {
    return (await this.ziel()).laden(jahr);
  }
  async speichern(karte: BingoKarte): Promise<void> {
    return (await this.ziel()).speichern(karte);
  }
  async loeschen(jahr: number): Promise<void> {
    return (await this.ziel()).loeschen(jahr);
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
