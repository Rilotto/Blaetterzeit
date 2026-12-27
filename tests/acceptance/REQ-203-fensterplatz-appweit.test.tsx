/** Akzeptanztests REQ-203 – „Fensterplatz“ auf Unterseiten, in Blättern und Menüs. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stilRegeln } from '@/theme';
import { LESEND, q, qa, starte, tippe, W, zu } from './fensterplatzHilfen';

vi.mock('@/buecher/demodaten', () => ({
  demoBuecher: [
    { id: '19800000-0000-4000-8000-000000000001', titel: 'Momo', vorname: 'Michael', nachname: 'Ende', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 120, sitzungen: [{ zeitpunkt: '2026-12-23T09:00:00.000Z', seite: 40 }, { zeitpunkt: '2026-12-24T09:00:00.000Z', seite: 120 }] },
    { id: '19800000-0000-4000-8000-000000000002', titel: 'Krabat', vorname: 'Otfried', nachname: 'Preußler', status: 'ungelesen' },
  ],
}));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const alleBuecher = async () => {
  await zu('Bücher');
  await tippe(q('[data-filter="alle"]'));
  await vi.waitFor(() => expect(qa('[data-rastereintrag]')).toHaveLength(2), W);
};
const buchOeffnen = async () => {
  await tippe(q(`[data-rastereintrag="${LESEND}"]`));
  await vi.waitFor(() => expect(q('[data-buchdarstellung]')).not.toBeNull(), W);
};
const bingoOeffnen = async () => {
  await zu('Start');
  await vi.waitFor(() => expect(q('[data-start-abschnitt="bingo"] button')).not.toBeNull(), W);
  await tippe(q('[data-start-abschnitt="bingo"] button'));
  await vi.waitFor(() => expect(q('[data-bingo-seite]')).not.toBeNull(), W);
};

describe('REQ-203 „Fensterplatz“ durchgängig', () => {
  it('[REQ-203/AK-1] Buchdetails: Buch vor dem Himmel, Seitenanzeige darunter, Kerze bei „Längste Serie“', async () => {
    await starte({ stil: 'fensterplatz' });
    await alleBuecher();
    await buchOeffnen();
    const kopf = q('[data-himmelskopf]')!;
    expect(kopf.querySelector('[data-buchdarstellung]')).not.toBeNull();
    expect(kopf.querySelector('[aria-label="Zurück"]')).not.toBeNull();
    expect(kopf.querySelector('[data-seitenanzeige]')).toBeNull();
    expect(q('[data-seitenanzeige]')).not.toBeNull();
    expect(q('[data-statistik] [data-serienkerze]')).not.toBeNull();
    expect(q('[data-statistik]')).toHaveTextContent(/2\s*Längste Serie/);
  });

  it('[REQ-203/AK-2] jedes Cover steht auf einem Brett', async () => {
    await starte({ stil: 'fensterplatz' });
    await alleBuecher();
    expect(qa('[data-rastereintrag] [data-regalbrett]')).toHaveLength(2);
  });

  it('[REQ-203/AK-2] leere Listenübersicht mit Himmel im Kopf und leerem Fenster', async () => {
    await starte({ stil: 'fensterplatz' });
    await zu('Bücher');
    await vi.waitFor(() => expect(q('[data-abschnitt="sagas"] [data-alle-ansehen]')).not.toBeNull(), W);
    await tippe(q('[data-abschnitt="sagas"] [data-alle-ansehen]'));
    await vi.waitFor(() => expect(q('[data-listenuebersicht="saga"]')).not.toBeNull(), W);
    expect(q('[data-himmelskopf]')).toHaveTextContent('Sagas');
    expect(q('[data-leeres-fenster]')).not.toBeNull();
  });

  it('[REQ-203/AK-3] Bingo: Titel vor dem Himmel, Spielfeld darunter', async () => {
    await starte({ stil: 'fensterplatz' });
    await bingoOeffnen();
    expect(q('[data-himmelskopf] [data-bingo-titel]')).not.toBeNull();
    expect(qa('[data-himmelskopf] [data-bingo-feld]')).toHaveLength(0);
    expect(qa('[data-bingo-feld]').length).toBeGreaterThan(0);
  });

  it('[REQ-203/AK-4] Holzkante der Blätter und deckende Menüs nur in „Fensterplatz“', () => {
    const regeln = stilRegeln();
    const zeilen = regeln.split('}').filter((r) => r.includes('--bz-fenster-holz') && r.includes('blatt'));
    expect(zeilen.length).toBeGreaterThan(0);
    for (const z of zeilen) expect(z).toContain('[data-stil="fensterplatz"]');
    expect(regeln).toMatch(/\[data-stil="fensterplatz"\] \[role="menu"\]/);
  });

  it('[REQ-203/AK-5] „Klassisch“ zeigt auf den Unterseiten keine Szenen', async () => {
    await starte({ stil: 'klassisch' });
    const szenen = '[data-himmelskopf], [data-regalbrett], [data-leeres-fenster], [data-serienkerze]';
    await alleBuecher();
    expect(q(szenen)).toBeNull();
    await buchOeffnen();
    expect(q(szenen)).toBeNull();
    await bingoOeffnen();
    expect(q(szenen)).toBeNull();
  });
});
