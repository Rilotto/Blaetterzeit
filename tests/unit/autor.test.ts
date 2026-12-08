// Autor als Vor- und Nachname (REQ-156): reine Logik ohne Oberfläche.
import { describe, expect, it } from 'vitest';
import {
  autorAufteilen,
  autorPasst,
  autorSetzen,
  autorText,
  autorVergleich,
  hatAutor,
  istUnklarerAutor,
  titelOderAutorPasst,
  vornameVergleich,
  type Autorname,
} from '@/domain/autor';
import { buchAusDaten } from '@/domain/buch';
import { istDuplikat } from '@/domain/duplikat';
import { auswahlListe } from '@/bibliothek/auswahl';
import { sortieren } from '@/bibliothek/einraeumen';
import { googleVolumeLesen } from '@/barcode/googlebooks';
import { eingabenAusVorbelegung } from '@/buchanlegen/eingabe';

describe('autorAufteilen', () => {
  it.each([
    ['Rebecca Yarros', { vorname: 'Rebecca', nachname: 'Yarros' }],
    ['Yarros, Rebecca', { vorname: 'Rebecca', nachname: 'Yarros' }],
    ['  J. R. R.   Tolkien ', { vorname: 'J. R. R.', nachname: 'Tolkien' }],
    ['Homer', { nachname: 'Homer' }],
    ['', {}],
    ['Yarros,', { nachname: 'Yarros' }],
  ])('%s', (text, erwartet) => expect(autorAufteilen(text)).toEqual(erwartet));

  it.each(['Neil Gaiman, Terry Pratchett', 'Ilona Andrews & Gordon Andrews', 'Le Guin, Ursula K.', 'Grimm (Hrsg.)', 'A; B', 'A / B', 'Anna und Bert', 'A, B, C', 'Max Muster Hg.'])(
    'unklar: %s → ganzer Text im Nachnamen',
    (text) => {
      expect(istUnklarerAutor(text)).toBe(true);
      expect(autorAufteilen(text)).toEqual({ nachname: text });
    },
  );
});

describe('autorText', () => {
  const ry: Autorname = { vorname: 'Rebecca', nachname: 'Yarros' };
  it('beide Formate, fehlender Teil ohne Komma, ohne Autor undefined', () => {
    expect(autorText(ry)).toBe('Rebecca Yarros');
    expect(autorText(ry, 'nachname-vorname')).toBe('Yarros, Rebecca');
    expect(autorText({ nachname: 'Homer' }, 'nachname-vorname')).toBe('Homer');
    expect(autorText({ vorname: 'Sappho' }, 'nachname-vorname')).toBe('Sappho');
    expect(autorText({ vorname: ' ', nachname: '' })).toBeUndefined();
    expect(hatAutor({ vorname: ' ' })).toBe(false);
  });
  it('autorSetzen bereinigt und entfernt leere Teile', () => {
    const b = autorSetzen({ id: 'x', vorname: 'A', nachname: 'B' }, { vorname: ' Anne ', nachname: '' });
    expect(b).toEqual({ id: 'x', vorname: 'Anne' });
  });
});

