/** Akzeptanztests REQ-202 – Fraunces und Work Sans als Vorschlag, eigene Wahl bleibt. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { oeffneDesign, q, starte, tippe, W, wurzel } from './fensterplatzHilfen';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const schriften = () => [wurzel().dataset.schriftUeberschrift, wurzel().dataset.schriftText];

describe('REQ-202 Schriften', () => {
  it('[REQ-202/AK-1] ohne eigene Wahl Fraunces und Work Sans, zurück in „Klassisch“ die Systemschrift', async () => {
    await starte();
    expect(schriften()).toEqual(['system', 'system']);
    await oeffneDesign('stil');
    await tippe(q('[data-stil-zeile="fensterplatz"]'));
    expect(schriften()).toEqual(['fraunces', 'worksans']);
    await tippe(q('[data-stil-zeile="klassisch"]'));
    expect(schriften()).toEqual(['system', 'system']);
  });

  it('[REQ-202/AK-2] eine eigene Wahl bleibt, je Bereich getrennt', async () => {
    await starte({ stil: 'fensterplatz', schriftUeberschrift: 'ebgaramond' });
    await vi.waitFor(() => expect(schriften()).toEqual(['ebgaramond', 'worksans']), W);
    await oeffneDesign('schriftart');
    await tippe(q('[data-design-schriftbereich="text"]'));
    await tippe(q('[data-schrift-zeile="system"]'));
    expect(schriften()).toEqual(['ebgaramond', 'system']);
  });

  it('[REQ-202/AK-2] die Wahl „Fraunces“ aus 0.16.x bleibt für beide Bereiche', async () => {
    await starte({ stil: 'fensterplatz', schrift: 'fraunces' });
    await vi.waitFor(() => expect(schriften()).toEqual(['fraunces', 'fraunces']), W);
  });
});
