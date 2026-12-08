// Duplikatsprüfung (REQ-126): Fachlogik.
import { describe, expect, it } from 'vitest';
import type { Buch } from '@/domain/buch';
import { angleichen, findeDuplikat, isbnSchluessel, istDuplikat } from '@/domain/duplikat';

const b = (f: Partial<Buch>): Buch => ({ id: crypto.randomUUID(), titel: 'Titel', status: 'ungelesen', ...f });

describe('Duplikatsprüfung (REQ-126)', () => {
  it('ISBN-Schlüssel: Trennzeichen, x/X und ISBN-10 → ISBN-13', () => {
    expect(isbnSchluessel('978-3-551-55167-2')).toBe('9783551551672');
    expect(isbnSchluessel('3-551-55167-7')).toBe('9783551551672');
    expect(isbnSchluessel('3 551 55167 7')).toBe('9783551551672');
    expect(isbnSchluessel('080442957x')).toBe(isbnSchluessel('080442957X'));
    expect(isbnSchluessel('')).toBeUndefined();
    expect(isbnSchluessel(undefined)).toBeUndefined();
    expect(isbnSchluessel('n/a')).toBeUndefined();
    expect(isbnSchluessel(' - ')).toBeUndefined();
  });

  it('beide mit ISBN: nur gleiche ISBN zählt, Titel egal', () => {
    expect(istDuplikat(b({ isbn: '9783551551672' }), b({ isbn: '3551551677', titel: 'Anders' }))).toBe(true);
    expect(istDuplikat(b({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: '9781649374042' }), b({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: '9783551551672' }))).toBe(false);
  });

  it('ohne ISBN (bei einem): Titel und Autor angeglichen', () => {
    const vorhanden = b({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: '9781649374042' });
    expect(istDuplikat(b({ titel: 'fourth-wing', vorname: 'REBECCA', nachname: 'YARROS.' }), vorhanden)).toBe(true);
    expect(istDuplikat(b({ titel: 'Fourth Wing', vorname: 'Jennifer L.', nachname: 'Armentrout' }), vorhanden)).toBe(false);
    expect(istDuplikat(b({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: '9783551551672' }), b({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros' }))).toBe(true);
  });

  it('Umlaute und Akzente bleiben unterschieden', () => {
    expect(angleichen('Müde')).not.toBe(angleichen('Mude'));
    expect(istDuplikat(b({ titel: 'Café' }), b({ titel: 'Cafe' }))).toBe(false);
    expect(angleichen('Café'.normalize('NFD'))).toBe(angleichen('Café'));
  });

  it('Autor fehlt: bei beiden entscheidet der Titel, bei einem kein Duplikat', () => {
    expect(istDuplikat(b({ titel: 'Momo' }), b({ titel: 'momo!' }))).toBe(true);
    expect(istDuplikat(b({ titel: 'Momo', vorname: 'Michael', nachname: 'Ende' }), b({ titel: 'Momo' }))).toBe(false);
    expect(istDuplikat(b({ titel: 'Momo' }), b({ titel: 'Momo', vorname: 'Michael', nachname: 'Ende' }))).toBe(false);
  });

  it('Format und Status spielen keine Rolle', () => {
    expect(istDuplikat(b({ isbn: '9783551551672', format: 'ebook' }), b({ isbn: '9783551551672', format: 'print', unterformat: 'hardcover', status: 'gelesen' }))).toBe(true);
  });

  it('mehrere Duplikate: das zuletzt eingetragene', () => {
    const alt = b({ titel: 'Momo', eingetragenAm: '2025-01-01T10:00:00.000Z' });
    const neu = b({ titel: 'Momo', eingetragenAm: '2026-01-01T10:00:00.000Z' });
    const ohne = b({ titel: 'Momo' });
    expect(findeDuplikat(b({ titel: 'Momo' }), [alt, ohne, neu, b({ titel: 'Anderes' })])?.id).toBe(neu.id);
    expect(findeDuplikat(b({ titel: 'Nichts' }), [alt, neu])).toBeUndefined();
  });
});
