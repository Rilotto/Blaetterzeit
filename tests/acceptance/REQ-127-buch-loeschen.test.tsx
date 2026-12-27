/**
 * Akzeptanztests REQ-127 – Buchdetails: „Buch löschen“ mit Rückfrage, vollständiges Entfernen.
 * Abgeleitet aus dem REQ-Text (Sprint 15, Paket A).
 * Schnittstellen laut Entwickler: [data-buch-loeschen] letztes Kind von [data-reiter-bereich="details"];
 * Fenster [data-rueckfrage-fenster="buch-loeschen"] mit [data-loeschen-text], Knöpfe
 * [data-buch-loeschen-bestaetigen|abbrechen], außen [data-rueckfrage-hintergrund]; Prop onGeloescht in BuchDetails.
 * „Neustart“: neue Ansicht auf denselben In-Memory-Repositories (Daten liegen nur dort).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import { ZURUECK_FRIST_MS } from '@/plattform/zurueckTaste';
import StartAnsicht from '@/start/StartAnsicht';
import {
  BILDBEREICHE,
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { rubrikFarbe } from '@/theme/farben';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-stil');
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const HEUTE = () => new Date(2026, 10, 30, 14, 5);
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, nachname: 'Autorin', status: 'ungelesen', seitenanzahl: 300, ...f });

async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 30));
  });
}
async function androidZurueck() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ZURUECK_FRIST_MS + 100));
  });
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 30));
  });
}
function textEls(text: string, root: ParentNode = document.body): HTMLElement[] {
  const k = [...root.querySelectorAll<HTMLElement>('*')].filter((e) => norm(e.textContent) === text);
  return k.filter((c) => !k.some((o) => o !== c && c.contains(o)));
}

interface Welt {
  repo: InMemoryBookRepository;
  bilder: InMemoryImageStore;
  listen: InMemoryListenRepository;
  zitate: InMemoryZitatRepository;
  profil: InMemoryProfilRepository;
}
async function welt(buecher: Buch[]): Promise<Welt> {
  const w = {
    repo: new InMemoryBookRepository(),
    bilder: new InMemoryImageStore(),
    listen: new InMemoryListenRepository(),
    zitate: new InMemoryZitatRepository(),
    profil: new InMemoryProfilRepository(),
  };
  for (const b of buecher) await w.repo.save(b);
  return w;
}

/** Reiter „Details“ der gezeigten Buchdetails öffnen und warten, bis „Buch löschen“ da ist. */
async function reiterDetails() {
  const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  if (q('[data-reiter="details"]', det)?.getAttribute('data-aktiv') !== 'true') {
    const r = within(det).queryByRole('tab', { name: 'Details' }) ?? within(det).getAllByRole('button', { name: 'Details' })[0];
    await tippe(r);
  }
  await vi.waitFor(() => expect(q('[data-reiter-bereich="details"] [data-buch-loeschen]')).not.toBeNull(), W);
  return det;
}
async function loeschenBestaetigen() {
  await tippe(q('[data-buch-loeschen]'));
  await vi.waitFor(() => expect(q('[data-rueckfrage-fenster="buch-loeschen"]')).not.toBeNull(), W);
  await tippe(q('[data-buch-loeschen-bestaetigen]'));
  await warte(80);
}
async function nurDetails(w: Welt, b: Buch, onZurueck = vi.fn(), onGeloescht?: () => void) {
  render(
    <BuchDetails
      buchId={b.id}
      buch={b}
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={w.listen}
      zitatRepository={w.zitate}
      jetzt={HEUTE}
      onZurueck={onZurueck}
      onGeloescht={onGeloescht}
    />,
  );
  return reiterDetails();
}
async function seiteBuecher(w: Welt) {
  render(
    <BuecherAnsicht
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={w.listen}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={HEUTE}
      coverSuche={{ suchen: vi.fn(() => new Promise<never>(() => {})) }}
    />,
  );
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  await warte(80);
}
async function startseite(w: Welt) {
  render(
    <StartAnsicht
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={w.listen}
      zitatRepository={w.zitate}
      profilRepository={w.profil}
      einstellungRepository={new InMemoryEinstellungRepository()}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={HEUTE}
    />,
  );
  await vi.waitFor(() => expect(q('[data-jahresziel-text]')).not.toBeNull(), W);
  await warte(60);
}

