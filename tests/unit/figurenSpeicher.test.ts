// Abläufe für Figuren und Orte über die Repository-Schnittstellen (REQ-190, REQ-191).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buchLoeschen, verwaisteZugehoerigkeitenEntfernen } from '@/buchdetails/buchLoeschen';
import { refVon, type Figur } from '@/domain/figuren';
import { figurenAbgleichen, figurenBilderAufraeumen, karteLoeschen, karteSichern } from '@/figuren/figurenSpeicher';
import { InMemoryFigurenRepository, InMemoryListenRepository, InMemoryRegalRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';

const PNG = 'data:image/png;base64,AAAA';
const T = '2026-12-26T10:00:00.000Z';
const b1 = { id: 'b1', titel: 'Eins', bandnummer: 1, status: 'gelesen' as const };
const b2 = { id: 'b2', titel: 'Zwei', bandnummer: 2, status: 'gelesen' as const };
const figur = (id: string, f: Partial<Figur> = {}): Figur => ({
  id, art: 'figur', buchId: 'b1', angelegtAm: T, name: id, erstes: refVon(b1), steckbrief: {}, eigene: [], status: [], eigenschaften: [], bilder: [], ...f,
});

let figuren: InMemoryFigurenRepository;
let listen: InMemoryListenRepository;
let buecher: InMemoryBookRepository;
let zitate: InMemoryZitatRepository;
const loeschen = (id: string) =>
  buchLoeschen(id, { repository: buecher, bildspeicher: new InMemoryImageStore(), listenRepository: listen, zitatRepository: zitate, figurenRepository: figuren });
const abgleichen = () => figurenAbgleichen({ figuren, listen, buecher });
const mitBild = (id: string, f: Partial<Figur> = {}) =>
  karteSichern<Figur>(figuren, id, async (ablegen) => figur(id, { ...f, bilder: [{ id: await ablegen(PNG), ausschnittId: await ablegen(PNG) }] }));

const aufbauen = async () => {
  figuren = new InMemoryFigurenRepository();
  listen = new InMemoryListenRepository();
  buecher = new InMemoryBookRepository();
  zitate = new InMemoryZitatRepository();
  await buecher.save(b1);
  await buecher.save(b2);
  await listen.listeSpeichern({ id: 's', art: 'saga', name: 'S' });
};
beforeEach(aufbauen);

describe('Buch löschen', () => {
  it('Karten der Saga bleiben mit Band, Titel und Bildern, auch wenn danach die Saga gelöscht wird', async () => {
    for (const buchId of ['b1', 'b2']) await listen.zuordnen({ listeId: 's', buchId });
    await mitBild('a', { erstes: { buchId: 'b1', titel: 'veraltet' } });
    await figuren.speichernBeziehung({ id: 'z', vonId: 'a', zuId: 'b', gegenseitig: true, staende: [{ ab: { buchId: 'b1', titel: 'veraltet' }, art: 'Feinde' }] });
    await loeschen('b1');
    expect(await buecher.get('b1')).toBeUndefined();
    expect(await figuren.alleKarten()).toMatchObject([{ sagaId: 's', buchId: 'b2', erstes: refVon(b1) }]);
    expect((await figuren.alleBeziehungen())[0].staende[0].ab).toEqual(refVon(b1));
    await listen.listeEntfernen('s');
    await abgleichen();
    const [k] = await figuren.alleKarten();
    expect([k.sagaId, k.buchId]).toEqual([undefined, 'b2']);
    expect(await figuren.bildListe()).toHaveLength(2);
  });

  it('Karten nur dieses Buches werden samt Bildern und Beziehungen gelöscht, andere bleiben', async () => {
    await mitBild('a');
    await mitBild('c', { buchId: 'b2', erstes: refVon(b2) });
    await figuren.speichernBeziehung({ id: 'z', vonId: 'c', zuId: 'a', gegenseitig: false, staende: [{ ab: refVon(b2), art: 'Feinde' }] });
    await loeschen('b1');
    expect((await figuren.alleKarten()).map((k) => k.id)).toEqual(['c']);
    expect(await figuren.alleBeziehungen()).toEqual([]);
    expect(await figuren.bildListe()).toHaveLength(2);
  });

  it.each([true, false])('Abbruch an jeder Stelle, Neustart und erneutes Löschen (einziges Buch einer Saga: %s): Saga-Karten bleiben, sonst bleibt nichts zurück', async (saga) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let schritte = 0;
    for (let abbruch = 1; ; abbruch++) {
      await aufbauen();
      if (saga) await listen.zuordnen({ listeId: 's', buchId: 'b1' });
      await listen.listeSpeichern({ id: 'm', art: 'sammlung', name: 'M' });
      for (const buchId of ['b1', 'b2']) await listen.zuordnen({ listeId: 'm', buchId });
      await mitBild('mira', saga ? { sagaId: 's' } : {});
      await zitate.speichern({ id: 'z', buchId: 'b1', text: 'Z', angelegtAm: T });
      const bilder = new InMemoryImageStore();
      await bilder.put('b1', 'cover', PNG);
      // Ab dem n-ten Schreibzugriff ist die App beendet: Nichts wird mehr geschrieben.
      let n = 0;
      let aus = true;
      const endend = <T extends object>(ziel: T): T =>
        new Proxy(ziel, {
          get: (o, name) => {
            const w = Reflect.get(o, name) as unknown;
            if (typeof w !== 'function') return w;
            const schreibt = /^(save|speichern|loeschen|bildLoeschen|remove|entfernen|herausnehmen|buchUeberall)/.test(String(name));
            return (...a: unknown[]) => (aus && schreibt && ++n >= abbruch ? Promise.reject(new Error('beendet')) : (w as (...x: unknown[]) => unknown).apply(o, a));
          },
        });
      const speicher = {
        repository: endend(buecher), bildspeicher: endend(bilder), listenRepository: endend(listen), zitatRepository: endend(zitate),
        figurenRepository: endend(figuren), regalRepository: endend(new InMemoryRegalRepository()),
      };
      await buchLoeschen('b1', speicher).catch(() => undefined);
      const fertig = n < abbruch;
      aus = false;
      const neustart = async () => {
        await verwaisteZugehoerigkeitenEntfernen(listen, buecher);
        await abgleichen();
        await figurenBilderAufraeumen(figuren);
      };
      // Abgleich auch ohne Aufräumen (Änderung an einer Saga in derselben Sitzung).
      await abgleichen();
      await neustart();
      if (await buecher.get('b1')) await buchLoeschen('b1', speicher);
      await neustart();
      const stelle = `Abbruch bei Schreibzugriff ${abbruch}`;
      expect(await buecher.get('b1'), stelle).toBeUndefined();
      expect((await figuren.alleKarten()).map((k) => [k.id, k.sagaId, k.bilder.length]), stelle).toEqual(saga ? [['mira', 's', 1]] : []);
      expect(await figuren.bildListe(), stelle).toHaveLength(saga ? 2 : 0);
      expect(await listen.zugehoerigkeiten(), stelle).toEqual([{ listeId: 'm', buchId: 'b2' }]);
      expect(await bilder.get('b1', 'cover'), stelle).toBeUndefined();
      expect(await zitate.alle(), stelle).toEqual([]);
      if (fertig) break;
      schritte = abbruch;
    }
    expect(schritte).toBeGreaterThanOrEqual(9);
  });

  it('Aufräumen lässt Zugehörigkeiten unlesbarer Bücher und bei leerem Buchspeicher alles stehen', async () => {
    for (const buchId of ['b1', 'kaputt', 'weg']) await listen.zuordnen({ listeId: 's', buchId });
    const get = buecher.get.bind(buecher);
    buecher.get = (id) => (id === 'kaputt' ? Promise.reject(new Error('ungültig')) : get(id));
    await verwaisteZugehoerigkeitenEntfernen(listen, new InMemoryBookRepository());
    expect(await listen.zugehoerigkeiten()).toHaveLength(3);
    await verwaisteZugehoerigkeitenEntfernen(listen, buecher);
    expect((await listen.zugehoerigkeiten()).map((z) => z.buchId)).toEqual(['b1', 'kaputt']);
  });

  it('lassen sich die Karten nicht lesen, wird nichts gelöscht', async () => {
    await mitBild('a');
    await listen.zuordnen({ listeId: 's', buchId: 'b1' });
    figuren.alleKarten = () => Promise.reject(new Error('Lesefehler'));
    await expect(loeschen('b1')).rejects.toThrow('Lesefehler');
    expect(await buecher.get('b1')).toBeDefined();
    expect(await listen.zugehoerigkeiten()).toHaveLength(1);
    expect(await figuren.bildListe()).toHaveLength(2);
  });
});

