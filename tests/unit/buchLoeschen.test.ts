// „Buch löschen“ (REQ-127): vollständiges Entfernen über die Repository-Schnittstellen.
import { describe, expect, it } from 'vitest';
import { buchLoeschen, loeschenRueckfrage } from '@/buchdetails/buchLoeschen';
import { BILDBEREICHE, InMemoryListenRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';

describe('buchLoeschen (REQ-127)', () => {
  it('entfernt Buchdaten, alle Bilder, Zitate und Listen-Zugehörigkeiten; Listen und andere Bücher bleiben', async () => {
    const repository = new InMemoryBookRepository();
    const bildspeicher = new InMemoryImageStore();
    const listenRepository = new InMemoryListenRepository();
    const zitatRepository = new InMemoryZitatRepository();
    const B = crypto.randomUUID();
    const A = crypto.randomUUID();
    const L = crypto.randomUUID();
    await repository.save({ id: B, titel: 'Iron Flame', status: 'gelesen', rezension: 'Gut' });
    await repository.save({ id: A, titel: 'Anderes', status: 'ungelesen' });
    for (const bereich of BILDBEREICHE) await bildspeicher.put(B, bereich, 'data:image/png;base64,AA', { bild: 'data:image/png;base64,VV' });
    await bildspeicher.put(A, 'cover', 'data:image/png;base64,BB');
    await listenRepository.listeSpeichern({ id: L, name: 'Liste', art: 'sammlung' });
    await listenRepository.zuordnen({ listeId: L, buchId: B });
    await listenRepository.zuordnen({ listeId: L, buchId: A });
    await zitatRepository.speichern({ id: crypto.randomUUID(), buchId: B, text: 'Zitat', angelegtAm: '2026-01-01T00:00:00.000Z' });

    await buchLoeschen(B, { repository, bildspeicher, listenRepository, zitatRepository });

    expect(await repository.get(B)).toBeUndefined();
    expect(await repository.get(A)).toBeDefined();
    for (const bereich of BILDBEREICHE) {
      expect(await bildspeicher.get(B, bereich)).toBeUndefined();
      expect(await bildspeicher.getVorlage(B, bereich)).toBeUndefined();
    }
    expect(await bildspeicher.get(A, 'cover')).toBeDefined();
    expect(await zitatRepository.vonBuch(B)).toEqual([]);
    expect((await listenRepository.listen()).map((l) => l.id)).toEqual([L]);
    expect(await listenRepository.zugehoerigkeiten()).toEqual([{ listeId: L, buchId: A }]);
  });

  it('Rückfragetext', () => {
    expect(loeschenRueckfrage('Iron Flame')).toBe('‚Iron Flame‘ wirklich löschen? Das lässt sich nicht rückgängig machen.');
  });
});