// ============================================================================= AK-1 bis AK-3
describe('REQ-127 Aufruf und Rückfrage', () => {
  it.each(['klassisch', 'fensterplatz'])('[REQ-127/AK-1] Stil „%s“: „Buch löschen“ ist das letzte Element im Reiter „Details“, Text ohne Knopfform, in Primär', async (stil) => {
    document.documentElement.setAttribute('data-stil', stil);
    const b = buch('Iron Flame');
    const w = await welt([b]);
    await nurDetails(w, b);
    const bereich = q('[data-reiter-bereich="details"]')!;
    const k = bereich.lastElementChild as HTMLElement;
    expect(k).toHaveAttribute('data-buch-loeschen');
    expect(norm(k.textContent)).toBe('Buch löschen');
    expect(k.style.color).toBe(rubrikFarbe('primaer'));
    // Text ohne Pille/Knopf: kein Hintergrund, kein Rahmen
    expect(['', 'none', 'transparent']).toContain(k.style.background || k.style.backgroundColor);
    expect(['', 'none', '0', '0px']).toContain(k.style.borderStyle || k.style.border.split(' ')[0] || '');
    // in beiden Stilen gleich: keine Stil-Rolle, über die Fensterplatz/Klassisch abweichende Regeln greifen
    expect(k.getAttribute('data-stil-rolle')).toBeNull();
  });

  it('[REQ-127/AK-1] „Buch löschen“ steht nicht in anderen Reitern', async () => {
    const b = buch('Iron Flame');
    const w = await welt([b]);
    const det = await nurDetails(w, b);
    const andere = within(det).queryAllByRole('tab').filter((t) => norm(t.textContent) !== 'Details');
    expect(andere.length).toBeGreaterThan(0);
    await tippe(andere[0]);
    await warte();
    expect(q('[data-buch-loeschen]')).toBeNull();
  });

  it('[REQ-127/AK-2] Antippen zeigt „‚Iron Flame‘ wirklich löschen? Das lässt sich nicht rückgängig machen.“ mit „Löschen“, „Abbrechen“', async () => {
    const b = buch('Iron Flame');
    const w = await welt([b]);
    await nurDetails(w, b);
    await tippe(q('[data-buch-loeschen]'));
    const f = q('[data-rueckfrage-fenster="buch-loeschen"]')!;
    expect(f).not.toBeNull();
    expect(norm(q('[data-loeschen-text]', f)?.textContent)).toBe('‚Iron Flame‘ wirklich löschen? Das lässt sich nicht rückgängig machen.');
    expect(qa('button', f).map((x) => norm(x.textContent))).toEqual(['Löschen', 'Abbrechen']);
    // Rückfrage allein löscht noch nichts
    expect(await w.repo.get(b.id)).toBeDefined();
  });

  const wege: [string, () => Promise<void>][] = [
    ['„Abbrechen“', () => tippe(q('[data-buch-loeschen-abbrechen]'))],
    ['Android-Zurück', androidZurueck],
    ['Antippen außerhalb', () => tippe(q('[data-rueckfrage-hintergrund]'))],
  ];
  it.each(wege)('[REQ-127/AK-3] %s: Fenster zu, Buchdetails sichtbar, Buch und Bilder vorhanden', async (_n, schliessen) => {
    const b = buch('Iron Flame');
    const w = await welt([b]);
    await w.bilder.put(b.id, 'cover', PNG);
    const onZurueck = vi.fn();
    await nurDetails(w, b, onZurueck);
    await tippe(q('[data-buch-loeschen]'));
    await schliessen();
    await warte(60);
    expect(q('[data-rueckfrage-fenster]')).toBeNull();
    expect(screen.getByRole('region', { name: 'Buchdetails' })).toBeInTheDocument();
    expect(await w.repo.get(b.id)).toBeDefined();
    expect(await w.bilder.get(b.id, 'cover')).toBe(PNG);
    expect(onZurueck).not.toHaveBeenCalled();
  });
});

