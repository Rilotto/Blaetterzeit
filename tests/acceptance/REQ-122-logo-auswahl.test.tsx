/**
 * Akzeptanztests REQ-122 – Profil: Zeile „Logo“ und Fenster „Logo“ (Herbst, Winter) zur Wahl des App-Symbols.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 14 Paket A):
 *  - Profilzeile [data-profil-zeile="logo"] mit [data-logo-anzeige]
 *  - Fenster [data-fenster-logo] (role=dialog „Logo“), [data-ziehgriff], [data-logo-titel], [data-logo-schliessen],
 *    Zeilen [data-logo="<id>"] mit [data-logo-bild], [data-logo-name], [data-haken]; Hinweis [data-logo-hinweis]
 *  - ProfilAnsicht: Props `logoWechsler` (Attrappe für Android) und `einstellungRepository`
 * AK-9 (Geräteprüfung S23 Ultra) ist manuell und wird im Testbericht geführt.
 * Reihenfolge der Karte „App“ (seit 0.16.1, REQ-156): „Design“, „Hintergrundbild“ (REQ-128), „Regalbretter“ (REQ-125), „Logo“, „Autorennamen“ (REQ-156), „Versionsinfo“.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository, InMemoryProfilRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import type { LogoWechsler } from '@/profil/logoWechsel';
import ProfilAnsicht from '@/views/ProfilAnsicht';
import { rubrikFarbe } from '@/theme';
// Kein Alias möglich: '@' zeigt auf src/. Relativer Pfad bleibt auch nach Verschieben gültig (gleiche Tiefe).
import { lesePng, type PngBild } from '../unit/helpers/png';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

interface Fs {
  readFileSync(p: string, enc: 'utf8'): string;
  existsSync(p: string): boolean;
  readdirSync(p: string): string[];
}
const FS = 'node:fs';
const fs = (await import(/* @vite-ignore */ FS)) as Fs;

const W = { timeout: 3000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const vor = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const fenster = () => screen.queryByRole('dialog', { name: 'Logo' });
const logoZeile = () => document.querySelector<HTMLElement>('[data-profil-zeile="logo"]');
const anzeige = () => norm(document.querySelector('[data-profil-zeile="logo"] [data-logo-anzeige]')?.textContent);
const eintraege = () => Array.from(fenster()!.querySelectorAll<HTMLElement>('[data-logo]'));
const eintrag = (id: string) => fenster()!.querySelector<HTMLElement>(`[data-logo="${id}"]`)!;
const hatHaken = (id: string) => eintrag(id).querySelector('[data-haken]') !== null;

/** App im Web-Build starten (Tests laufen nicht nativ) und „Profil“ öffnen. */
async function appProfil(repo = gesehen(new InMemoryEinstellungRepository())) {
  render(<App einstellungRepository={repo} />);
  await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
  await vi.waitFor(() => expect(logoZeile()).not.toBeNull(), W);
  return repo;
}
async function oeffneFenster() {
  await tippe(logoZeile()!);
  return screen.findByRole('dialog', { name: 'Logo' }, W);
}

/** Android-Attrappe: zeichnet Icon-Wechsel auf; aktiver Alias wie nach setzen(). */
function androidAttrappe(start = 'LogoHerbst') {
  let aktiv = start;
  const aufrufe: string[] = [];
  const w: LogoWechsler = {
    android: true,
    setzen: async (alias) => {
      aufrufe.push(alias);
      aktiv = alias;
    },
    aktiv: async () => aktiv,
  };
  return { w, aufrufe };
}
async function androidProfil(w: LogoWechsler, repo = gesehen(new InMemoryEinstellungRepository())) {
  render(
    <ProfilAnsicht
      profilRepository={new InMemoryProfilRepository()}
      repository={new InMemoryBookRepository()}
      einstellungRepository={repo}
      logoWechsler={w}
    />,
  );
  await vi.waitFor(() => expect(logoZeile()).not.toBeNull(), W);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });
  return repo;
}

