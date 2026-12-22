import { describe, expect, it, vi } from 'vitest';
import { buecherAendern } from '@/auswahl/buecherAendern';
import type { Buch } from '@/domain/buch';
import {
  abschnittHinzufuegen,
  abschnittLoeschen,
  abschnittUmbenennen,
  alleEintraege,
  buchEintragErsetzen,
  eintragHinzufuegen,
  eintragLoeschen,
  eintragUmbenennen,
  eintragVerschieben,
  findeEintrag,
  haeufigGenutzt,
  katalogAlsText,
  katalogAusText,
  katalogMitBuechern,
  standardKatalog,
  sucheEintraege,
} from '@/domain/katalog';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

const buch = (id: string, felder: Partial<Buch> = {}): Buch => ({ id, titel: id, status: 'ungelesen', ...felder });
const abschnitt = (k: ReturnType<typeof standardKatalog>, id: string) => k.abschnitte.find((a) => a.id === id)!;

describe('Katalog', () => {
  it('mitgelieferte Listen: 33 Genres, 88 Tropes in 7, 37 Warnungen in 7 Abschnitten und leerem „Allgemein“', () => {
    expect(alleEintraege(standardKatalog('genres'))).toHaveLength(33);
    expect(standardKatalog('tropes').abschnitte.map((a) => a.eintraege.length)).toEqual([20, 7, 15, 16, 10, 10, 10]);
    expect(standardKatalog('inhaltswarnungen').abschnitte.map((a) => a.eintraege.length)).toEqual([4, 6, 7, 6, 6, 6, 2, 0]);
  });

  it('Speichern und Lesen; Unbrauchbares ergibt die mitgelieferte Liste, fremde Favoriten entfallen', () => {
    const k = { ...eintragHinzufuegen(standardKatalog('tropes'), 'Cowboy', 'romanze'), favoriten: ['Cowboy'], az: true };
    expect(katalogAusText('tropes', katalogAlsText(k))).toEqual(k);
    for (const t of [undefined, '', '{', 'null', '[]', '{"abschnitte":[1]}']) expect(katalogAusText('tropes', t)).toEqual(standardKatalog('tropes'));
    expect(katalogAusText('tropes', katalogAlsText({ ...k, favoriten: ['Gibtsnicht'] })).favoriten).toEqual([]);
  });

  it('Duplikate ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Bindestrichen; Namen höchstens 40 Zeichen', () => {
    const k = standardKatalog('genres');
    expect(findeEintrag(k, 'science fiction')).toBe('Science-Fiction');
    expect(findeEintrag(k, 'CHICKLIT')).toBe('Chick-Lit');
    expect(eintragHinzufuegen(k, ' chick lit ')).toEqual(k);
    expect(alleEintraege(eintragHinzufuegen(k, `  ${'x'.repeat(41)}`)).at(-1)).toBe('x'.repeat(40));
    expect(eintragHinzufuegen(k, '   ')).toEqual(k);
  });

  it('Umbenennen, Verschieben, Löschen und Abschnitte; das übergebene Objekt bleibt unverändert', () => {
    const start = { ...standardKatalog('tropes'), favoriten: ['Small town', 'Dark'] };
    const vorher = structuredClone(start);
    let k = eintragUmbenennen(start, 'Small town', 'Kleinstadt');
    expect(abschnitt(k, 'romanze').eintraege[17]).toBe('Kleinstadt');
    expect(k.favoriten).toEqual(['Kleinstadt', 'Dark']);
    expect(eintragUmbenennen(k, 'Dark', 'spicy')).toEqual(k);
    expect(findeEintrag(eintragUmbenennen(k, 'Dark', 'DARK'), 'dark')).toBe('DARK');
    k = eintragVerschieben(k, 'Kleinstadt', 'horror');
    expect(abschnitt(k, 'horror').eintraege.at(-1)).toBe('Kleinstadt');
    expect(abschnitt(k, 'romanze').eintraege).not.toContain('Kleinstadt');
    k = eintragLoeschen(k, 'Dark');
    expect(k.favoriten).toEqual(['Kleinstadt']);
    const neu = abschnittHinzufuegen(k, 'Western');
    expect(neu.katalog.abschnitte.at(-2)).toEqual({ id: neu.id, name: 'Western', eintraege: [] });
    expect(abschnittHinzufuegen(neu.katalog, 'WESTERN').id).toBe(neu.id);
    k = abschnittLoeschen(eintragHinzufuegen(neu.katalog, 'Cowboy', neu.id), neu.id);
    expect(abschnitt(k, 'allgemein').eintraege.at(-1)).toBe('Cowboy');
    expect(abschnittLoeschen(k, 'allgemein')).toEqual(k);
    expect(abschnittUmbenennen(k, 'ton', 'horror')).toEqual(k);
    expect(abschnitt(abschnittUmbenennen(k, 'ton', 'Stimmung'), 'ton').name).toBe('Stimmung');
    expect(start).toEqual(vorher);
  });

  it('Suche, Häufigkeit und Einträge, die nur bei Büchern stehen', () => {
    expect(sucheEintraege(standardKatalog('tropes'), 'SMALLTOWN')).toEqual(['Small town', 'Small town evil']);
    expect(sucheEintraege(standardKatalog('tropes'), '-')).toEqual([]);
    const buecher = [buch('a', { genres: ['Lyrik', 'Krimi'] }), buch('b', { genres: ['krimi', 'Drama'] }), buch('c', { genres: ['Romance'] })];
    expect(haeufigGenutzt('genres', buecher)).toEqual(['Krimi', 'Drama', 'Lyrik', 'Romance']);
    expect(haeufigGenutzt('genres', buecher, 2)).toEqual(['Krimi', 'Drama']);
    expect(alleEintraege(katalogMitBuechern(standardKatalog('genres'), 'genres', buecher)).slice(33)).toEqual(['Romance']);
  });
});