// ============================================================================= AK-4
describe('REQ-127 Alles gelöscht', () => {
  it('[REQ-127/AK-4] B mit Cover, Rücken, Schnitt, Rezension, Zitat, in Liste/Saga/Sammlung: nach Löschen und Neustart alles von B weg, Listen bestehen', async () => {
    const b = buch('Buch B', { status: 'gelesen', rezension: 'Großartig', bewertung: 4 } as Partial<Buch>);
    const anderes = buch('Anderes Buch');
    const w = await welt([b, anderes]);
    for (const bereich of BILDBEREICHE) {
      await w.bilder.put(b.id, bereich, PNG);
      await w.bilder.put(anderes.id, bereich, PNG);
    }
    await w.zitate.speichern({ id: crypto.randomUUID(), buchId: b.id, text: 'Zitat aus B', angelegtAm: '2026-11-01T10:00:00.000Z' });
    await w.zitate.speichern({ id: crypto.randomUUID(), buchId: anderes.id, text: 'Zitat aus anderem', angelegtAm: '2026-11-01T10:00:00.000Z' });
    const L: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Liste L' };
    const S: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Saga S' };
    const M: Liste = { id: crypto.randomUUID(), art: 'sammlung', name: 'Sammlung M' };
    for (const l of [L, S, M]) {
      await w.listen.listeSpeichern(l);
      await w.listen.zuordnen({ listeId: l.id, buchId: b.id });
    }
    await w.listen.zuordnen({ listeId: S.id, buchId: anderes.id });

    const onZurueck = vi.fn();
    await nurDetails(w, b, onZurueck, onZurueck);
    await loeschenBestaetigen();
    expect(onZurueck).toHaveBeenCalledTimes(1);
    cleanup();

    // Speicherstand („Neustart“ liest nur aus diesen Repositories)
    expect(await w.repo.get(b.id)).toBeUndefined();
    expect((await w.repo.list()).map((x) => x.id)).toEqual([anderes.id]);
    for (const bereich of BILDBEREICHE) {
      expect(await w.bilder.get(b.id, bereich)).toBeUndefined();
      expect(await w.bilder.get(anderes.id, bereich)).toBe(PNG);
    }
    expect(await w.zitate.vonBuch(b.id)).toEqual([]);
    expect(await w.zitate.vonBuch(anderes.id)).toHaveLength(1);
    expect((await w.zitate.alle()).some((z) => z.buchId === b.id)).toBe(false);
    const zug = await w.listen.zugehoerigkeiten();
    expect(zug.some((z) => z.buchId === b.id)).toBe(false);
    expect(zug.filter((z) => z.buchId === anderes.id)).toHaveLength(1);
    expect((await w.listen.listen()).map((l) => l.name).sort()).toEqual(['Liste L', 'Saga S', 'Sammlung M']);

    // Nach Neustart: Seite „Bücher“ zeigt B nirgends, Saga S noch vorhanden
    await seiteBuecher(w);
    expect(textEls('Buch B')).toHaveLength(0);
    expect(textEls('Saga S').length).toBeGreaterThan(0);
    // geöffnete Saga S zeigt nur noch das andere Buch
    const r = screen.getByRole('region', { name: 'Sagas' });
    await tippe(textEls('Saga S', r)[0]);
    await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'Saga S' }).length).toBeGreaterThan(0), W);
    await warte(60);
    expect(textEls('Buch B')).toHaveLength(0);
    expect(textEls('Anderes Buch').length).toBeGreaterThan(0);
  });

  it('[REQ-127/AK-4] leer gewordene Liste bleibt bestehen', async () => {
    const b = buch('Einziges');
    const w = await welt([b]);
    const L: Liste = { id: crypto.randomUUID(), art: 'sammlung', name: 'Nur B' };
    await w.listen.listeSpeichern(L);
    await w.listen.zuordnen({ listeId: L.id, buchId: b.id });
    await nurDetails(w, b);
    await loeschenBestaetigen();
    expect(await w.listen.listen()).toEqual([expect.objectContaining({ id: L.id, name: 'Nur B' })]);
    expect(await w.listen.zugehoerigkeiten()).toEqual([]);
  });

  it('[REQ-127/AK-4] ausstehende Änderung in den Buchdetails holt das gelöschte Buch nicht zurück', async () => {
    const b = buch('Iron Flame');
    const w = await welt([b]);
    // langsames Speichern simulieren
    const save = w.repo.save.bind(w.repo);
    vi.spyOn(w.repo, 'save').mockImplementation(async (x: Buch) => {
      await new Promise((r) => setTimeout(r, 50));
      await save(x);
    });
    await nurDetails(w, b);
    await loeschenBestaetigen();
    await warte(150);
    expect(await w.repo.get(b.id)).toBeUndefined();
    expect(await w.repo.list()).toEqual([]);
  });
});

