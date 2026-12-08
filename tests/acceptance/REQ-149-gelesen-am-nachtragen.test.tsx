/**
 * Akzeptanztests REQ-149 – Menü „Aktuelle Seite“: Zeile „Gelesen am“ mit Monatsansicht, Fortschritt für einen
 * früheren Tag nachtragen, Wirkung auf Statistik, Lesetage, Serie und Kalender.
 *
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler: [data-gelesen-am] (Zeile), [data-gelesen-am-wert],
 * [data-kalender][data-kalender-monat], [data-kalender-titel], [data-kalender-zurueck], [data-kalender-vor],
 * [data-kalender-tag="JJJJ-MM-TT"] mit data-heute/data-gewaehlt/data-sitzung/data-gesperrt (nur wenn zutreffend),
 * [data-kalender-kreis], [data-kalender-punkt]; Fehlerfeld aria-invalid bzw. data-fehler (wie REQ-063).
 * Buchdetails: Standard-Speicher auf fake-indexeddb, feste Uhr über `jetzt`. Startseite: In-Memory-Repositories.
 * Statistik: über die öffentlichen Fachfunktionen aus `@/domain/statistik` mit dem gespeicherten Buch.
 * jsdom hat kein Layout: „gemessen“ (AK-4) = Breite/Höhe aus den Stilangaben und Lage im Baum.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { jahreskalender, kalender, kennzahlen, lesetage, seitenJeTag, serie, zeitraumFuer } from '@/domain/statistik';
import StartAnsicht from '@/start/StartAnsicht';
import type { BookRepository, ImageStore } from '@/storage';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { farbVariablen } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Komp = ComponentType<Record<string, unknown>>;
const W = { timeout: 4000 };
/** Heute: Montag, 07.12.2026, 15:30 lokale Zeit. */
let uhr = new Date(2026, 11, 7, 15, 30);
const jetzt = () => new Date(uhr.getTime());
beforeEach(() => {
  uhr = new Date(2026, 11, 7, 15, 30);
});
const um = (t: number, h = 12, monat = 11, jahr = 2026) => new Date(jahr, monat, t, h).toISOString();
const MITTAG = (t: number, monat = 11, jahr = 2026) => new Date(jahr, monat, t, 12, 0, 0, 0).toISOString();
const buch = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', status: 'am_lesen', seitenanzahl: 400, ...f });
const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();

async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}

// ----------------------------------------------------------------------------- Buchdetails
let repo: BookRepository;
async function details(b: Buch) {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const BD = (await import('@/views/BuchDetails')).default as unknown as Komp;
  repo = st.createBookRepository();
  await repo.save(b);
  render(
    <div data-testwurzel="" style={farbVariablen() as CSSProperties}>
      <BD buchId={b.id} bildquelle={{ scannen: async () => null, galerie: async () => null }} bildspeicher={bilder} onZurueck={() => {}} jetzt={jetzt} />
    </div>,
  );
  const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(d.querySelector('[data-statuspille]')).not.toBeNull(), W);
  await warte(10);
  return d;
}
const gespeichert = async (id: string) => (await repo.get(id))!;

// ----------------------------------------------------------------------------- Startseite
let startRepo: InMemoryBookRepository;
async function startseite(b: Buch) {
  startRepo = new InMemoryBookRepository();
  await startRepo.save(b);
  render(
    <StartAnsicht
      repository={startRepo}
      bildspeicher={new InMemoryImageStore()}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      profilRepository={new InMemoryProfilRepository()}
      einstellungRepository={new InMemoryEinstellungRepository()}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={jetzt}
    />,
  );
  await vi.waitFor(() => expect(screen.queryAllByRole('progressbar', { name: 'Lesefortschritt' }).length).toBeGreaterThan(0), W);
  await warte(40);
}

