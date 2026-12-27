/** Akzeptanztests REQ-198 – Stil „Fensterplatz“ mit Fensterszenen auf den Hauptseiten. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waendeFuer, wandEintragFuer } from '@/bibliothek/aussehen';
import { LESEND, oeffneDesign, q, qa, starte, tippe, W, wurzel, zu } from './fensterplatzHilfen';

vi.mock('@/buecher/demodaten', () => ({
  demoBuecher: [
    { id: '19800000-0000-4000-8000-000000000001', titel: 'Momo', vorname: 'Michael', nachname: 'Ende', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 120 },
    { id: '19800000-0000-4000-8000-000000000002', titel: 'Krabat', vorname: 'Otfried', nachname: 'Preußler', status: 'ungelesen' },
  ],
}));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('REQ-198 Stil „Fensterplatz“', () => {
  it('[REQ-198/AK-1] steht als dritter Stil in der Liste, gilt sofort und nach einem Neustart', async () => {
    const { repo, unmount } = await starte();
    await oeffneDesign('stil');
    expect(qa('button[data-stil-zeile] [data-stil-name]').map((e) => e.textContent)).toEqual(['Klassisch', 'Feuilleton', 'Fensterplatz']);
    await tippe(q('[data-stil-zeile="fensterplatz"]'));
    expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz');
    expect(q('[data-stil-zeile="fensterplatz"] [data-haken]')).not.toBeNull();
    unmount();
    await starte({}, undefined, repo);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz'), W);
  });

  it('[REQ-198/AK-2] Startseite: Fenster mit Datum, Uhrzeit, Gruß und dem gelesenen Buch; „Weiterlesen“ öffnet das Menü', async () => {
    await starte({ stil: 'fensterplatz' });
    await vi.waitFor(() => expect(q('[data-start-fenster] [data-buch-im-fenster]')).not.toBeNull(), W);
    const fenster = q('[data-start-fenster]')!;
    expect(fenster.querySelector('[data-start-tag]')).toHaveTextContent('Sonntag, 27. Dezember');
    expect(fenster.querySelector('[data-start-uhrzeit]')).toHaveTextContent('18:24');
    await vi.waitFor(() => expect(fenster.querySelector('[data-start-gruss]')).toHaveTextContent('Guten Abend'), W);
    const karte = q(`[data-start-lesekarte="${LESEND}"]`)!;
    expect(karte).toHaveTextContent('Momo');
    expect(qa(`[data-start-lesekarte="${LESEND}"]`)).toHaveLength(1);
    await tippe(q('[data-start-weiterlesen]'));
    expect(q('[data-blatt-unten]')).not.toBeNull();
  });

  it('[REQ-198/AK-2] das Buch im Fenster öffnet die Buchdetails', async () => {
    await starte({ stil: 'fensterplatz' });
    await vi.waitFor(() => expect(q('[data-buch-im-fenster] button')).not.toBeNull(), W);
    await tippe(q('[data-buch-im-fenster] button'));
    await vi.waitFor(() => expect(q('[data-startseite]')).toBeNull(), W);
  });

  it('[REQ-198/AK-2] ist „Gerade am Lesen“ ausgeblendet, steht kein Buch im Fenster', async () => {
    await starte({ stil: 'fensterplatz', startAusgeblendet: '["lesen"]' });
    await vi.waitFor(() => expect(q('[data-start-abschnitt="woche"]')).not.toBeNull(), W);
    expect(q('[data-start-fenster]')).not.toBeNull();
    expect(q('[data-buch-im-fenster]')).toBeNull();
  });

  it('[REQ-198/AK-3] „Bücher“ zeigt Fensterbänke, „Profil“ das Haus', async () => {
    await starte({ stil: 'fensterplatz' });
    await zu('Bücher');
    await vi.waitFor(() => expect(qa('[data-fensterbank]').length).toBeGreaterThanOrEqual(3), W);
    expect(q('[data-abschnitt="noch-zu-lesen"] [data-fensterbank]')).toHaveTextContent('Krabat');
    await zu('Profil');
    expect(q('[data-profil-haus] [data-profil-haus-name]')).toHaveTextContent('Profil');
  });

  it('[REQ-198/AK-4] „Fensterhimmel“ steht nur in diesem Stil zur Wahl und erscheint sonst als „Helles Holz“', () => {
    expect(waendeFuer(true).map((w) => w.name)).toEqual(['Helles Holz', 'Fensterhimmel', 'Eigenes Bild']);
    expect(waendeFuer(false).map((w) => w.name)).toEqual(['Helles Holz', 'Eigenes Bild']);
    expect(wandEintragFuer('fensterhimmel', true).name).toBe('Fensterhimmel');
    expect(wandEintragFuer('fensterhimmel', false).name).toBe('Helles Holz');
    expect(wandEintragFuer('helles-holz', true).name).toBe('Helles Holz');
  });

  it('[REQ-198/AK-5] „Klassisch“ zeigt auf keiner Hauptseite eine Fensterszene', async () => {
    await starte({ stil: 'klassisch' });
    await vi.waitFor(() => expect(q('[data-start-abschnitt="woche"]')).not.toBeNull(), W);
    const szenen = '[data-start-fenster], [data-fensterbank], [data-profil-haus], [data-himmelwand], [data-fenstertage], [data-stadt], [data-serienkerze]';
    for (const seite of ['Start', 'Bücher', 'Bibliothek', 'Statistik', 'Profil']) {
      await zu(seite);
      expect(q(szenen), seite).toBeNull();
    }
  });
});