describe('Suche, Duplikat, Sortierung', () => {
  const ry: Autorname = { vorname: 'Rebecca', nachname: 'Yarros' };
  it.each(['rebecca', 'YARROS', 'rebecca yarros', 'yarros rebecca', 'yarros, rebecca'])('findet „%s“', (s) => expect(autorPasst(ry, s)).toBe(true));
  it('findet nicht Fremdes', () => expect(autorPasst(ry, 'armentrout')).toBe(false));

  it('Duplikat: „Rebecca | Yarros“ gleich „ | Rebecca Yarros“, nicht „Jennifer L. | Armentrout“', () => {
    const vorhanden = { titel: 'Fourth Wing', ...ry };
    expect(istDuplikat({ titel: 'Fourth Wing', nachname: 'Rebecca Yarros' }, vorhanden)).toBe(true);
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Jennifer L.', nachname: 'Armentrout' }, vorhanden)).toBe(false);
  });

  it('Nach Autor / Vorname / Gruppen (AK-11)', () => {
    const d: Record<string, Autorname & { titel: string; hoehe: number }> = {
      Eins: { titel: 'Eins', vorname: 'Anna', nachname: 'Zeller', hoehe: 20 },
      Zwei: { titel: 'Zwei', vorname: 'Bernd', nachname: 'Adler', hoehe: 20 },
      Drei: { titel: 'Drei', vorname: 'Carl', nachname: 'Adler', hoehe: 20 },
      Vier: { titel: 'Vier', hoehe: 20 },
    };
    const ids = ['Vier', 'Eins', 'Drei', 'Zwei'];
    expect(sortieren(ids, 'autor', 'titel', (i) => d[i])).toEqual(['Zwei', 'Drei', 'Eins', 'Vier']);
    expect(sortieren(ids, 'vorname', 'titel', (i) => d[i])).toEqual(['Eins', 'Zwei', 'Drei', 'Vier']);
    expect(autorVergleich({ nachname: 'adler' }, { nachname: 'Zeller' })).toBeLessThan(0);
    expect(vornameVergleich({ nachname: 'Homer' }, { vorname: 'Anna', nachname: 'Z' })).toBeGreaterThan(0);
    const buecher = Object.values(d).map((x, i) => ({ id: String(i), status: 'ungelesen' as const, ...x }));
    const e = { buecher, listen: [], zug: [], inListe: new Set<string>(), ausgestellt: new Set<string>(), pille: 'autoren' as const, suche: '', ausblenden: false, sortierung: 'az' as const };
    expect(auswahlListe({ ...e, autorformat: 'nachname-vorname' }).gruppen.map((g) => g.titel)).toEqual(['Adler, Bernd', 'Adler, Carl', 'Zeller, Anna', 'Ohne Autor']);
    expect(auswahlListe({ ...e, suche: 'adler bernd' }).anzahl).toBe(1);
  });

  it('Kombinierte Suche Titel + Autor wie bisher („wing yarros“), neue Reihenfolgen bleiben', () => {
    const fw = { titel: 'Fourth Wing', ...ry };
    for (const q of ['wing yarros', 'Fourth Wing Rebecca', 'fourth wing rebecca yarros', 'wing yarros, rebecca', 'yarros, rebecca', 'yarros rebecca', 'rebecca', 'WING']) {
      expect(titelOderAutorPasst(fw.titel, fw, q), q).toBe(true);
    }
    expect(titelOderAutorPasst('Fourth Wing', {}, 'wing yarros')).toBe(false);
    expect(titelOderAutorPasst('Fourth Wing', ry, 'iron yarros')).toBe(false);
    expect(titelOderAutorPasst('Fourth Wing', {}, '  ')).toBe(true);
    const buecher = [
      { id: '1', status: 'ungelesen' as const, ...fw },
      { id: '2', status: 'ungelesen' as const, titel: 'Iron Flame', ...ry },
    ];
    const e = { buecher, listen: [], zug: [], inListe: new Set<string>(), ausgestellt: new Set<string>(), pille: 'buecher' as const, suche: 'wing yarros', ausblenden: false, sortierung: 'az' as const };
    expect(auswahlListe(e).anzahl).toBe(1);
    expect(auswahlListe({ ...e, suche: 'yarros, rebecca' }).anzahl).toBe(2);
  });

  it('buchAusDaten teilt ein altes Feld „autor“ auf; neue Felder haben Vorrang', () => {
    expect(buchAusDaten({ id: 'a', titel: 'T', status: 'ungelesen', autor: 'Yarros, Rebecca' })).toEqual({ id: 'a', titel: 'T', status: 'ungelesen', ...ry });
    expect(buchAusDaten({ id: 'a', titel: 'T', status: 'ungelesen', autor: 'X Y', nachname: 'Z' })).toEqual({ id: 'a', titel: 'T', status: 'ungelesen', nachname: 'Z' });
  });

  it('Online-Treffer: nur der erste Autor, aufgeteilt (AK-8)', () => {
    const t = googleVolumeLesen({ id: 'g', volumeInfo: { title: 'Fourth Wing', authors: ['Rebecca Yarros', 'Jane Doe'] } });
    expect(t?.angaben).toMatchObject({ vorname: 'Rebecca', nachname: 'Yarros' });
    expect(eingabenAusVorbelegung(t?.angaben)).toMatchObject({ vorname: 'Rebecca', nachname: 'Yarros' });
    expect(JSON.stringify(t)).not.toContain('Jane');
  });
});
