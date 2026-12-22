/**
 * Akzeptanztests REQ-166 – Profil: „Versionsinfo“ öffnet die Änderungen aller Versionen.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Absprache (sprints/sprint-18/plan-0.18.1.md): BlattUnten
 * „Versionsinfo“ (role=dialog, [data-blatt-unten], ✕ = „Schließen“), Inhalt mit [data-update-version],
 * [data-update-punkt], [data-update-stichwort]; Einträge aus AENDERUNGEN (src/domain/aenderungen.ts).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { AENDERUNGEN, type VersionsAenderungen } from '@/domain/aenderungen';
import { APP_VERSION, versionAnzeige } from '@/plattform/version';
import { InMemoryEinstellungRepository } from '@/storage';
import { farbdesigns, type FarbdesignId } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const ECHT = [...AENDERUNGEN];
const setzeEintraege = (liste: VersionsAenderungen[]) => AENDERUNGEN.splice(0, AENDERUNGEN.length, ...liste);
beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  setzeEintraege(ECHT);
  localStorage.clear();
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
});

const W = { timeout: 3000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const DREI: VersionsAenderungen[] = [
  { version: '0.19.0', punkte: [{ stichwort: 'Neu', text: 'Text aus 0.19.0.' }] },
  { version: '0.18.2', punkte: [{ stichwort: 'Mitte', text: 'Text aus 0.18.2.' }, { stichwort: 'Zwei', text: 'Noch ein Punkt.' }] },
  { version: '0.18.1', punkte: [{ stichwort: 'Alt', text: 'Text aus 0.18.1.' }] },
];

async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const zeile = (id = 'versionsinfo') => document.querySelector<HTMLElement>(`[data-profil-zeile="${id}"]`)!;
/** Öffnet das Profil; die laufende Version gilt als gesehen, damit kein Update-Fenster davor liegt. */
async function profil(design?: FarbdesignId) {
  const einst = new InMemoryEinstellungRepository();
  await einst.speichern('zuletztGeseheneVersion', APP_VERSION);
  if (design) await einst.speichern('farbdesign', design);
  render(<App einstellungRepository={einst} />);
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Profil' }));
  await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
  return einst;
}
const blatt = () => screen.queryByRole('dialog', { name: 'Versionsinfo' });
async function oeffne() {
  await tippe(zeile());
  return screen.findByRole('dialog', { name: 'Versionsinfo' }, W);
}
const versionen = (f: HTMLElement) => [...f.querySelectorAll<HTMLElement>('[data-update-version]')];
const punktText = (e: Element) => norm(e.textContent).replace(/^[•·–-] ?/, '');
const punkte = (f: Element) => [...f.querySelectorAll('[data-update-punkt]')].map(punktText);
function farbe(ctx: Element, ausdruck: string) {
  const s = document.createElement('span');
  s.style.color = ausdruck;
  ctx.appendChild(s);
  const w = getComputedStyle(s).color;
  s.remove();
  return w;
}
function istFett(e: HTMLElement) {
  for (let n: HTMLElement | null = e; n; n = n.parentElement) {
    if (n.style.fontWeight) return n.style.fontWeight === 'bold' || Number(n.style.fontWeight) >= 600;
    if (/^(STRONG|B)$/.test(n.tagName)) return true;
  }
  return false;
}

const WEGE: [string, () => Promise<void>][] = [
  ['„✕“', async () => tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }))],
  [
    'Android-Zurück',
    async () => {
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate'));
        await new Promise((r) => setTimeout(r, 20));
      });
    },
  ],
  ['Tippen außerhalb', async () => tippe(document.querySelector('[data-blatt-hintergrund]')!)],
];

