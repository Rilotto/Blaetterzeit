import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aliasFuer, gueltigesLogo, LOGO_REIHENFOLGE, logoFuerAlias, logoListe, STANDARD_LOGO } from '@/profil/logos';
import { logoHinweis, logoLaden, logoUebernehmen, webLogoWechsler, type LogoWechsler } from '@/profil/logoWechsel';
import ProfilAnsicht from '@/views/ProfilAnsicht';
import { InMemoryEinstellungRepository, InMemoryProfilRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

// REQ-122: Fachlogik der Logo-Auswahl (zentrale Liste, Laden/Speichern, Alias-Wahl). AK-Tests schreibt der Tester.

interface Fs {
  readFileSync(p: string, enc: 'utf8'): string;
}
const FS = 'node:fs';
const fs = (await import(/* @vite-ignore */ FS)) as Fs;

function wechslerAttrappe(aktiverAlias?: string): LogoWechsler & { setzen: ReturnType<typeof vi.fn> } {
  return { android: true, setzen: vi.fn(async () => {}), aktiv: vi.fn(async () => aktiverAlias) };
}

describe('zentrale Logo-Liste', () => {
  it('liefert nur vorhandene Logos in der Reihenfolge Frühling, Sommer, Herbst, Winter', () => {
    expect(LOGO_REIHENFOLGE).toEqual(['fruehling', 'sommer', 'herbst', 'winter']);
    expect(logoListe().map((l) => l.name)).toEqual(['Herbst', 'Winter']);
  });

  it('ein später ergänztes Logo erscheint an seinem Platz der Reihenfolge', () => {
    const liste = logoListe({
      winter: { bild: 'w.png', alias: 'LogoWinter' },
      fruehling: { bild: 'f.png', alias: 'LogoFruehling' },
      herbst: { bild: 'h.png', alias: 'LogoHerbst' },
    });
    expect(liste.map((l) => l.id)).toEqual(['fruehling', 'herbst', 'winter']);
  });

  it('gueltigesLogo: ohne oder mit unbekanntem/nicht vorhandenem Wert gilt Herbst', () => {
    expect(STANDARD_LOGO).toBe('herbst');
    expect(gueltigesLogo(undefined)).toBe('herbst');
    expect(gueltigesLogo('quatsch')).toBe('herbst');
    expect(gueltigesLogo('sommer')).toBe('herbst');
    expect(gueltigesLogo('winter')).toBe('winter');
  });

  it('Alias-Zuordnung in beide Richtungen', () => {
    expect(aliasFuer('herbst')).toBe('LogoHerbst');
    expect(aliasFuer('winter')).toBe('LogoWinter');
    expect(aliasFuer('sommer')).toBeUndefined();
    expect(logoFuerAlias('LogoWinter')).toBe('winter');
    expect(logoFuerAlias('LogoUnbekannt')).toBeUndefined();
    expect(logoFuerAlias(undefined)).toBeUndefined();
  });

  it('Hinweistexte Android und Web', () => {
    expect(logoHinweis(true)).toBe('Beim Wechsel kann sich die App kurz schließen und das neue Symbol einige Sekunden brauchen.');
    expect(logoHinweis(false)).toBe('Das App-Symbol wechselt nur in der Android-App.');
  });
});

describe('Manifest und Plugin passen zur Logo-Liste', () => {
  const manifest = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const plugin = fs.readFileSync('android/app/src/main/java/de/blaetterzeit/AppLogoPlugin.java', 'utf8');
  const aliase = [...manifest.matchAll(/<activity-alias\b([\s\S]*?)<\/activity-alias>/g)].map((m) => m[1]);
  const attr = (block: string, name: string) => new RegExp(`android:${name}="([^"]*)"`).exec(block)?.[1];

  it('je Logo ein activity-alias auf MainActivity mit eigenem Icon; nur Herbst ist im Manifest aktiv', () => {
    expect(aliase.map((a) => attr(a, 'name'))).toEqual(logoListe().map((l) => `.${l.alias}`));
    for (const a of aliase) {
      expect(attr(a, 'targetActivity')).toBe('.MainActivity');
      expect(a).toContain('android.intent.category.LAUNCHER');
    }
    expect(aliase.filter((a) => attr(a, 'enabled') === 'true').map((a) => attr(a, 'name'))).toEqual(['.LogoHerbst']);
    expect(attr(aliase[0], 'icon')).toBe('@mipmap/ic_launcher');
    expect(attr(aliase[1], 'icon')).toBe('@mipmap/ic_launcher_winter');
    expect(attr(aliase[1], 'roundIcon')).toBe('@mipmap/ic_launcher_winter_round');
  });

  it('MainActivity selbst hat keinen Launcher-Eintrag mehr (sonst zwei Symbole)', () => {
    const main = /<activity\b[\s\S]*?<\/activity>/.exec(manifest)?.[0] ?? '';
    expect(main).toContain('android:name=".MainActivity"');
    expect(main).not.toContain('LAUNCHER');
  });

  it('das Plugin kennt dieselben Aliase', () => {
    const liste = /ALIASE = Arrays\.asList\(([^)]*)\)/.exec(plugin)?.[1] ?? '';
    expect(liste.split(',').map((s) => s.trim().replace(/"/g, ''))).toEqual(logoListe().map((l) => l.alias));
  });
});

describe('Laden und Übernehmen', () => {
  it('ohne gespeicherte Wahl: Herbst (Web und Android mit Standard-Alias)', async () => {
    expect(await logoLaden(new InMemoryEinstellungRepository(), webLogoWechsler)).toBe('herbst');
    expect(await logoLaden(new InMemoryEinstellungRepository(), wechslerAttrappe('LogoHerbst'))).toBe('herbst');
  });

  it('gespeicherte Wahl gilt über Neustart', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('logo', 'winter');
    expect(await logoLaden(repo, webLogoWechsler)).toBe('winter');
    expect(await logoLaden(repo, wechslerAttrappe('LogoWinter'))).toBe('winter');
  });

  it('Android: weicht das tatsächlich aktive Icon ab, gilt es und wird nachgespeichert', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('logo', 'herbst');
    expect(await logoLaden(repo, wechslerAttrappe('LogoWinter'))).toBe('winter');
    expect(await repo.lesen('logo')).toBe('winter');
  });

  it('Android: Fehler beim Abfragen des Icons fällt auf die gespeicherte Wahl zurück', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('logo', 'winter');
    const w = wechslerAttrappe();
    w.aktiv = async () => {
      throw new Error('kaputt');
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await logoLaden(repo, w)).toBe('winter');
    warn.mockRestore();
  });

  it('Übernehmen speichert und fordert genau einmal den Wechsel an; das aktive Logo ändert nichts', async () => {
    const repo = new InMemoryEinstellungRepository();
    const w = wechslerAttrappe('LogoHerbst');
    expect(await logoUebernehmen('herbst', 'herbst', repo, w)).toBe(false);
    expect(w.setzen).not.toHaveBeenCalled();
    expect(await repo.lesen('logo')).toBeUndefined();

    expect(await logoUebernehmen('winter', 'herbst', repo, w)).toBe(true);
    expect(w.setzen).toHaveBeenCalledTimes(1);
    expect(w.setzen).toHaveBeenLastCalledWith('LogoWinter');
    expect(await repo.lesen('logo')).toBe('winter');

    expect(await logoUebernehmen('herbst', 'winter', repo, w)).toBe(true);
    expect(w.setzen).toHaveBeenCalledTimes(2);
    expect(w.setzen).toHaveBeenLastCalledWith('LogoHerbst');
  });

  it('nicht vorhandenes Logo wird nicht übernommen', async () => {
    const repo = new InMemoryEinstellungRepository();
    const w = wechslerAttrappe();
    expect(await logoUebernehmen('sommer', 'herbst', repo, w)).toBe(false);
    expect(w.setzen).not.toHaveBeenCalled();
  });
});

