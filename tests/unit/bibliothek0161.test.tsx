import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BibliothekRegal from '@/bibliothek/BibliothekRegal';
import { alleAngehakt, alleDrin, alleRaus, alleUmschaltenText } from '@/bibliothek/auswahl';
import { autorAufteilen } from '@/domain/autor';
import type { Buch } from '@/domain/buch';
import type { Regal } from '@/domain/regal';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryRegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { bibliothekFesteFarbe } from '@/theme';

// Nacharbeit 0.16.1, Paket A: Kopfschrift (REQ-151), „Alle drin“/„Alle raus“ (REQ-152), „Ohne Halterung“ (REQ-153),
// Werkzeugleiste als Karte (REQ-154), sicherer Bereich unten (REQ-131, AK-10).

const buch = (titel: string, autor?: string): Buch => ({ id: crypto.randomUUID(), titel, ...autorAufteilen(autor), status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
const q = (s: string) => document.querySelector<HTMLElement>(s);
const alle = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 15));
  });
}

beforeEach(() => vi.stubGlobal('innerWidth', 412));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function starte(inListe: Buch[], weitere: Buch[] = [], einstellungen: Partial<Regal['einstellungen']> = {}) {
  const repo = new InMemoryBookRepository();
  const listen = new InMemoryListenRepository();
  const regale = new InMemoryRegalRepository();
  const liste = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Zuhause' };
  await listen.listeSpeichern(liste);
  const bretter = [1, 2].map(() => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
  for (const b of [...inListe, ...weitere]) await repo.save(b);
  for (const b of inListe) await listen.zuordnen({ listeId: liste.id, buchId: b.id });
  await regale.regalSpeichern({ listeId: liste.id, einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'schlicht', ...einstellungen }, bretter, objekte: [] });
  const ui = () =>
    render(
      <BibliothekRegal
        repository={repo}
        listenRepository={listen}
        regalRepository={regale}
        bildspeicher={new InMemoryImageStore()}
        einstellungRepository={new InMemoryEinstellungRepository()}
        bildquelle={{ galerie: async () => null, kamera: async () => null } as never}
      />,
    );
  ui();
  await warte(50);
  return { regale, liste, ui };
}

describe('„Alle drin“ / „Alle raus“ (REQ-152), Logik', () => {
  it('schaltet nur die angezeigten Bücher um', () => {
    const inListe = new Set(['a', 'b']);
    const leer = new Set<string>();
    expect(alleAngehakt(['a', 'b', 'c'], inListe, leer)).toBe(false);
    const drin = alleDrin(['a', 'b', 'c'], inListe, leer);
    expect([...drin]).toEqual(['c']);
    expect(alleAngehakt(['a', 'b', 'c'], inListe, drin)).toBe(true);
    const raus = alleRaus(['a', 'b', 'c'], inListe, drin);
    expect([...raus].sort()).toEqual(['a', 'b']);
    expect(alleAngehakt(['a', 'b', 'c'], inListe, raus)).toBe(false);
    // Nur angezeigte: „c“ bleibt angehakt.
    expect([...alleRaus(['a'], inListe, drin)].sort()).toEqual(['a', 'c']);
    expect(alleAngehakt([], inListe, leer)).toBe(false);
    expect(alleUmschaltenText(true)).toBe('Alle raus');
    expect(alleUmschaltenText(false)).toBe('Alle drin');
  });
});

describe('Bücherauswahl (REQ-152, REQ-154, REQ-131 AK-10)', () => {
  it('Umschalter, Änderungen, leere Suche, sicherer Bereich unten', async () => {
    const alpha = buch('Alpha');
    const beta = buch('Beta');
    const gamma = buch('Gamma', 'Rebecca Yarros');
    await starte([alpha, beta], [gamma]);
    await tippe(q('[data-kopf-plus]'));
    const knopf = () => q('[data-alle-umschalten]');
    expect(knopf()).toHaveTextContent('Alle drin');
    expect(knopf()).toHaveAttribute('data-alle-umschalten', 'drin');
    await tippe(knopf());
    expect(knopf()).toHaveTextContent('Alle raus');
    await tippe(knopf());
    expect(knopf()).toHaveTextContent('Alle drin');
    expect(q('[data-buecherauswahl-aenderungen]')).toHaveTextContent('2 Änderungen');
    await act(async () => {
      fireEvent.change(q('[data-buecherauswahl-suche]')!, { target: { value: 'gibtsnicht' } });
    });
    expect(knopf()).toBeDisabled();
    expect(knopf()).toHaveTextContent('Alle drin');
    expect(q('[data-buecherauswahl-fenster]')!.getAttribute('style')).toContain('safe-area-inset-bottom');
  });
});