// ----------------------------------------------------------------------------- Menü „Aktuelle Seite“
const menue = () => screen.queryByRole('dialog', { name: 'Aktuelle Seite' });
async function oeffneMenue(root: ParentNode = document) {
  const balken = within(root as HTMLElement).getAllByRole('progressbar', { name: 'Lesefortschritt' })[0] ?? q('[role="progressbar"]', root);
  await tippe(balken);
  return (await screen.findByRole('dialog', { name: 'Aktuelle Seite' }, W)) as HTMLElement;
}
const feld = (d: HTMLElement) => (within(d).queryByRole('textbox', { name: 'Aktuelle Seite' }) ?? within(d).getByRole('textbox', { name: 'Prozent' })) as HTMLInputElement;
const zeile = (d: ParentNode = document) => q('[data-gelesen-am]', d);
const zeileWert = (d: ParentNode = document) => norm(q('[data-gelesen-am-wert]', d)?.textContent);
/** Monatsansicht im Menü (die Startseite hat eigene Elemente mit data-kalender, daher im Menü gesucht). */
const kal = () => (menue() ? q('[data-kalender]', menue()!) : null);
const tagEl = (t: string) => q<HTMLButtonElement>(`[data-kalender-tag="${t}"]`, menue() ?? document);
const dez = (t: number) => `2026-12-${String(t).padStart(2, '0')}`;
async function waehle(tag: string) {
  if (!kal()) await tippe(zeile());
  // ggf. in den Monat des Tages zurückblättern
  for (let i = 0; i < 24 && !tagEl(tag); i++) await tippe(q('[data-kalender-zurueck]', menue()!));
  await tippe(tagEl(tag));
}
async function eintragenUndSichern(d: HTMLElement, wert: string) {
  await act(async () => void fireEvent.change(feld(d), { target: { value: wert } }));
  await tippe(within(d).getByRole('button', { name: 'Sichern' }));
  await warte(60);
}
const markiert = (el: Element) => el.getAttribute('aria-invalid') === 'true' || el.getAttribute('data-fehler') === 'true';