describe('Profil: Zeile und Fenster „Logo“', () => {
  afterEach(cleanup);
  const text = (sel: string) => (document.querySelector(sel)?.textContent ?? '').replace(/\s+/g, ' ').trim();
  async function tippe(el: Element | null) {
    await act(async () => {
      fireEvent.click(el!);
      await new Promise((r) => setTimeout(r, 10));
    });
  }

  it('Zeile „Logo“ vor „Versionsinfo“, Antippen öffnet das Fenster, Wahl übernimmt und wechselt einmal', async () => {
    const repo = new InMemoryEinstellungRepository();
    const w = wechslerAttrappe('LogoHerbst');
    render(
      <ProfilAnsicht
        einstellungRepository={repo}
        logoWechsler={w}
        profilRepository={new InMemoryProfilRepository()}
        repository={new InMemoryBookRepository()}
      />,
    );
    const zeilen = [...document.querySelectorAll('[data-profil-karte] [data-profil-zeile]')].map((z) => z.getAttribute('data-profil-zeile'));
    expect(zeilen).toEqual(['design', 'hintergrundbild', 'regalbretter', 'charakterkarten', 'buchschatten', 'deine-startseite', 'logo', 'autorennamen', 'versionsinfo']);
    await vi.waitFor(() => expect(text('[data-logo-anzeige]')).toBe('Herbst ›'));

    await tippe(document.querySelector('[data-profil-zeile="logo"]'));
    expect(text('[data-logo-titel]')).toBe('Logo');
    expect([...document.querySelectorAll('[data-logo-name]')].map((n) => n.textContent)).toEqual(['Herbst', 'Winter']);
    expect(document.querySelector('[data-logo="herbst"] [data-haken]')).not.toBeNull();
    expect(text('[data-logo-hinweis]')).toBe(logoHinweis(true));

    await tippe(document.querySelector('[data-logo="herbst"]'));
    expect(w.setzen).not.toHaveBeenCalled();
    await tippe(document.querySelector('[data-logo="winter"]'));
    expect(document.querySelector('[data-logo="winter"] [data-haken]')).not.toBeNull();
    expect(document.querySelector('[data-logo="herbst"] [data-haken]')).toBeNull();
    expect(w.setzen).toHaveBeenCalledTimes(1);
    expect(w.setzen).toHaveBeenCalledWith('LogoWinter');
    expect(await repo.lesen('logo')).toBe('winter');

    await tippe(document.querySelector('[data-logo-schliessen]'));
    expect(document.querySelector('[data-fenster-logo]')).toBeNull();
    expect(text('[data-logo-anzeige]')).toBe('Winter ›');
  });

  it('Web-Build: Hinweis „nur in der Android-App“', async () => {
    render(<ProfilAnsicht einstellungRepository={new InMemoryEinstellungRepository()} logoWechsler={webLogoWechsler} repository={new InMemoryBookRepository()} profilRepository={new InMemoryProfilRepository()} />);
    await tippe(document.querySelector('[data-profil-zeile="logo"]'));
    expect(text('[data-logo-hinweis]')).toBe('Das App-Symbol wechselt nur in der Android-App.');
  });
});