describe('REQ-122 Logo-Auswahl', () => {
  // ---------- AK-1 ----------
  it('[REQ-122/AK-1] Karte „App“: „Design“, „Hintergrundbild“, „Regalbretter“, „Charakterkarten“, „Buchschatten“, „Deine Startseite“, „Logo“, „Autorennamen“, „Versionsinfo“ – „Logo“ direkt vor „Autorennamen“, „Versionsinfo“ als letzte Zeile', async () => {
    await appProfil();
    const karte = document.querySelector<HTMLElement>('[data-profil-karte]')!;
    const zeilen = Array.from(karte.children) as HTMLElement[];
    const namen = zeilen.map((z) => norm((z.querySelector('[data-zeile-bezeichnung]') ?? z).textContent).split(' ')[0]);
    // Genau die vom REQ vorgesehenen Zeilen in der REQ-Reihenfolge.
    expect(namen).toEqual(['Design', 'Hintergrundbild', 'Regalbretter', 'Charakterkarten', 'Buchschatten', 'Deine', 'Logo', 'Autorennamen', 'Versionsinfo']);
    // Seit REQ-156 steht „Autorennamen“ direkt unter „Logo“.
    expect(namen.at(-3)).toBe('Logo');
    expect(namen.at(-1)).toBe('Versionsinfo');
    expect(zeilen.at(-3)).toBe(logoZeile());
  });

  it('[REQ-122/AK-1] ohne gespeicherte Wahl zeigt die Zeile „Logo“ rechts „Herbst ›“, gestaltet wie „Design“ mit Pfeil', async () => {
    await appProfil();
    await vi.waitFor(() => expect(anzeige()).toBe('Herbst ›'), W);
    const z = logoZeile()!;
    const design = document.querySelector<HTMLElement>('[data-profil-zeile="design"]')!;
    expect(z.querySelector('[data-zeile-pfeil]')).not.toBeNull();
    expect(z.querySelector<HTMLElement>('[data-zeile-pfeil]')!.style.cssText).toBe(design.querySelector<HTMLElement>('[data-zeile-pfeil]')!.style.cssText);
    expect(z.querySelector<HTMLElement>('[data-zeile-bezeichnung]')!.style.cssText).toBe(design.querySelector<HTMLElement>('[data-zeile-bezeichnung]')!.style.cssText);
    expect(z.style.cssText).toBe(design.style.cssText);
    expect(norm(z.querySelector('[data-zeile-bezeichnung]')!.textContent)).toBe('Logo');
  });

  it('[REQ-122/AK-1] Negativfall: ungültiger gespeicherter Wert (z. B. „sommer“, nicht vorhanden) ergibt „Herbst ›“', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('logo', 'sommer');
    await appProfil(repo);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(anzeige()).toBe('Herbst ›');
  });

  // ---------- AK-2 ----------
  it('[REQ-122/AK-2] Antippen öffnet Blatt mit Ziehgriff, Titel „Logo“ und X; ohne Umschaltpille', async () => {
    await appProfil();
    expect(fenster()).toBeNull();
    const f = await oeffneFenster();
    const griff = f.querySelector('[data-ziehgriff]')!;
    const titel = within(f).getByRole('heading', { name: 'Logo' });
    const x = f.querySelector('[data-logo-schliessen]')!;
    expect(griff).not.toBeNull();
    expect(x).toHaveAccessibleName('Schließen');
    expect(vor(griff, titel)).toBe(true);
    expect(within(f).queryAllByRole('tab')).toHaveLength(0);
  });

  it('[REQ-122/AK-2] genau „Herbst“ und „Winter“ in dieser Reihenfolge, je Bild links, Bezeichnung rechts; kein Frühling/Sommer', async () => {
    await appProfil();
    const f = await oeffneFenster();
    expect(eintraege().map((e) => e.getAttribute('data-logo'))).toEqual(['herbst', 'winter']);
    expect(eintraege().map((e) => norm(e.querySelector('[data-logo-name]')?.textContent))).toEqual(['Herbst', 'Winter']);
    for (const e of eintraege()) {
      const bild = e.querySelector<HTMLImageElement>('img[data-logo-bild]')!;
      expect(bild).not.toBeNull();
      expect(bild.getAttribute('src')).toBeTruthy();
      expect(vor(bild, e.querySelector('[data-logo-name]')!)).toBe(true);
    }
    expect(eintrag('herbst').querySelector('img')!.getAttribute('src')).not.toBe(eintrag('winter').querySelector('img')!.getAttribute('src'));
    expect(f.textContent).not.toContain('Frühling');
    expect(f.textContent).not.toContain('Sommer');
  });

  it('[REQ-122/AK-2] „Herbst“ trägt den Haken in der Farbrubrik „Primär“, „Winter“ keinen', async () => {
    await appProfil();
    await oeffneFenster();
    expect(hatHaken('herbst')).toBe(true);
    expect(hatHaken('winter')).toBe(false);
    const haken = eintrag('herbst').querySelector<HTMLElement>('[data-haken]')!;
    expect(haken.style.backgroundColor).toBe(rubrikFarbe('primaer'));
    // gleiche Marke wie im Fenster „Design“ (REQ-068)
    expect(eintrag('herbst')).toHaveAttribute('aria-checked', 'true');
    expect(eintrag('winter')).toHaveAttribute('aria-checked', 'false');
  });

  // ---------- AK-3 ----------
  it('[REQ-122/AK-3] „Winter“ antippen: Haken wandert, nach Schließen zeigt die Zeile ohne Neustart „Winter ›“', async () => {
    const repo = await appProfil();
    await oeffneFenster();
    await tippe(eintrag('winter'));
    expect(hatHaken('winter')).toBe(true);
    expect(hatHaken('herbst')).toBe(false);
    await tippe(fenster()!.querySelector('[data-logo-schliessen]')!);
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    expect(anzeige()).toBe('Winter ›');
    await vi.waitFor(async () => expect(await repo.lesen('logo')).toBe('winter'), W);
  });

  it('[REQ-122/AK-3] nach Neustart der App ist „Winter“ weiterhin aktiv (Zeile und Haken)', async () => {
    const repo = await appProfil();
    await oeffneFenster();
    await tippe(eintrag('winter'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    cleanup();
    await appProfil(repo);
    await vi.waitFor(() => expect(anzeige()).toBe('Winter ›'), W);
    await oeffneFenster();
    expect(hatHaken('winter')).toBe(true);
    expect(hatHaken('herbst')).toBe(false);
  });

  it('[REQ-122/AK-3] Rückwechsel: Winter → Herbst wird ebenfalls gespeichert und nach Neustart angezeigt', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('logo', 'winter');
    await appProfil(repo);
    await vi.waitFor(() => expect(anzeige()).toBe('Winter ›'), W);
    await oeffneFenster();
    await tippe(eintrag('herbst'));
    await vi.waitFor(async () => expect(await repo.lesen('logo')).toBe('herbst'), W);
    cleanup();
    await appProfil(repo);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(anzeige()).toBe('Herbst ›');
  });

  it('[REQ-122/AK-3] Antippen des bereits aktiven Logos ändert nichts (kein Speichern, Haken bleibt)', async () => {
    const repo = await appProfil();
    const speichern = vi.spyOn(repo, 'speichern');
    await oeffneFenster();
    await tippe(eintrag('herbst'));
    expect(hatHaken('herbst')).toBe(true);
    expect(fenster()).not.toBeNull();
    expect(speichern.mock.calls.filter(([k]) => k === 'logo')).toHaveLength(0);
  });

  // ---------- AK-4 ----------
  it('[REQ-122/AK-4] Android: Winter, dann Herbst fordert jeweils genau einmal den Icon-Wechsel an', async () => {
    const { w, aufrufe } = androidAttrappe();
    const repo = await androidProfil(w);
    expect(anzeige()).toBe('Herbst ›');
    await oeffneFenster();
    await tippe(eintrag('winter'));
    await vi.waitFor(() => expect(aufrufe).toEqual(['LogoWinter']), W);
    await tippe(eintrag('herbst'));
    await vi.waitFor(() => expect(aufrufe).toEqual(['LogoWinter', 'LogoHerbst']), W);
    expect(await repo.lesen('logo')).toBe('herbst');
  });

  it('[REQ-122/AK-4] Android: Antippen des bereits aktiven Logos fordert keinen Wechsel an (auch doppelt)', async () => {
    const { w, aufrufe } = androidAttrappe();
    await androidProfil(w);
    await oeffneFenster();
    await tippe(eintrag('herbst'));
    expect(aufrufe).toEqual([]);
    await tippe(eintrag('winter'));
    await tippe(eintrag('winter'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(aufrufe).toEqual(['LogoWinter']);
  });

  it('[REQ-122/AK-4] Android: die Wahl ist gespeichert, bevor der Icon-Wechsel angefordert wird (App kann sich schließen)', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    let gespeichertBeimWechsel: string | undefined = 'nicht aufgerufen';
    const w: LogoWechsler = {
      android: true,
      setzen: async () => {
        gespeichertBeimWechsel = await repo.lesen('logo');
      },
      aktiv: async () => 'LogoHerbst',
    };
    await androidProfil(w, repo);
    await oeffneFenster();
    await tippe(eintrag('winter'));
    await vi.waitFor(() => expect(gespeichertBeimWechsel).toBe('winter'), W);
  });

  it('[REQ-122/AK-4] Android: kein selbsttätiger Wechsel beim Öffnen der Seite (ohne Wahl, auch mit gespeichertem „Winter“)', async () => {
    const leer = androidAttrappe();
    await androidProfil(leer.w);
    expect(leer.aufrufe).toEqual([]);
    cleanup();
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('logo', 'winter');
    const winter = androidAttrappe('LogoWinter');
    await androidProfil(winter.w, repo);
    expect(anzeige()).toBe('Winter ›');
    expect(winter.aufrufe).toEqual([]);
  });

  // ---------- AK-5 ----------
  it('[REQ-122/AK-5] Web-Build: „Winter“ wählen stellt Haken und Zeile um, ohne Fehler; Hinweis „nur in der Android-App“', async () => {
    const fehler = vi.spyOn(console, 'error');
    const warnung = vi.spyOn(console, 'warn');
    await appProfil();
    const f = await oeffneFenster();
    const hinweis = f.querySelector<HTMLElement>('[data-logo-hinweis]')!;
    expect(norm(hinweis.textContent)).toBe('Das App-Symbol wechselt nur in der Android-App.');
    // unter der Liste
    expect(vor(eintraege().at(-1)!, hinweis)).toBe(true);
    await tippe(eintrag('winter'));
    expect(hatHaken('winter')).toBe(true);
    await tippe(f.querySelector('[data-logo-schliessen]')!);
    await vi.waitFor(() => expect(anzeige()).toBe('Winter ›'), W);
    expect(warnung.mock.calls.filter((c) => /logo/i.test(String(c[0])))).toHaveLength(0);
    expect(fehler).not.toHaveBeenCalled();
    fehler.mockRestore();
    warnung.mockRestore();
  });

  // ---------- AK-6 ----------
  it('[REQ-122/AK-6] Android: unter der Liste steht der Hinweis zum kurzen Schließen der App', async () => {
    await androidProfil(androidAttrappe().w);
    const f = await oeffneFenster();
    const hinweis = f.querySelector<HTMLElement>('[data-logo-hinweis]')!;
    expect(norm(hinweis.textContent)).toBe('Beim Wechsel kann sich die App kurz schließen und das neue Symbol einige Sekunden brauchen.');
    expect(f.textContent).not.toContain('Das App-Symbol wechselt nur in der Android-App.');
    expect(vor(eintraege().at(-1)!, hinweis)).toBe(true);
  });

  // ---------- AK-7 ----------
  async function waehleWinter() {
    const repo = await appProfil();
    await oeffneFenster();
    await tippe(eintrag('winter'));
    return repo;
  }
  async function pruefeNachSchliessen(repo: InMemoryEinstellungRepository) {
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(logoZeile()).not.toBeNull();
    expect(anzeige()).toBe('Winter ›');
    expect(await repo.lesen('logo')).toBe('winter');
  }

  it('[REQ-122/AK-7] Schließen über X: Profil sichtbar, „Winter“ bleibt aktiv', async () => {
    const repo = await waehleWinter();
    await tippe(fenster()!.querySelector('[data-logo-schliessen]')!);
    await pruefeNachSchliessen(repo);
  });

  it('[REQ-122/AK-7] Schließen durch Herunterziehen am Ziehgriff: Profil sichtbar, „Winter“ bleibt aktiv', async () => {
    const repo = await waehleWinter();
    const g = fenster()!.querySelector<HTMLElement>('[data-ziehgriff]')!;
    await act(async () => {
      fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 200, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 400, pointerId: 1 });
      fireEvent.pointerUp(g, { clientY: 400, pointerId: 1 });
      await new Promise((r) => setTimeout(r, 20));
    });
    await pruefeNachSchliessen(repo);
  });

  it('[REQ-122/AK-7] Grenzfall: kurzes Ziehen (5 px) schließt nicht', async () => {
    await waehleWinter();
    const g = fenster()!.querySelector<HTMLElement>('[data-ziehgriff]')!;
    await act(async () => {
      fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 105, pointerId: 1 });
      fireEvent.pointerUp(g, { clientY: 105, pointerId: 1 });
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(fenster()).not.toBeNull();
  });

  it('[REQ-122/AK-7] Schließen über die Android-Zurück-Taste: Profil sichtbar, „Winter“ bleibt aktiv', async () => {
    const repo = await waehleWinter();
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
      await new Promise((r) => setTimeout(r, 20));
    });
    await pruefeNachSchliessen(repo);
  });
});