// =============================================================================
describe('REQ-149 Gelesen am / Nachtragen', () => {
  describe('AK-1 Zeile „Gelesen am“, Standard heute', () => {
    it('[REQ-149/AK-1] Buchdetails: direkt unter dem Eingabefeld die Zeile „Gelesen am“ mit „Heute“', async () => {
      await details(buch());
      const d = await oeffneMenue();
      const z = zeile(d)!;
      expect(z).not.toBeNull();
      expect(norm(z.textContent)).toMatch(/^Gelesen am/);
      expect(zeileWert(d)).toBe('Heute');
      // direkt unter dem Eingabefeld: kein anderes Bedienelement dazwischen
      const alle = qa('input, button, [data-gelesen-am]', d);
      expect(alle.indexOf(z)).toBe(alle.indexOf(feld(d)) + 1);
      expect(kal(), 'Monatsansicht zu Beginn zugeklappt').toBeNull();
    });

    it('[REQ-149/AK-1] Buchdetails: 05.12. gewählt, ohne Sichern geschlossen → beim erneuten Öffnen wieder „Heute“, nichts gespeichert', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3), seite: 100 }] });
      await details(b);
      let d = await oeffneMenue();
      await waehle(dez(5));
      expect(zeileWert(d)).toBe('05.12.2026');
      await tippe(within(d).getByRole('button', { name: 'Schließen' }));
      await vi.waitFor(() => expect(menue()).toBeNull(), W);
      d = await oeffneMenue();
      expect(zeileWert(d)).toBe('Heute');
      expect((await gespeichert(b.id)).sitzungen).toHaveLength(1);
    });

    it('[REQ-149/AK-1] Startseite (REQ-102): Zeile „Gelesen am“ mit „Heute“; nach Wahl 05.12. und Schließen wieder „Heute“', async () => {
      await startseite(buch({ aktuelleSeite: 42 }));
      let d = await oeffneMenue();
      expect(zeile(d)).not.toBeNull();
      expect(zeileWert(d)).toBe('Heute');
      await waehle(dez(5));
      expect(zeileWert(d)).toBe('05.12.2026');
      await tippe(within(d).getByRole('button', { name: 'Schließen' }));
      await vi.waitFor(() => expect(menue()).toBeNull(), W);
      d = await oeffneMenue();
      expect(zeileWert(d)).toBe('Heute');
    });
  });

  describe('AK-2 Monatsansicht', () => {
    const b2 = () => buch({ aktuelleSeite: 120, sitzungen: [{ zeitpunkt: um(2, 9), seite: 50 }, { zeitpunkt: um(5, 21), seite: 120 }] });

    it('[REQ-149/AK-2] „Gelesen am“ antippen → „Dezember 2026“ mit ‹ ›, 07.12. umrandet, Punkte am 02. und 05., 08.–31. gesperrt, › nicht bedienbar', async () => {
      await details(b2());
      await oeffneMenue();
      await tippe(zeile());
      expect(kal()).not.toBeNull();
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('Dezember 2026');
      expect(norm(q('[data-kalender-zurueck]')?.textContent)).toBe('‹');
      expect(norm(q('[data-kalender-vor]')?.textContent)).toBe('›');
      expect(qa('[data-kalender-tag]')).toHaveLength(31);
      expect(tagEl(dez(7))).toHaveAttribute('data-heute', 'true');
      expect(qa('[data-kalender-tag][data-heute]')).toHaveLength(1);
      expect(qa('[data-kalender-tag][data-sitzung]').map((e) => e.getAttribute('data-kalender-tag'))).toEqual([dez(2), dez(5)]);
      expect(q('[data-kalender-punkt]', tagEl(dez(2))!)).not.toBeNull();
      expect(q('[data-kalender-punkt="true"]', tagEl(dez(3))!)).toBeNull();
      for (let t = 1; t <= 31; t++) {
        if (t <= 7) {
          expect(tagEl(dez(t))).not.toBeDisabled();
          expect(tagEl(dez(t))).not.toHaveAttribute('data-gesperrt');
        } else {
          expect(tagEl(dez(t))).toBeDisabled();
          expect(tagEl(dez(t))).toHaveAttribute('data-gesperrt');
        }
      }
      expect(q('[data-kalender-vor]')).toBeDisabled();
      await tippe(q('[data-kalender-vor]'));
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('Dezember 2026');
    });

    it('[REQ-149/AK-2] nach „‹“ „November 2026“, alle 30 Tage wählbar, › wieder bedienbar und zurück nach Dezember', async () => {
      await details(b2());
      await oeffneMenue();
      await tippe(zeile());
      await tippe(q('[data-kalender-zurueck]'));
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('November 2026');
      expect(qa('[data-kalender-tag]')).toHaveLength(30);
      expect(qa('[data-kalender-tag][data-gesperrt]')).toHaveLength(0);
      for (const t of qa<HTMLButtonElement>('[data-kalender-tag]')) expect(t).not.toBeDisabled();
      expect(qa('[data-kalender-tag][data-heute]')).toHaveLength(0);
      expect(q('[data-kalender-vor]')).not.toBeDisabled();
      await tippe(q('[data-kalender-vor]'));
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('Dezember 2026');
    });

    it('[REQ-149/AK-2] Wochentage ab Montag; der 01.12.2026 (Dienstag) steht in der zweiten Spalte', async () => {
      await details(b2());
      await oeffneMenue();
      await tippe(zeile());
      const kopf = norm(kal()!.textContent);
      expect(kopf.toUpperCase()).toMatch(/MO\s*DI\s*MI\s*DO\s*FR\s*SA\s*SO/);
      expect(tagEl(dez(1))!.style.gridColumnStart).toBe('2');
    });

    it('[REQ-149/AK-2] Grenzfall Jahreswechsel: heute 02.01.2027 → „‹“ zeigt „Dezember 2026“, Januar: 03.–31. gesperrt', async () => {
      uhr = new Date(2027, 0, 2, 9, 0);
      await details(buch());
      await oeffneMenue();
      await tippe(zeile());
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('Januar 2027');
      expect(qa('[data-kalender-tag][data-gesperrt]')).toHaveLength(29);
      expect(tagEl('2027-01-02')).not.toBeDisabled();
      expect(tagEl('2027-01-03')).toBeDisabled();
      await tippe(q('[data-kalender-zurueck]'));
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('Dezember 2026');
      expect(qa('[data-kalender-tag][data-gesperrt]')).toHaveLength(0);
    });

    it('[REQ-149/AK-2] erneutes Antippen der Zeile klappt die Monatsansicht zu', async () => {
      await details(b2());
      await oeffneMenue();
      await tippe(zeile());
      expect(kal()).not.toBeNull();
      await tippe(zeile());
      expect(kal()).toBeNull();
    });
  });

  describe('AK-3 Tag wählen', () => {
    it('[REQ-149/AK-3] 06.12. antippen → „06.12.2026“, Monatsansicht zugeklappt; erneut aufgeklappt ist der 06. gewählt', async () => {
      await details(buch());
      const d = await oeffneMenue();
      await tippe(zeile());
      await tippe(tagEl(dez(6)));
      expect(zeileWert(d)).toBe('06.12.2026');
      expect(kal()).toBeNull();
      await tippe(zeile());
      expect(tagEl(dez(6))).toHaveAttribute('data-gewaehlt', 'true');
      expect(qa('[data-kalender-tag][data-gewaehlt]')).toHaveLength(1);
      expect(tagEl(dez(7))).toHaveAttribute('data-heute', 'true');
      expect(tagEl(dez(7))).not.toHaveAttribute('data-gewaehlt');
    });

    it('[REQ-149/AK-3] gesperrter 10.12. antippen → „Heute“ bleibt gewählt', async () => {
      await details(buch());
      const d = await oeffneMenue();
      await tippe(zeile());
      await tippe(tagEl(dez(10)));
      expect(zeileWert(d)).toBe('Heute');
      if (kal()) expect(tagEl(dez(7))).toHaveAttribute('data-gewaehlt', 'true');
      expect(tagEl(dez(10)) === null || !tagEl(dez(10))!.hasAttribute('data-gewaehlt')).toBe(true);
    });

    it('[REQ-149/AK-3] Tag im Vormonat (30.11.) wählen → „30.11.2026“; Aufklappen zeigt den Monat des gewählten Datums', async () => {
      await details(buch());
      const d = await oeffneMenue();
      await waehle('2026-11-30');
      expect(zeileWert(d)).toBe('30.11.2026');
      await tippe(zeile());
      expect(norm(q('[data-kalender-titel]')?.textContent)).toBe('November 2026');
      expect(tagEl('2026-11-30')).toHaveAttribute('data-gewaehlt', 'true');
    });

    it('[REQ-149/AK-3] heute erneut gewählt → wieder „Heute“', async () => {
      await details(buch());
      const d = await oeffneMenue();
      await waehle(dez(6));
      await waehle(dez(7));
      expect(zeileWert(d)).toBe('Heute');
    });
  });

  describe('AK-4 Kreisrund und rechtsbündig', () => {
    it('[REQ-149/AK-4] heute, gewählter Tag und Punkt: Breite = Höhe, rund; Monatsansicht ≤ 85 %, rechtsbündig unter der Zeile', async () => {
      await details(buch({ aktuelleSeite: 50, sitzungen: [{ zeitpunkt: um(2), seite: 50 }] }));
      await oeffneMenue();
      await waehle(dez(5));
      await tippe(zeile());
      const pruefe = (el: HTMLElement | null, name: string) => {
        expect(el, name).not.toBeNull();
        const w = el!.style.width;
        const h = el!.style.height;
        expect(w, `${name}: Breite gesetzt`).toMatch(/px$/);
        expect(Math.abs(parseFloat(w) - parseFloat(h)), `${name}: Breite = Höhe`).toBeLessThanOrEqual(0.5);
        expect(el!.style.borderRadius, `${name}: rund`).toBe('50%');
        // nicht durch Polster/Rand verzerrt: Rand liegt innerhalb (border-box) oder fehlt
        if (el!.style.borderWidth || el!.style.border) expect(el!.style.boxSizing).toBe('border-box');
        expect(el!.style.paddingLeft || '0px').toBe(el!.style.paddingTop || '0px');
      };
      pruefe(q('[data-kalender-kreis]', tagEl(dez(7))!), 'heute');
      pruefe(q('[data-kalender-kreis]', tagEl(dez(5))!), 'gewählt');
      pruefe(q('[data-kalender-punkt]', tagEl(dez(2))!), 'Punkt');
      for (const el of qa('[data-kalender-kreis], [data-kalender-punkt]')) expect(el.style.width).toBe(el.style.height);
      // gewählt gefüllt, andere Tage nicht
      expect(q<HTMLElement>('[data-kalender-kreis]', tagEl(dez(5))!)!.style.backgroundColor).not.toMatch(/^(|transparent)$/);
      expect(q<HTMLElement>('[data-kalender-kreis]', tagEl(dez(3))!)!.style.backgroundColor).toMatch(/^(|transparent)$/);
      // heute umrandet
      expect(q<HTMLElement>('[data-kalender-kreis]', tagEl(dez(7))!)!.style.border).not.toMatch(/transparent|none|^$/);

      const k = kal()!;
      const z = zeile()!;
      // schmaler als das Menü: Breite in % höchstens 85
      expect(k.style.width).toMatch(/%$/);
      expect(parseFloat(k.style.width)).toBeLessThanOrEqual(85);
      expect(parseFloat(k.style.width)).toBeGreaterThan(0);
      // rechtsbündig: gleicher Behälter wie die Zeile, Zeile volle Breite, Ansicht mit margin-left: auto und ohne rechten Abstand
      expect(k.parentElement).toBe(z.parentElement);
      expect(z.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(z.style.width).toBe('100%');
      expect(['0', '0px', '']).toContain(z.style.marginRight);
      expect(k.style.marginLeft).toBe('auto');
      expect(['0', '0px', '']).toContain(k.style.marginRight);
      expect(['', 'none']).toContain(k.style.float);
      expect(['', 'static', 'relative']).toContain(k.style.position);
    });
  });

  describe('AK-5 Nachtragen ohne spätere Sitzung', () => {
    it('[REQ-149/AK-5] Seite 100 (03.12.), 05.12. gewählt, 150 → aktuelle Seite 150, neue Sitzung 05.12. 12:00 mit 150', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 19), seite: 100 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(5));
      await eintragenUndSichern(d, '150');
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(150);
      expect(g.sitzungen).toHaveLength(2);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(5), seite: 150 });
      expect(new Date(g.sitzungen!.find((s) => s.seite === 150)!.zeitpunkt).getHours()).toBe(12);
    });

    it('[REQ-149/AK-5] heute (Standard) bleibt wie REQ-024: Sitzung mit dem Zeitpunkt des Sicherns, aktuelle Seite neu', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 19), seite: 100 }] });
      await details(b);
      const d = await oeffneMenue();
      await eintragenUndSichern(d, '160');
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(160);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: jetzt().toISOString(), seite: 160 });
    });

    it('[REQ-149/AK-5] früherer Tag ohne Steigerung (90 < 100): Fortschritt 90, keine neue Sitzung (REQ-024)', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 19), seite: 100 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(5));
      await eintragenUndSichern(d, '90');
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(90);
      expect(g.sitzungen).toHaveLength(1);
    });

    it('[REQ-149/AK-5] Startseite: 05.12. gewählt, 150 → aktuelle Seite 150, Sitzung 05.12. 12:00', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 19), seite: 100 }] });
      await startseite(b);
      const d = await oeffneMenue();
      await waehle(dez(5));
      await eintragenUndSichern(d, '150');
      expect(menue()).toBeNull();
      const g = (await startRepo.get(b.id))!;
      expect(g.aktuelleSeite).toBe(150);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(5), seite: 150 });
    });

    it('[REQ-149/AK-5] Fall A, leeres Feld: Fortschritt wird entfernt (REQ-024/REQ-093)', async () => {
      const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 19), seite: 100 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(5));
      await eintragenUndSichern(d, '');
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBeUndefined();
      expect(g.sitzungen).toHaveLength(1);
    });
  });

  describe('AK-6 Nachtrag zwischen Sitzungen', () => {
    const ceo = () => buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });

    it('[REQ-149/AK-6] 180 (05.12.), 250 (heute); 06.12. mit 214 → aktuelle Seite bleibt 250, Sitzung 06.12. 12:00 mit 214', async () => {
      const b = ceo();
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '214');
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(250);
      expect(g.sitzungen).toHaveLength(3);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(6), seite: 214 });
      // Anzeige in den Buchdetails bleibt 250 / 400
      expect(norm(q('[data-fortschritt-text]')?.textContent)).toBe('250 / 400');
    });

    it.each([181, 250])('[REQ-149/AK-6] Grenzwert %i (knapp über der Sitzung davor bzw. gleich der danach) ist gültig', async (wert) => {
      const b = ceo();
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, String(wert));
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(250);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(6), seite: wert });
    });

    it('[REQ-149/AK-6] Nachtrag vor der ersten Sitzung (04.12., 100): gültig, aktuelle Seite bleibt', async () => {
      const b = ceo();
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(4));
      await eintragenUndSichern(d, '100');
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(250);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(4), seite: 100 });
    });

    it('[REQ-149/AK-6] Startseite: Nachtrag 06.12. mit 214 → aktuelle Seite bleibt 250', async () => {
      const b = ceo();
      await startseite(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '214');
      expect(menue()).toBeNull();
      const g = (await startRepo.get(b.id))!;
      expect(g.aktuelleSeite).toBe(250);
      expect(g.sitzungen).toContainEqual({ zeitpunkt: MITTAG(6), seite: 214 });
    });

    it('[REQ-149/AK-6] leeres Feld bei Nachtrag: nichts gespeichert, Menü schließt, aktuelle Seite bleibt 250', async () => {
      const b = ceo();
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '');
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.aktuelleSeite).toBe(250);
      expect(g.sitzungen).toHaveLength(2);
    });
  });

  describe('AK-7 Statistik rechnet in zeitlicher Reihenfolge', () => {
    async function nachAK6(): Promise<Buch> {
      const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '214');
      return gespeichert(b.id);
    }

    it('[REQ-149/AK-7] Seiten je Tag: 05.12. 180, 06.12. 34, 07.12. 36; Monat Dezember 250 Seiten', async () => {
      const g = await nachAK6();
      // Reihenfolge des Anlegens ist 05., 07., 06. – gerechnet wird zeitlich
      expect(g.sitzungen!.map((s) => s.seite)).toEqual([180, 250, 214]);
      const s = seitenJeTag([g]);
      expect(s.get(dez(5))?.inSessions).toBe(180);
      expect(s.get(dez(6))?.inSessions).toBe(34);
      expect(s.get(dez(7))?.inSessions).toBe(36);
      expect(kennzahlen([g], zeitraumFuer('monat', jetzt())).seiten).toBe(250);
      // Woche Mo 30.11.–So 06.12.: 180 + 34; Woche ab Mo 07.12.: 36
      expect(kennzahlen([g], zeitraumFuer('woche', new Date(2026, 11, 6, 12))).seiten).toBe(214);
      expect(kennzahlen([g], zeitraumFuer('woche', jetzt())).seiten).toBe(36);
    });

    it('[REQ-149/AK-7] 06.12. ist Lesetag, Serie 3 Tage, Kalender zeigt das Buch am 06.12., Jahreskalender ebenso', async () => {
      const g = await nachAK6();
      const z = zeitraumFuer('monat', jetzt());
      expect(lesetage([g], z).gelesen).toBe(3);
      expect(serie([g], jetzt())).toBe(3);
      const k = kalender([g], z, jetzt());
      expect(k.tage.find((t) => t.schluessel === dez(6))?.gelesen).toBe(true);
      expect(k.tage.find((t) => t.schluessel === dez(6))?.buch?.id).toBe(g.id);
      const dezember = jahreskalender([g], 2026, jetzt())[11];
      expect(dezember.tage.find((t) => t.schluessel === dez(6))?.gelesen).toBe(true);
    });

    it('[REQ-149/AK-7] Grenzfall: ohne Nachtrag wäre der 06.12. kein Lesetag und die Serie kürzer (Nachtrag schließt die Lücke)', async () => {
      const ohne = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
      expect(lesetage([ohne], zeitraumFuer('monat', jetzt())).gelesen).toBe(2);
      expect(serie([ohne], jetzt())).toBe(1);
      expect(seitenJeTag([ohne]).get(dez(7))?.inSessions).toBe(70);
    });

    it('[REQ-149/AK-7] Monatsansicht im Menü zeigt danach einen Punkt am 06.12.', async () => {
      await nachAK6();
      await oeffneMenue();
      await tippe(zeile());
      expect(qa('[data-kalender-tag][data-sitzung]').map((e) => e.getAttribute('data-kalender-tag'))).toEqual([dez(5), dez(6), dez(7)]);
    });
  });

  describe('AK-8 Ungültiger Nachtrag', () => {
    it.each(['260', '170', '180', '0'])('[REQ-149/AK-8] 06.12. mit %s → Feld hervorgehoben, Menü offen, keine Sitzung, aktuelle Seite 250', async (wert) => {
      const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, wert);
      expect(menue()).not.toBeNull();
      expect(markiert(feld(d))).toBe(true);
      const g = await gespeichert(b.id);
      expect(g.sitzungen).toHaveLength(2);
      expect(g.aktuelleSeite).toBe(250);
      // nach Korrektur auf einen gültigen Wert wird gespeichert
      await eintragenUndSichern(d, '200');
      expect(menue()).toBeNull();
      expect((await gespeichert(b.id)).sitzungen).toContainEqual({ zeitpunkt: MITTAG(6), seite: 200 });
    });

    it('[REQ-149/AK-8] ohne vorherige Sitzung muss der Wert größer als 0 sein: 0 ungültig, 1 gültig', async () => {
      const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(7, 8), seite: 250 }] });
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '0');
      expect(menue()).not.toBeNull();
      expect(markiert(feld(d))).toBe(true);
      expect((await gespeichert(b.id)).sitzungen).toHaveLength(1);
      await eintragenUndSichern(d, '1');
      expect(menue()).toBeNull();
      expect((await gespeichert(b.id)).sitzungen).toContainEqual({ zeitpunkt: MITTAG(6), seite: 1 });
    });

    it('[REQ-149/AK-8] Startseite: 260 → Feld hervorgehoben, Menü offen, nichts gespeichert', async () => {
      const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
      await startseite(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, '260');
      expect(menue()).not.toBeNull();
      expect(markiert(feld(d))).toBe(true);
      const g = (await startRepo.get(b.id))!;
      expect(g.sitzungen).toHaveLength(2);
      expect(g.aktuelleSeite).toBe(250);
    });
  });

  describe('AK-9 Modus „%“', () => {
    const proz = () => buch({ fortschrittsmodus: 'prozent', fortschrittProzent: 50, sitzungen: [{ zeitpunkt: um(7, 8), seite: 200 }] });

    it('[REQ-149/AK-9] Sitzung heute 50 %; gestern 30 → Prozentwert bleibt 50, gestern Sitzung mit 30 % (Seite 120), Statistik 120/80', async () => {
      const b = proz();
      await details(b);
      const d = await oeffneMenue();
      expect(within(d).getByRole('textbox', { name: 'Prozent' })).toBeInTheDocument();
      await waehle(dez(6));
      await eintragenUndSichern(d, '30');
      expect(menue()).toBeNull();
      const g = await gespeichert(b.id);
      expect(g.fortschrittProzent).toBe(50);
      expect(g.fortschrittsmodus).toBe('prozent');
      const neu = g.sitzungen!.find((s) => s.zeitpunkt === MITTAG(6));
      expect(neu, 'Sitzung am 06.12. 12:00').toBeDefined();
      expect(neu!.seite).toBe(120);
      const s = seitenJeTag([g]);
      expect(s.get(dez(6))?.inSessions).toBe(120);
      expect(s.get(dez(7))?.inSessions).toBe(80);
    });

    it.each([
      ['50', true],
      ['51', false],
      ['0', false],
    ])('[REQ-149/AK-9] Grenze im Modus „%%“: gestern %s → gültig: %s', async (wert, ok) => {
      const b = proz();
      await details(b);
      const d = await oeffneMenue();
      await waehle(dez(6));
      await eintragenUndSichern(d, wert);
      const g = await gespeichert(b.id);
      expect(g.fortschrittProzent).toBe(50);
      expect(g.sitzungen).toHaveLength(ok ? 2 : 1);
      expect(menue() === null).toBe(ok);
      if (!ok) expect(markiert(feld(d))).toBe(true);
    });
  });
});
