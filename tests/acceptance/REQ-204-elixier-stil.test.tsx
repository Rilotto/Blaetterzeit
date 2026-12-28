/** Akzeptanztests REQ-204 – Stil „Elixier“: Mauer, Efeu, feste Farben, Schriften. */
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { HINTERGRUND_BEREICH } from '@/profil/hintergrundbild';
import { APP_VERSION } from '@/plattform/version';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { elixierWerte, farbdesigns, rubrikFarbe, stilRegeln } from '@/theme';
import { oeffneDesign, q, starte, tippe, variable, W, wurzel } from './fensterplatzHilfen';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const schriften = () => [wurzel().dataset.schriftUeberschrift, wurzel().dataset.schriftText];

describe('REQ-204 Stil „Elixier“', () => {
  it('[REQ-204/AK-1] Antippen zeigt sofort Mauer und Efeu und speichert; „Klassisch“ entfernt beide', async () => {
    const { repo } = await starte();
    expect(q('[data-elixier-mauer]')).toBeNull();
    await oeffneDesign('stil');
    await tippe(q('[data-stil-zeile="elixier"]'));
    expect(q('[data-elixier-mauer]')).not.toBeNull();
    expect(q('[data-elixier-efeu]')).not.toBeNull();
    expect(await repo.lesen('stil')).toBe('elixier');
    await tippe(q('[data-stil-zeile="klassisch"]'));
    expect(q('[data-elixier-mauer]')).toBeNull();
    expect(q('[data-elixier-efeu]')).toBeNull();
  });

  it('[REQ-204/AK-2] feste Farben mit Hinweis; das Farbdesign gilt wieder in „Klassisch“', async () => {
    await starte({ stil: 'elixier', farbdesign: 'salbei' });
    expect(variable('--bz-farbe-hintergrund')).toBe(elixierWerte.hintergrund);
    await oeffneDesign('farben');
    expect(q('[data-elixier-farben]')).toHaveTextContent('Salbeigarten');
    expect(q('[data-farbdesign="salbei"][role="radio"]')).toBeNull();
    await tippe(q('[data-design-reiter="stil"]'));
    await tippe(q('[data-stil-zeile="klassisch"]'));
    expect(variable('--bz-farbe-hintergrund')).toBe(farbdesigns.salbei.werte.hintergrund.toUpperCase());
  });

  it('[REQ-204/AK-3] ohne eigene Wahl IM Fell English und EB Garamond, zurück die Systemschrift', async () => {
    await starte({ stil: 'elixier' });
    expect(schriften()).toEqual(['imfell', 'ebgaramond']);
    await oeffneDesign('schriftart');
    expect(q('[data-schrift-zeile="imfell"]')).toHaveAttribute('aria-checked', 'true');
    await tippe(q('[data-design-reiter="stil"]'));
    await tippe(q('[data-stil-zeile="klassisch"]'));
    expect(schriften()).toEqual(['system', 'system']);
    await tippe(q('[data-design-reiter="schriftart"]'));
    expect(q('[data-schrift-zeile="imfell"]')).toBeNull();
  });

  it('[REQ-204/AK-3] eine eigene Wahl bleibt, auch für Gruß und Seitentitel', async () => {
    await starte({ stil: 'elixier', schriftUeberschrift: 'fraunces' });
    await vi.waitFor(() => expect(schriften()).toEqual(['fraunces', 'ebgaramond']), W);
    expect(wurzel().style.getPropertyValue('--bz-schreibschrift')).toContain('Fraunces');
  });

  it('[REQ-204/AK-4] ein eigenes Hintergrundbild steht statt der Mauer', async () => {
    const id = '20400000-0000-4000-8000-00000000000a';
    const bilder = new InMemoryImageStore();
    await bilder.put(id, HINTERGRUND_BEREICH, 'data:image/jpeg;base64,QUFB');
    const repo = new InMemoryEinstellungRepository();
    const werte = { stil: 'elixier', hintergrundBilder: JSON.stringify([id]), hintergrundBild: id, zuletztGeseheneVersion: APP_VERSION } as const;
    for (const [k, v] of Object.entries(werte)) await repo.speichern(k as keyof typeof werte, v);
    render(<App einstellungRepository={repo} bildspeicher={bilder} />);
    await vi.waitFor(() => expect(q('[data-hintergrundbild]')).not.toBeNull(), W);
    expect(wurzel().dataset.stil).toBe('elixier');
    expect(q('[data-elixier-mauer]')).toBeNull();
  });

  it('[REQ-204/AK-5] Knopfregeln greifen in der App, aber nicht im Update-Fenster', () => {
    const regel = stilRegeln().split('}\n').find((r) => r.includes('[data-stil="elixier"]') && r.includes('[role="button"]:is('))!;
    const auswahl = regel.slice(0, regel.lastIndexOf('{'));
    render(
      <div data-stil="elixier">
        <button data-app-knopf="" style={{ backgroundColor: rubrikFarbe('primaer') }} />
        <div data-update-fenster="">
          <button data-update-knopf="" style={{ backgroundColor: rubrikFarbe('primaer') }} />
        </div>
      </div>,
    );
    expect(q('[data-app-knopf]')!.matches(auswahl)).toBe(true);
    expect(q('[data-update-knopf]')!.matches(auswahl)).toBe(false);
  });
});