describe('REQ-166 Versionsinfo öffnet die Änderungen', () => {
  it('[REQ-166/AK-1] hinter der Versionsnummer steht ein Pfeil „›“ wie bei „Design“', async () => {
    await profil();
    const pfeil = zeile().querySelector<HTMLElement>('[data-zeile-pfeil]');
    const muster = zeile('design').querySelector<HTMLElement>('[data-zeile-pfeil]')!;
    expect(pfeil).not.toBeNull();
    expect(norm(pfeil!.textContent)).toBe('›');
    expect(pfeil!.style.cssText).toBe(muster.style.cssText);
    expect(norm(zeile().textContent)).toMatch(new RegExp(`${versionAnzeige(APP_VERSION).replace(/\./g, '\\.')} ?›$`));
  });

  it('[REQ-166/AK-2] Antippen öffnet von unten ein Fenster mit Titel „Versionsinfo“ und „✕“', async () => {
    await profil();
    expect(blatt()).toBeNull();
    const f = await oeffne();
    expect(f).toHaveAttribute('data-blatt-unten');
    expect(within(f).getByRole('heading', { name: 'Versionsinfo' })).toBeInTheDocument();
    expect(within(f).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
  });

  it('[REQ-166/AK-3] alle Versionen in der Reihenfolge 0.19.0, 0.18.2, 0.18.1 mit allen Punkten, auch bereits gesehene', async () => {
    setzeEintraege(DREI);
    const einst = await profil();
    await einst.speichern('zuletztGeseheneVersion', '0.19.0');
    const f = await oeffne();
    expect(versionen(f).map((v) => v.getAttribute('data-update-version'))).toEqual(['0.19.0', '0.18.2', '0.18.1']);
    versionen(f).forEach((v, i) => expect(norm(v.textContent).startsWith(`Version ${DREI[i].version}`)).toBe(true));
    expect(punkte(f)).toEqual(['Neu: Text aus 0.19.0.', 'Mitte: Text aus 0.18.2.', 'Zwei: Noch ein Punkt.', 'Alt: Text aus 0.18.1.']);
  });

  it('[REQ-166/AK-3] ohne Ersetzung: genau die zentral gepflegten Einträge', async () => {
    await profil();
    const f = await oeffne();
    expect(versionen(f).map((v) => v.getAttribute('data-update-version'))).toEqual(ECHT.map((v) => v.version));
    expect(punkte(f)).toEqual(ECHT.flatMap((v) => v.punkte.map((p) => `${p.stichwort}: ${p.text}`)));
  });

  it('[REQ-166/AK-4] „Nachtwald“: Fenster in dessen Farben, Schlüsselwörter fett mit Doppelpunkt in „Primär“', async () => {
    await profil('nachtlektuere');
    await vi.waitFor(() => expect(document.querySelector('[data-app-wurzel]')).toHaveAttribute('data-farbdesign', 'nachtlektuere'), W);
    const f = await oeffne();
    const nacht = farbdesigns.nachtlektuere.werte;
    const rgb = (hex: string) => farbe(document.body, hex);
    const alle = Object.values(nacht).map(rgb);
    expect([rgb(nacht.hintergrund), rgb(nacht.kartenflaeche)]).toContain(getComputedStyle(f).backgroundColor);
    const liste = [...f.querySelectorAll<HTMLElement>('[data-update-punkt]')];
    expect(liste.length).toBeGreaterThan(0);
    for (const e of liste) {
      const wort = e.querySelector<HTMLElement>('[data-update-stichwort]')!;
      expect(punktText(e).startsWith(`${norm(wort.textContent).replace(/:$/, '')}: `)).toBe(true);
      expect(istFett(wort)).toBe(true);
      expect(getComputedStyle(wort).color).toBe(rgb(nacht.primaer));
      expect(alle).toContain(getComputedStyle(e).color);
    }
  });

  it('[REQ-166/AK-5] der Inhalt scrollt, auch der letzte Punkt liegt darin; Titel und „✕“ bleiben stehen', async () => {
    setzeEintraege(
      Array.from({ length: 20 }, (_, i) => ({ version: `0.${40 - i}.0`, punkte: Array.from({ length: 5 }, (_x, j) => ({ stichwort: `Wort ${j}`, text: 'Ein Text.' })) })),
    );
    await profil();
    const f = await oeffne();
    const alle = f.querySelectorAll<HTMLElement>('[data-update-punkt]');
    expect(alle).toHaveLength(100);
    let bereich: HTMLElement | null = alle[99];
    while (bereich && bereich !== document.body && !/^(auto|scroll)$/.test(getComputedStyle(bereich).overflowY)) bereich = bereich.parentElement;
    expect(bereich && f.contains(bereich), 'scrollbarer Bereich im Fenster').toBe(true);
    for (const e of [within(f).getByRole('heading', { name: 'Versionsinfo' }), within(f).getByRole('button', { name: 'Schließen' })]) {
      // Fest, wenn außerhalb des scrollenden Bereichs oder darin mit position: sticky.
      let fest = !bereich!.contains(e);
      for (let n: HTMLElement | null = e; !fest && n && n !== bereich; n = n.parentElement) fest = getComputedStyle(n).position === 'sticky';
      expect(fest, `${norm(e.textContent) || '✕'} bleibt sichtbar`).toBe(true);
    }
  });

  it.each(WEGE)('[REQ-166/AK-6] Schließen über %s: Fenster zu, Seite „Profil“ sichtbar', async (_n, schliessen) => {
    await profil();
    await oeffne();
    await schliessen();
    await vi.waitFor(() => expect(blatt()).toBeNull(), W);
    expect(document.querySelector('[data-profil-seite]')).not.toBeNull();
    expect(zeile()).toBeInTheDocument();
    // erneut zu öffnen
    await oeffne();
  });

  it('[REQ-166/AK-6] Öffnen und Schließen ändert die zuletzt gesehene Version nicht', async () => {
    const einst = await profil();
    await einst.speichern('zuletztGeseheneVersion', '0.18.0');
    await oeffne();
    await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
    expect(await einst.lesen('zuletztGeseheneVersion')).toBe('0.18.0');
  });
});