// ============================================================================= AK-5 / AK-6
const drei = () => [
  buch('Alpha', { status: 'gelesen', beendetAm: '2026-03-01' }),
  buch('Beta', { status: 'gelesen', beendetAm: '2026-05-01' }),
  buch('Buch B', { status: 'gelesen', beendetAm: '2026-07-01', format: 'print', unterformat: 'taschenbuch' }),
];
const regalTitel = () => qa('[data-start-jahresziel] [data-regal-buch]').map((x) => x.getAttribute('data-titel'));

describe('REQ-127 Zählungen und Rückweg', () => {
  it('[REQ-127/AK-5] Ziel 20, drei 2026 beendet: nach Löschen von B „2 von 20“, Regal und „Gelesene Bücher“ ohne B', async () => {
    const buecher = drei();
    const B = buecher[2];
    const w = await welt(buecher);
    await w.profil.jahreszielSpeichern(2026, 20);
    await startseite(w);
    expect(norm(q('[data-jahresziel-text]')?.textContent)).toMatch(/^3 von 20/);
    expect(regalTitel()).toContain('Buch B');
    await tippe(q(`[data-regal-buch="${B.id}"]`));
    const d = await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await tippe(q('[data-ansicht3d-bearbeiten]', d));
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(q('[data-startseite]')).not.toBeNull(), W);
    await vi.waitFor(() => expect(norm(q('[data-jahresziel-text]')?.textContent)).toMatch(/^2 von 20/), W);
    expect(regalTitel()).not.toContain('Buch B');
    expect(regalTitel()).toHaveLength(2);
    // Übersicht „Gelesene Bücher“
    await tippe(q('[data-jahresziel-text]'));
    await vi.waitFor(() => expect(q('[data-gelesen-uebersicht]')).not.toBeNull(), W);
    await warte(60);
    const titel = qa('[data-gelesen-uebersicht] [data-buecher] > li').map((li) => norm(q('[data-buchtitel]', li)?.textContent ?? li.textContent));
    expect(titel.length).toBe(2);
    expect(titel.some((t) => t.includes('Buch B'))).toBe(false);
  });

  it('[REQ-127/AK-6] aus der Übersicht „Alle Bücher“ geöffnet: danach „Alle Bücher“ ohne B', async () => {
    const w = await welt([buch('Alpha'), buch('Buch B')]);
    await seiteBuecher(w);
    await tippe(within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name: 'Alle' }));
    await vi.waitFor(() => expect(q('[data-uebersicht="alle"]')).not.toBeNull(), W);
    await warte(60);
    const ziel = qa('[data-uebersicht="alle"] [data-buchtitel]').find((t) => norm(t.textContent) === 'Buch B');
    await tippe(ziel);
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(q('[data-uebersicht="alle"]')).not.toBeNull(), W);
    await warte(60);
    expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
    const titel = qa('[data-uebersicht="alle"] [data-buchtitel]').map((t) => norm(t.textContent));
    expect(titel).toEqual(['Alpha']);
  });

  it('[REQ-127/AK-6] aus einer Liste geöffnet: danach die Liste ohne B (Liste besteht weiter)', async () => {
    const a = buch('Alpha');
    const B = buch('Buch B');
    const w = await welt([a, B]);
    const S: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Saga S' };
    await w.listen.listeSpeichern(S);
    await w.listen.zuordnen({ listeId: S.id, buchId: a.id });
    await w.listen.zuordnen({ listeId: S.id, buchId: B.id });
    await seiteBuecher(w);
    await tippe(textEls('Saga S', screen.getByRole('region', { name: 'Sagas' }))[0]);
    await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'Saga S' }).length).toBeGreaterThan(0), W);
    await warte(60);
    await tippe(textEls('Buch B')[0]);
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'Saga S' }).length).toBeGreaterThan(0), W);
    await warte(60);
    expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
    expect(textEls('Buch B')).toHaveLength(0);
    expect(textEls('Alpha').length).toBeGreaterThan(0);
  });

  it('[REQ-127/AK-6] Liste aus den eigenen Buchdetails geöffnet: nach Löschen die Liste ohne B; Zurück zeigt nie die Details des gelöschten Buches', async () => {
    const a = buch('Alpha');
    const B = buch('Buch B');
    const w = await welt([a, B]);
    const S: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Saga S' };
    await w.listen.listeSpeichern(S);
    await w.listen.zuordnen({ listeId: S.id, buchId: a.id });
    await w.listen.zuordnen({ listeId: S.id, buchId: B.id });
    const onZurueck = vi.fn();
    await nurDetails(w, B, onZurueck);
    await tippe(q('[data-listen-zeile="saga"]'));
    await warte(60);
    const ziel = textEls('Saga S').at(-1);
    if (!screen.queryAllByRole('heading', { name: 'Saga S' }).length) await tippe(ziel);
    await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'Saga S' }).length).toBeGreaterThan(0), W);
    await warte(60);
    await tippe(textEls('Buch B').at(-1));
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'Saga S' }).length).toBeGreaterThan(0), W);
    await warte(60);
    expect(textEls('Buch B')).toHaveLength(0);
    expect(await w.repo.get(B.id)).toBeUndefined();
    // Zurück aus der Liste: die äußeren Details des gelöschten Buches dürfen nicht stehen bleiben
    // (Liste → Listenübersicht → äußere Buchdetails)
    for (let i = 0; i < 3 && !onZurueck.mock.calls.length; i++) {
      const k = screen.queryAllByRole('button', { name: 'Zurück' })[0];
      if (!k) break;
      await tippe(k);
      await warte(120);
      // ruft die äußere Ansicht onZurueck/onGeloescht, schließt der Aufrufer sie (hier: Prüfung endet)
      if (onZurueck.mock.calls.length) break;
      const d = screen.queryByRole('region', { name: 'Buchdetails' });
      if (d) expect(norm(q('[data-buchdetails-titel]', d)?.textContent)).not.toBe('Buch B');
    }
    expect(onZurueck).toHaveBeenCalledTimes(1);
  });

  it('[REQ-127/AK-6] über Regal und „Bearbeiten“ der 3D-Ansicht: danach Startseite ohne B, keine 3D-Ansicht', async () => {
    const buecher = drei();
    const B = buecher[2];
    const w = await welt(buecher);
    await w.profil.jahreszielSpeichern(2026, 20);
    await startseite(w);
    await tippe(q(`[data-regal-buch="${B.id}"]`));
    const d = await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await tippe(q('[data-ansicht3d-bearbeiten]', d));
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(q('[data-startseite]')).not.toBeNull(), W);
    await warte(60);
    expect(screen.queryByRole('dialog', { name: '3D-Ansicht' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
    expect(q(`[data-regal-buch="${B.id}"]`)).toBeNull();
  });

  it('[REQ-127/AK-6] aus der Übersicht „Gelesen 2026“ geöffnet: danach diese Übersicht ohne B', async () => {
    const buecher = drei();
    const w = await welt(buecher);
    await w.profil.jahreszielSpeichern(2026, 20);
    await startseite(w);
    await tippe(q('[data-jahresziel-text]'));
    await vi.waitFor(() => expect(q('[data-gelesen-uebersicht]')).not.toBeNull(), W);
    await warte(60);
    const li = qa('[data-gelesen-uebersicht] [data-buecher] > li').find((x) => norm(x.textContent).includes('Buch B'));
    await tippe(q('[data-buchtitel]', li!) ?? li);
    await reiterDetails();
    await loeschenBestaetigen();
    await vi.waitFor(() => expect(q('[data-gelesen-uebersicht]')).not.toBeNull(), W);
    await warte(60);
    const titel = qa('[data-gelesen-uebersicht] [data-buecher] > li').map((x) => norm(x.textContent));
    expect(titel).toHaveLength(2);
    expect(titel.some((t) => t.includes('Buch B'))).toBe(false);
  });
});
