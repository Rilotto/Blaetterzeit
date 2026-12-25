import { describe, expect, it } from 'vitest';
import { statusSetzen, type Buch } from '@/domain/buch';
import { sichtbareStartbereiche, startbereicheOrdnen, STARTBEREICHE } from '@/domain/startbereiche';
import { wunschlisteSortiert, wunschZeitpunktSetzen } from '@/domain/wunschliste';
import { filterKonfiguration, geordneteFilter } from '@/buecher/filterKonfiguration';
import { startEinstellungenLaden, STANDARD_START_EINSTELLUNGEN } from '@/start/startEinstellungen';
import { InMemoryEinstellungRepository } from '@/storage';

const standard = STARTBEREICHE.map((b) => b.id);
const buch = (titel: string, seit?: string): Buch => ({ id: titel, titel, status: 'wunschliste', ...(seit ? { wunschlisteSeit: seit } : {}) });

describe('Startbereiche (REQ-178)', () => {
  it('ordnet neue hinter ihren Vorgänger und ignoriert unbekannte und doppelte', () => {
    expect(startbereicheOrdnen(undefined)).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']);
    expect(startbereicheOrdnen(['zitat', 'jahresziel', 'x', 'lesen', 'lesen', 'woche'])).toEqual(['zitat', 'jahresziel', 'bingo', 'lesen', 'wunschliste', 'woche']);
    expect(startbereicheOrdnen(['zitat'])).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']);
  });
  it('nie alle ausgeblendet; beschädigte Werte gelten als Standard', async () => {
    expect(sichtbareStartbereiche(standard, standard)).toEqual(standard);
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('startReihenfolge', '{kaputt');
    await repo.speichern('startAusgeblendet', JSON.stringify([...standard, 'x']));
    await repo.speichern('wunschlisteSortierung', 'quatsch');
    expect(await startEinstellungenLaden(repo)).toEqual(STANDARD_START_EINSTELLUNGEN);
  });
});

describe('Wunschliste (REQ-179)', () => {
  it('sortiert „Neueste zuerst“ und A–Z', () => {
    const liste = [buch('Alt 1'), buch('Zora', '2026-12-22T10:00:00Z'), buch('Berta', '2026-12-20T10:00:00Z'), buch('Alt 2'), buch('Anton', '2026-12-22T10:00:00Z')];
    expect(wunschlisteSortiert(liste, 'neueste').map((b) => b.titel)).toEqual(['Anton', 'Zora', 'Berta', 'Alt 2', 'Alt 1']);
    expect(wunschlisteSortiert(liste, 'az').map((b) => b.titel)).toEqual(['Alt 1', 'Alt 2', 'Anton', 'Berta', 'Zora']);
  });
  it('Zeitpunkt folgt dem Status', () => {
    const jetzt = new Date('2026-12-24T08:00:00Z');
    const b = buch('B', '2026-12-20T10:00:00.000Z');
    expect(wunschZeitpunktSetzen(b, { ...b, titel: 'C' }, jetzt).wunschlisteSeit).toBe('2026-12-20T10:00:00.000Z');
    expect(wunschZeitpunktSetzen(buch('Alt'), buch('Alt'), jetzt)).not.toHaveProperty('wunschlisteSeit');
    expect(wunschZeitpunktSetzen(undefined, buch('Neu'), jetzt).wunschlisteSeit).toBe(jetzt.toISOString());
    const weg = statusSetzen(b, 'ungelesen', jetzt);
    expect(weg).not.toHaveProperty('wunschlisteSeit');
    expect(statusSetzen(weg, 'wunschliste', jetzt).wunschlisteSeit).toBe(jetzt.toISOString());
  });
});

describe('Pillenreihenfolge (REQ-180)', () => {
  it('neue ans Ende, unbekannte fallen weg', () => {
    const ids = geordneteFilter(filterKonfiguration, ['noch_zu_lesen', 'x', 'alle', 'fuer_dich', 'gerade_am_lesen']).map((f) => f.id);
    expect(ids).toEqual(['noch_zu_lesen', 'alle', 'fuer_dich', 'gerade_am_lesen', 'wunschliste']);
  });
});
