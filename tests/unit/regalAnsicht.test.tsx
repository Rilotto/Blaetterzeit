import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
  type ImageStore,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import ProfilAnsicht from '@/views/ProfilAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => cleanup());

const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const buch = (f: Partial<Buch>): Buch => ({ id: crypto.randomUUID(), titel: 'T', status: 'gelesen', ...f });
const warte = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
const qa = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const jetzt = () => new Date(2026, 10, 30, 14, 5);

async function start(o: { buecher?: Buch[]; ziel?: number; variante?: string } = {}) {
  const repo = new InMemoryBookRepository();
  for (const b of o.buecher ?? []) await repo.save(b);
  const profil = new InMemoryProfilRepository();
  if (o.ziel) await profil.jahreszielSpeichern(2026, o.ziel);
  const einstellungen = new InMemoryEinstellungRepository();
  if (o.variante) await einstellungen.speichern('regalBuecherziel', o.variante);
  render(
    <StartAnsicht
      repository={repo}
      bildspeicher={bilder}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      profilRepository={profil}
      einstellungRepository={einstellungen}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={jetzt}
    />,
  );
  await warte();
  return { repo, profil, einstellungen };
}

const zeta = buch({ titel: 'Zeta', beendetAm: '2026-06-05', format: 'print', unterformat: 'hardcover' });
const beta = buch({ titel: 'Beta', beendetAm: '2026-06-05', format: 'ebook' });
const alpha = buch({ titel: 'Alpha', beendetAm: '2026-03-01', format: 'hoerbuch' });
const alt = buch({ titel: 'Alt', beendetAm: '2025-12-28' });
const offen = buch({ titel: 'Offen', status: 'am_lesen' });

describe('Jahresziel-Kachel mit Regal (REQ-104, REQ-124)', () => {
  it('Titel, Linie und Regal mit den beendeten Büchern, neuestes links, Variante Schlicht', async () => {
    await start({ buecher: [zeta, beta, alpha, alt, offen], ziel: 20 });
    expect(q('[data-jahresziel-text]')!.textContent).toBe('3 von 20 Büchern in 2026');
    expect(q('[data-jahresziel-linie]')!.getAttribute('data-anteil')).toBe('0.15');
    expect(q('[data-regal]')!.getAttribute('data-variante')).toBe('schlicht');
    expect(qa('[data-regal-buch]').map((e) => e.getAttribute('data-titel'))).toEqual(['Beta', 'Zeta', 'Alpha']);
    expect(qa('[data-regal-winkel="schlicht"]')).toHaveLength(2);
  });

  it('ohne Ziel und ohne Buch kein Regal; mit Ziel leeres Brett mit Hinweis', async () => {
    await start();
    expect(q('[data-regal]')).toBeNull();
    expect(q('[data-jahresziel-linie]')).toBeNull();
    cleanup();
    await start({ ziel: 20 });
    expect(q('[data-regal-hinweis]')!.textContent).toBe('Dein erstes Buch 2026 wartet');
    expect(qa('[data-regal-buch]')).toHaveLength(0);
  });

  it('Antippen des Regals außerhalb eines Buches öffnet nichts; Hörbuch öffnet die Buchdetails', async () => {
    await start({ buecher: [alpha], ziel: 20 });
    await tippe(q('[data-regal-brett]')!);
    expect(q('[data-gelesen-uebersicht]')).toBeNull();
    expect(q('[data-startseite]')).not.toBeNull();
    await tippe(q(`[data-regal-buch="${alpha.id}"]`)!);
    expect(q('[data-startseite]')).toBeNull();
  });

  it('Variante folgt der gespeicherten Wahl', async () => {
    await start({ buecher: [zeta], variante: 'filigran' });
    expect(q('[data-regal]')!.getAttribute('data-variante')).toBe('filigran');
    expect(qa('[data-regal-zierkugel]')).toHaveLength(2);
  });
});

describe('Übersicht „Gelesen <Jahr>“ (REQ-123)', () => {
  it('öffnet mit Ziel, sortiert, schaltet A–Z, zeigt Datum, setzt beim erneuten Öffnen zurück', async () => {
    await start({ buecher: [zeta, beta, alpha, alt, offen], ziel: 20 });
    await tippe(q('[data-start-jahresziel]')!);
    expect(q('[data-gelesen-titel]')!.textContent).toBe('Gelesen 2026');
    expect(q('[data-buecherzahl]')!.textContent).toBe('3 Bücher');
    const reihe = () => qa('[data-buecher] [data-buchtitel]').map((e) => e.textContent);
    expect(reihe()).toEqual(['Beta', 'Zeta', 'Alpha']);
    expect(qa('[data-beendet-am]')).toHaveLength(3);
    await tippe(q('[data-sortierknopf]')!);
    expect(reihe()).toEqual(['Alpha', 'Beta', 'Zeta']);
    expect(q('[data-liste-neu]')).toBeNull();
    expect(q('[data-filter]')).toBeNull();
    expect(q('[data-liste-stift]')).toBeNull();
    await tippe(q('button[aria-label="Zurück"]')!);
    expect(q('[data-startseite]')).not.toBeNull();
    await tippe(q('[data-start-jahresziel]')!);
    expect(reihe()).toEqual(['Beta', 'Zeta', 'Alpha']);
  });
});