describe('Abgleich, Sichern, Aufräumen', () => {
  it('Lesefehler ändern nichts; der nächste Abgleich holt es nach', async () => {
    await mitBild('a');
    await listen.zuordnen({ listeId: 's', buchId: 'b1' });
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const speichern = vi.spyOn(figuren, 'speichernKarte');
    vi.spyOn(buecher, 'list').mockRejectedValueOnce(new Error('Lesefehler'));
    await abgleichen();
    expect(speichern).not.toHaveBeenCalled();
    await abgleichen();
    await abgleichen();
    expect(speichern).toHaveBeenCalledTimes(1);
    expect((await figuren.alleKarten())[0].sagaId).toBe('s');
    warnung.mockRestore();
  });

  it('Sichern: veraltete Zugehörigkeit überschreibt den Abgleich nicht; bei Fehlern bleiben keine neuen Bilder', async () => {
    const alt = await mitBild('a');
    await listen.zuordnen({ listeId: 's', buchId: 'b1' });
    await abgleichen();
    await karteSichern<Figur>(figuren, 'a', async () => ({ ...alt, name: 'Neu' }));
    expect((await figuren.alleKarten())[0]).toMatchObject({ name: 'Neu', sagaId: 's' });
    await expect(mitBild('b', { name: '' })).rejects.toThrow();
    expect(await figuren.bildListe()).toHaveLength(2);
  });

  it('Aufräumen löscht nur verwaiste Bilder und nichts, solange eine Karte unlesbar ist oder das Lesen scheitert', async () => {
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mitBild('a');
    await figuren.bildSpeichern(PNG);
    vi.spyOn(figuren, 'unlesbareKarten').mockResolvedValueOnce(['x']);
    await figurenBilderAufraeumen(figuren);
    vi.spyOn(figuren, 'alleKarten').mockRejectedValueOnce(new Error('Lesefehler'));
    await figurenBilderAufraeumen(figuren);
    expect(await figuren.bildListe()).toHaveLength(3);
    // Gleichzeitiges Sichern: das neue Bild ist nie verwaist.
    await Promise.all([mitBild('b'), figurenBilderAufraeumen(figuren)]);
    expect(await figuren.bildListe()).toHaveLength(4);
    warnung.mockRestore();
  });

  it('Figur löschen: Zitat behält den Namen als Text', async () => {
    await mitBild('a');
    await zitate.speichern({ id: 'q', buchId: 'b1', text: 'T', sprecher: 'A', figurId: 'a', angelegtAm: T });
    await karteLoeschen('a', figuren, zitate);
    expect(await zitate.alle()).toEqual([{ id: 'q', buchId: 'b1', text: 'T', sprecher: 'A', angelegtAm: T }]);
    expect([await figuren.alleKarten(), await figuren.bildListe()]).toEqual([[], []]);
  });
});