describe('Werkzeugleiste (REQ-154)', () => {
  it('Karte mit „+ Bücher hinzufügen“ und beschrifteten Werkzeugen; aktives Werkzeug hervorgehoben', async () => {
    await starte([]);
    await tippe(q('[data-kopf-zauberstab]'));
    const leiste = q('[data-werkzeugleiste]')!;
    expect(leiste.style.boxShadow).not.toBe('');
    expect(q('[data-buecher-hinzufuegen]')).toHaveTextContent('+ Bücher hinzufügen');
    expect(alle('[data-werkzeug-beschriftung]').map((e) => e.textContent)).toEqual(['Verschieben', 'Einräumen', 'Deko', 'Aussehen', 'Bretter']);
    expect(q('[data-werkzeug="hand"] [data-sekundaer-pille]')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
    expect(q('[data-editor-tipp]')).toHaveAttribute('data-ghost-karte');
    await tippe(q('[data-werkzeug="bretter"]'));
    expect(q('[data-werkzeug="bretter"] [data-sekundaer-pille]')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
    expect(q('[data-werkzeug="hand"] [data-sekundaer-pille]')).toHaveAttribute('data-sekundaer-pille', 'inaktiv');
    await tippe(q('[data-buecher-hinzufuegen]'));
    expect(q('[data-buecherauswahl]')).not.toBeNull();
  });
});

describe('Kopfschrift (REQ-151)', () => {
  it('Standard „Dunkel“; „Hell“ wirkt nach „Sichern“, wird mit „Fertig“ gespeichert; „✕“ in „Aussehen“ verwirft', async () => {
    const w = await starte([]);
    // Farbwert so normiert, wie jsdom ihn in style.color ablegt.
    const probe = document.createElement('div');
    probe.style.color = bibliothekFesteFarbe('kopfschriftHell');
    const hell = probe.style.color;
    expect(q('[data-regal-kopf]')).toHaveAttribute('data-kopfschrift', 'dunkel');
    await tippe(q('[data-kopf-zauberstab]'));
    await tippe(q('[data-werkzeug="palette"]'));
    expect(alle('[data-kopfschrift-option]').map((e) => e.textContent)).toEqual(['Dunkel', 'Hell']);
    expect(q('[data-kopfschrift-option="dunkel"]')).toHaveAttribute('aria-checked', 'true');
    await tippe(q('[data-kopfschrift-option="hell"]'));
    await tippe(q('[data-aussehen-verwerfen]'));
    expect(q('[data-regal-kopf]')).toHaveAttribute('data-kopfschrift', 'dunkel');
    await tippe(q('[data-werkzeug="palette"]'));
    await tippe(q('[data-kopfschrift-option="hell"]'));
    await tippe(q('[data-aussehen-sichern]'));
    expect(q('[data-regal-kopf]')).toHaveAttribute('data-kopfschrift', 'hell');
    expect(q('[data-editor-fertig]')!.style.color).toBe(hell);
    expect(q('[data-editor-abbrechen]')!.style.color).toBe(hell);
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    expect((await w.regale.regal(w.liste.id))!.einstellungen.kopfschrift).toBe('hell');
    for (const s of ['[data-regal-titel]', '[data-regal-anzahl]', '[data-regal-pfeil]', '[data-kopf-lupe]', '[data-kopf-plus]', '[data-kopf-zauberstab]']) expect(q(s)!.style.color).toBe(hell);
  });
});

describe('Brett „Ohne Halterung“ (REQ-153)', () => {
  it('Bretter ohne Wandwinkel', async () => {
    await starte([], [], { brett: 'ohne' });
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-variante', 'ohne');
    expect(q('[data-regal-winkel]')).toBeNull();
  });
});