describe('Profil: Jahresziel und Regalbretter (REQ-121, REQ-125)', () => {
  async function profil() {
    const p = new InMemoryProfilRepository();
    const e = new InMemoryEinstellungRepository();
    render(<ProfilAnsicht profilRepository={p} repository={new InMemoryBookRepository()} einstellungRepository={e} jetzt={jetzt} />);
    await warte();
    return { p, e };
  }

  it('Zeile „Jahresziel 2026“: festlegen und wieder leeren', async () => {
    const { p } = await profil();
    const zeile = () => q('[data-profil-bibliothek-zeile="jahresziel"]')!;
    expect(zeile().textContent).toBe('Jahresziel 2026Nicht festgelegt ›');
    await tippe(zeile());
    const feld = () => q<HTMLInputElement>('[data-blatt-feld="jahresziel"]')!;
    await act(async () => void fireEvent.change(feld(), { target: { value: '20' } }));
    await tippe(q('[data-blatt-sichern="jahresziel"]')!);
    expect(zeile().textContent).toBe('Jahresziel 202620 Bücher ›');
    expect(await p.jahreszielLesen(2026)).toBe(20);
    await tippe(zeile());
    expect(feld().value).toBe('20');
    await act(async () => void fireEvent.change(feld(), { target: { value: '' } }));
    await tippe(q('[data-blatt-sichern="jahresziel"]')!);
    expect(zeile().textContent).toBe('Jahresziel 2026Nicht festgelegt ›');
  });

  it('Zeile „Regalbretter“ zwischen Design und Logo; Wahl „Filigran“ wird gespeichert', async () => {
    const { e } = await profil();
    expect(qa('[data-profil-zeile]').map((z) => z.getAttribute('data-profil-zeile'))).toEqual(['design', 'hintergrundbild', 'regalbretter', 'charakterkarten', 'buchschatten', 'deine-startseite', 'logo', 'autorennamen', 'versionsinfo']);
    await tippe(q('[data-profil-zeile="regalbretter"]')!);
    expect(q('[data-regalbretter-titel]')!.textContent).toBe('Regalbretter');
    expect(q('[data-regalbretter-zeile="buecherziel"]')!.textContent).toBe('BücherzielSchlicht ›');
    expect(q('[data-regalbretter-zeile="bibliothek"]')!.textContent).toBe('BibliothekHelles Holz · Schlicht ›');
    await tippe(q('[data-regalbretter-zeile="bibliothek"]')!);
    expect(q('[data-standard-aussehen]')).not.toBeNull();
    expect(q('[data-fenster-buecherziel]')).toBeNull();
    expect(qa('[data-standard-wand]').map((z) => z.getAttribute('data-standard-wand'))).toEqual(['helles-holz']);
    await tippe(q('[data-standard-brett="filigran"]')!);
    expect(q('[data-standard-brett="filigran"]')!.getAttribute('data-aktiv')).toBe('true');
    expect(await e.lesen('bibliothekStandardBrett')).toBe('filigran');
    await tippe(q('[data-regalbretter-zurueck] button')!);
    expect(q('[data-regalbretter-zeile="bibliothek"]')!.textContent).toBe('BibliothekHelles Holz · Filigran ›');
    expect(q('[data-regalbretter-zeile="buecherziel"]')!.textContent).toBe('BücherzielSchlicht ›');
    await tippe(q('[data-regalbretter-zeile="buecherziel"]')!);
    expect(qa('[data-regal-variante]').map((z) => z.getAttribute('data-regal-variante'))).toEqual(['schlicht', 'filigran', 'ohne']);
    expect(qa('[data-regal-vorschau]')).toHaveLength(3);
    // „Ohne Halterung“ (REQ-153): Vorschau ohne Winkel.
    expect(q('[data-regal-vorschau="ohne"] [data-regal-winkel]')).toBeNull();
    expect(q('[data-regal-vorschau="schlicht"] [data-regal-winkel]')).not.toBeNull();
    expect(q('[data-regal-variante="schlicht"]')!.getAttribute('data-aktiv')).toBe('true');
    await tippe(q('[data-regal-variante="filigran"]')!);
    expect(q('[data-regal-variante="filigran"]')!.getAttribute('data-aktiv')).toBe('true');
    expect(await e.lesen('regalBuecherziel')).toBe('filigran');
    await tippe(q('[data-buecherziel-zurueck] button')!);
    expect(q('[data-regalbretter-zeile="buecherziel"]')!.textContent).toBe('BücherzielFiligran ›');
    await tippe(q('[data-regalbretter-schliessen]')!);
    expect(q('[data-fenster-regalbretter]')).toBeNull();
  });
});
