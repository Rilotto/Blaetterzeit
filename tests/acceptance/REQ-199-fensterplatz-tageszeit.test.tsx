/** Akzeptanztests REQ-199 – Himmel und Farben nach der Tageszeit, wahlweise fest. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { oeffneDesign, q, qa, starte, tippe, um, variable, W, wurzel, zu } from './fensterplatzHilfen';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const zeigt = (zeit: string) => vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-tageszeit', zeit), W);

describe('REQ-199 Tageszeit', () => {
  it.each([
    [7, 30, 'morgen'], [14, 5, 'tag'], [18, 24, 'abend'], [22, 40, 'nacht'],
    // Grenzen wie beim Gruß (REQ-101)
    [4, 59, 'nacht'], [5, 0, 'morgen'], [9, 59, 'morgen'], [10, 0, 'tag'], [16, 59, 'tag'], [17, 0, 'abend'], [20, 59, 'abend'], [21, 0, 'nacht'],
  ])('[REQ-199/AK-1] „Auto“ um %i:%i zeigt %s', async (h, m, zeit) => {
    await starte({ stil: 'fensterplatz' }, () => um(h, m));
    await zeigt(zeit);
  });

  it('[REQ-199/AK-2] wechselt ohne Neustart, auch der Hintergrund', async () => {
    let jetzt = um(16, 59);
    await starte({ stil: 'fensterplatz' }, () => jetzt);
    await zeigt('tag');
    const vorher = variable('--bz-farbe-hintergrund');
    jetzt = um(17, 0);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await zeigt('abend');
    expect(variable('--bz-farbe-hintergrund')).not.toBe(vorher);
  });

  it('[REQ-199/AK-3] „Abend“ gilt sofort und nach einem Neustart, der Gruß folgt der Uhr', async () => {
    const { repo, unmount } = await starte({ stil: 'fensterplatz' }, () => um(14, 5));
    await oeffneDesign('farben');
    expect(qa('[data-fensterzeit]').map((e) => e.textContent)).toEqual(['Auto', 'Morgen', 'Tag', 'Abend', 'Nacht']);
    expect(q('[data-fensterzeit="auto"]')).toHaveAttribute('data-aktiv', 'true');
    await tippe(q('[data-fensterzeit="abend"]'));
    await zeigt('abend');
    unmount();
    await starte({}, () => um(14, 5), repo);
    await zeigt('abend');
    await zu('Start');
    await vi.waitFor(() => expect(q('[data-start-gruss]')).toHaveTextContent('Hallo'), W);
  });

  it('[REQ-199/AK-4] in „Klassisch“ fehlt die Wahl', async () => {
    await starte({ stil: 'klassisch', fensterplatzZeit: 'nacht' });
    await oeffneDesign('farben');
    expect(q('[data-fensterzeiten]')).toBeNull();
    expect(wurzel()).not.toHaveAttribute('data-tageszeit');
  });
});