describe('Bücher beim Umbenennen und Löschen', () => {
  const a = buch('a', { genres: ['Drama', 'Chick-Lit', 'Krimi'], tropes: ['Chick-Lit'] });
  const b = buch('b', { genres: ['Chick-Lit'] });
  const c = buch('c', { genres: ['Drama'] });

  it('ersetzt an derselben Stelle, nur in dieser Liste; ohne den Eintrag dasselbe Objekt', () => {
    expect(buchEintragErsetzen(a, 'genres', 'Chick-Lit', 'Neu')).toEqual({ ...a, genres: ['Drama', 'Neu', 'Krimi'] });
    expect(buchEintragErsetzen(b, 'genres', 'Chick-Lit', undefined)).toEqual(buch('b'));
    expect(buchEintragErsetzen(c, 'genres', 'Chick-Lit', undefined)).toBe(c);
  });

  it.each(['Buch', 'Liste'])('Fehler beim Speichern (%s): alle Bücher wie vorher', async (stelle) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const repo = new InMemoryBookRepository();
    for (const x of [a, b, c]) await repo.save(x);
    const save = repo.save.bind(repo);
    let gescheitert = false;
    repo.save = async (x) => {
      if (stelle === 'Buch' && x.id === 'b' && !gescheitert) {
        gescheitert = true;
        throw new Error('voll');
      }
      await save(x);
    };
    const abschluss = vi.fn(async () => {
      if (stelle === 'Liste') throw new Error('voll');
    });
    await expect(buecherAendern(repo, (x) => buchEintragErsetzen(x, 'genres', 'Chick-Lit', undefined), abschluss)).rejects.toThrow('voll');
    expect(await repo.list()).toEqual([a, b, c]);
    expect(abschluss).toHaveBeenCalledTimes(stelle === 'Liste' ? 1 : 0);
  });
});