// ---------- AK-8 (Android-Projekt) ----------
const RES = 'android/app/src/main/res';
const MANIFEST = 'android/app/src/main/AndroidManifest.xml';
const DICHTEN = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'] as const;
const VG: Record<string, number> = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
const LEG: Record<string, number> = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
type Rgb = [number, number, number];
type Px = [number, number, number, number];

function winterHintergrund(): Rgb {
  const xml = fs.readFileSync(`${RES}/mipmap-anydpi-v26/ic_launcher_winter.xml`, 'utf8');
  const name = /<background[^>]*android:drawable="@color\/([A-Za-z0-9_]+)"/.exec(xml)?.[1];
  if (!name) throw new Error('Hintergrund-Ebene ist keine Farbressource');
  for (const d of fs.readdirSync(`${RES}/values`).filter((n) => n.endsWith('.xml'))) {
    const m = new RegExp(`<color\\s+name="${name}"\\s*>\\s*#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})\\s*<`).exec(fs.readFileSync(`${RES}/values/${d}`, 'utf8'));
    if (m) {
      const hex = m[1].length === 8 ? m[1].slice(2) : m[1];
      return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
    }
  }
  throw new Error(`Farbe ${name} fehlt`);
}
const istPergament = (p: Px, bg: Rgb) => [0, 1, 2].every((i) => Math.abs(p[i] - bg[i]) <= 16);
const istDunkel = (p: Px) => p[3] > 0 && p[0] <= 60 && p[1] <= 60 && p[2] <= 60;
const ausserhalbSafe = (x: number, y: number, s: number) => Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) > (s * 66) / 108 / 2;
const vg = (d: string): PngBild => lesePng(`${RES}/mipmap-${d}/ic_launcher_winter_foreground.png`);

/** activity-alias-Blöcke des Manifests. */
function aliase(): { name: string; attrs: string; block: string }[] {
  const m = fs.readFileSync(MANIFEST, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  return Array.from(m.matchAll(/<activity-alias\b([^>]*)>([\s\S]*?)<\/activity-alias>/g)).map((t) => ({
    name: /android:name="([^"]+)"/.exec(t[1])?.[1] ?? '',
    attrs: t[1],
    block: t[2],
  }));
}
const istLauncher = (block: string) => /android\.intent\.category\.LAUNCHER/.test(block);
const aktiviert = (attrs: string) => !/android:enabled="false"/.test(attrs);

describe('REQ-122 AK-8 Winter-Icon im Android-Projekt', () => {
  for (const name of ['ic_launcher_winter', 'ic_launcher_winter_round']) {
    it(`[REQ-122/AK-8] ${name}.xml: Adaptive Icon mit einfarbiger Hintergrund-Ebene und Winter-Vordergrund`, () => {
      const xml = fs.readFileSync(`${RES}/mipmap-anydpi-v26/${name}.xml`, 'utf8');
      expect(xml).toMatch(/<adaptive-icon[\s>]/);
      expect(xml.match(/<background\b/g)?.length).toBe(1);
      expect(xml.match(/<foreground\b/g)?.length).toBe(1);
      expect(xml).toMatch(/<background[^>]*android:drawable="@color\/ic_launcher_winter_background"/);
      expect(xml).toMatch(/<foreground[^>]*android:drawable="@mipmap\/ic_launcher_winter_foreground"/);
    });
  }

  it('[REQ-122/AK-8] Hintergrundfarbe hell (jeder Kanal ≥ 200), nicht reines Weiß (REQ-120 AK-2)', () => {
    const [r, g, b] = winterHintergrund();
    expect(Math.min(r, g, b)).toBeGreaterThanOrEqual(200);
    expect([r, g, b]).not.toEqual([255, 255, 255]);
  });

  for (const d of DICHTEN) {
    it(`[REQ-122/AK-8] Vordergrund ${d}: ${VG[d]} px RGBA, außerhalb Safe Zone leer, Motiv ≥ 45 % und zentriert (REQ-120 AK-3–5)`, () => {
      const bg = winterHintergrund();
      const bild = vg(d);
      const s = VG[d];
      expect([bild.breite, bild.hoehe]).toEqual([s, s]);
      expect(bild.hatAlpha).toBe(true);
      let verstoss = '';
      let [x0, y0, x1, y1] = [s, s, -1, -1];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const p = bild.pixel(x, y) as Px;
          const leer = p[3] === 0 || istPergament(p, bg);
          if (ausserhalbSafe(x, y, s) && (istDunkel(p) || !leer) && !verstoss) verstoss = `(${x},${y})=${p.join(',')}`;
          if (!leer) {
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x);
            y1 = Math.max(y1, y);
          }
        }
      }
      expect(verstoss, `Pixel außerhalb der Safe Zone ${verstoss}`).toBe('');
      expect(x1, 'kein Motiv').toBeGreaterThanOrEqual(0);
      expect(Math.max(x1 - x0 + 1, y1 - y0 + 1)).toBeGreaterThanOrEqual(0.45 * s);
      expect(Math.hypot((x0 + x1 + 1) / 2 - s / 2, (y0 + y1 + 1) / 2 - s / 2)).toBeLessThanOrEqual(0.05 * s);
    });
  }

  for (const name of ['ic_launcher_winter', 'ic_launcher_winter_round']) {
    for (const d of DICHTEN) {
      it(`[REQ-122/AK-8] Legacy ${name}.png ${d}: ${LEG[d]} px, Ecken transparent, kein dunkler Rand, Mitte deckend (REQ-120 AK-6)`, () => {
        const bild = lesePng(`${RES}/mipmap-${d}/${name}.png`);
        const s = LEG[d];
        expect([bild.breite, bild.hoehe]).toEqual([s, s]);
        for (const [x, y] of [[0, 0], [s - 1, 0], [0, s - 1], [s - 1, s - 1]]) expect(bild.pixel(x, y)[3]).toBe(0);
        const rand = 0.08 * s;
        let dunkel = '';
        for (let y = 0; y < s; y++)
          for (let x = 0; x < s; x++)
            if ((x < rand || y < rand || x >= s - rand || y >= s - rand) && istDunkel(bild.pixel(x, y) as Px) && !dunkel) dunkel = `(${x},${y})`;
        expect(dunkel, `dunkles Randpixel ${dunkel}`).toBe('');
        expect(bild.pixel(Math.floor(s / 2), Math.floor(s / 2))[3]).toBe(255);
      });
    }
  }

  it('[REQ-122/AK-8] Winter-Icons unterscheiden sich vom Herbst-Icon (nicht kopiert)', () => {
    const w = lesePng(`${RES}/mipmap-xxxhdpi/ic_launcher_winter.png`);
    const h = lesePng(`${RES}/mipmap-xxxhdpi/ic_launcher.png`);
    let unterschiede = 0;
    for (let y = 0; y < 192; y += 4) for (let x = 0; x < 192; x += 4) if (w.pixel(x, y).join() !== h.pixel(x, y).join()) unterschiede++;
    expect(unterschiede).toBeGreaterThan(100);
  });

  it('[REQ-122/AK-8] Vorlage assets/logo/app-logo-winter.png mit 1254 × 1254 px; Erzeugung im Projekt beschrieben', () => {
    expect(fs.existsSync('assets/logo/app-logo-winter.png')).toBe(true);
    const bild = lesePng('assets/logo/app-logo-winter.png');
    expect([bild.breite, bild.hoehe]).toEqual([1254, 1254]);
    const readme = fs.readFileSync('scripts/icons/README.md', 'utf8');
    expect(readme).toContain('assets/logo/app-logo-winter.png');
    expect(readme).toMatch(/scripts\/icons\/erzeuge-launcher-icons\.py --logo winter/);
    expect(fs.existsSync('scripts/icons/erzeuge-launcher-icons.py')).toBe(true);
    expect(fs.readFileSync('scripts/icons/erzeuge-launcher-icons.py', 'utf8')).toContain('app-logo-winter.png');
  });

  it('[REQ-122/AK-8] Ausgangszustand: genau ein Launcher-Eintrag aktiv, und das ist Herbst mit dem Icon nach REQ-120', () => {
    const m = fs.readFileSync(MANIFEST, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    // MainActivity selbst trägt keinen Launcher-Eintrag mehr (sonst zwei Symbole)
    const main = /<activity\b[^>]*android:name="\.MainActivity"[^>]*>([\s\S]*?)<\/activity>/.exec(m);
    expect(main).not.toBeNull();
    expect(istLauncher(main![1])).toBe(false);
    const launcher = aliase().filter((a) => istLauncher(a.block));
    expect(launcher.map((a) => a.name).sort()).toEqual(['.LogoHerbst', '.LogoWinter']);
    const aktive = launcher.filter((a) => aktiviert(a.attrs));
    expect(aktive.map((a) => a.name)).toEqual(['.LogoHerbst']);
    expect(aktive[0].attrs).toContain('android:icon="@mipmap/ic_launcher"');
    expect(aktive[0].attrs).toContain('android:roundIcon="@mipmap/ic_launcher_round"');
    const winter = launcher.find((a) => a.name === '.LogoWinter')!;
    expect(winter.attrs).toContain('android:icon="@mipmap/ic_launcher_winter"');
    expect(winter.attrs).toContain('android:roundIcon="@mipmap/ic_launcher_winter_round"');
    for (const a of launcher) {
      expect(a.attrs).toContain('android:targetActivity=".MainActivity"');
      expect(a.attrs).toContain('android:exported="true"');
    }
  });

  it('[REQ-122/AK-8] Aliase im Manifest, im nativen Plugin und in der App stimmen überein (Alias-Wahl)', async () => {
    const { logoListe } = await import('@/profil/logos');
    const app = logoListe().map((l) => `.${l.alias}`).sort();
    expect(aliase().map((a) => a.name).sort()).toEqual(app);
    const plugin = fs.readFileSync('android/app/src/main/java/de/blaetterzeit/AppLogoPlugin.java', 'utf8');
    for (const a of app) expect(plugin).toContain(`"${a.slice(1)}"`);
    expect(plugin).toMatch(/STANDARD\s*=\s*"LogoHerbst"/);
    expect(fs.readFileSync('android/app/src/main/java/de/blaetterzeit/MainActivity.java', 'utf8')).toMatch(/registerPlugin\(AppLogoPlugin\.class\)/);
  });
});
