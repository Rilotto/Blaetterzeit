/**
 * Akzeptanztests REQ-155 – Blatt „„Für dich“ anpassen“: Reihenfolge der Abschnitte per Griff „≡“ ändern.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (0.16.1, Paket C):
 *  - Zeile div[data-fuer-dich-zeile=<id>] mit data-gezogen; Griff div[role=button][data-fuer-dich-griff=<id>],
 *    aria-label „„<Titel>“ verschieben“, Icon svg[data-symbol="griff"]; Haken button[role=checkbox][data-fuer-dich-abschnitt]
 *  - Ziehen: pointerDown/Move/Up mit clientY am Griff, Raster FUER_DICH_ZEILEN_RASTER, Platzwechsel ab halbem Raster;
 *    Pfeiltasten hoch/runter am Griff
 *  - Speicher: EinstellungRepository, Schlüssel „fuerDichReihenfolge“
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { buecherAbschnitte } from '@/buecher/abschnitte';
import { FUER_DICH_ZEILEN_RASTER } from '@/buecher/BlattFuerDich';
import { InMemoryEinstellungRepository } from '@/storage';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

const TITEL = '„Für dich“ anpassen';
const R = FUER_DICH_ZEILEN_RASTER;
const STANDARD = ['Noch zu lesen', 'Sagas', 'Sammlungen', 'Alle Bücher'];
const ID: Record<string, string> = {
  'Noch zu lesen': 'noch-zu-lesen',
  Sagas: 'sagas',
  Sammlungen: 'sammlungen',
  'Alle Bücher': 'alle-buecher',
  Neu: 'neu',
};

const blatt = () => screen.queryByRole('dialog', { name: TITEL });
const zeile = (name: string) => within(blatt()!).getByRole('checkbox', { name });
const haken = (name: string) => zeile(name).getAttribute('aria-checked');
const griff = (name: string) => blatt()!.querySelector<HTMLElement>(`[data-fuer-dich-griff="${ID[name]}"]`)!;
const blattFolge = () =>
  Array.from(blatt()!.querySelectorAll<HTMLElement>('[data-fuer-dich-zeile]')).map(
    (z) => z.querySelector('[data-fuer-dich-name]')?.textContent,
  );
const seite = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-seite="buecher"] > section')).map((s) => s.getAttribute('aria-label'));
const filterBtn = () => screen.getByRole('button', { name: 'Filter und Einstellungen' });

async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 10));
  });
}
async function oeffne() {
  await tippe(filterBtn());
  await waitFor(() => expect(blatt()).not.toBeNull());
}
async function speichern() {
  await tippe(blatt()!.querySelector('[data-fuer-dich-speichern]')!);
}
async function schliessenX() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
  await waitFor(() => expect(blatt()).toBeNull());
}
async function zeige(repo = new InMemoryEinstellungRepository(), extra: Record<string, unknown> = {}) {
  render(<BuecherAnsicht buecher={[]} einstellungRepository={repo} {...extra} />);
  await warte();
  return repo;
}
async function startApp(repo: InMemoryEinstellungRepository) {
  render(<App einstellungRepository={repo} />);
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Bücher' }));
  await warte(30);
}
async function neustart(repo: InMemoryEinstellungRepository) {
  await warte(30);
  cleanup();
  await startApp(repo);
}
/** Zieht die Zeile `name` am Griff um `dy` px (negativ = nach oben) und lässt los. */
async function ziehe(name: string, dy: number) {
  const g = griff(name);
  // jedes Ereignis einzeln wie auf dem Gerät (eigene Aufgabe je Ereignis)
  fireEvent.pointerDown(g, { clientY: 400, pointerId: 7, button: 0 });
  fireEvent.pointerMove(g, { clientY: 400 + dy / 2, pointerId: 7 });
  fireEvent.pointerMove(g, { clientY: 400 + dy, pointerId: 7 });
  fireEvent.pointerUp(g, { clientY: 400 + dy, pointerId: 7 });
  await warte(10);
}
async function taste(name: string, key: 'ArrowUp' | 'ArrowDown') {
  await act(async () => {
    fireEvent.keyDown(griff(name), { key });
    await new Promise((r) => setTimeout(r, 10));
  });
}

describe('REQ-155 Reihenfolge der Abschnitte in „Für dich“', () => {
  // ---------------------------------------------------------------- AK-1
  describe('AK-1 Griff vor jedem Abschnitt', () => {
    it('[REQ-155/AK-1] ohne gespeicherte Reihenfolge: je Zeile Griff „≡“ vor dem Namen und weiterhin ein Haken', async () => {
      await zeige();
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      for (const name of STANDARD) {
        const z = blatt()!.querySelector<HTMLElement>(`[data-fuer-dich-zeile="${ID[name]}"]`)!;
        const g = within(z).getByRole('button', { name: `„${name}“ verschieben` });
        expect(g).toHaveAttribute('data-fuer-dich-griff', ID[name]);
        expect(g.querySelector('svg[data-symbol="griff"]')).not.toBeNull();
        const h = within(z).getByRole('checkbox', { name });
        expect(h).toHaveAttribute('aria-checked', 'true');
        // Griff steht vor dem Namen
        expect(g.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    });

    it('[REQ-155/AK-1] Haken bleibt bedienbar und „Speichern“ wirkt wie bisher (REQ-114)', async () => {
      await zeige();
      await oeffne();
      await tippe(zeile('Sammlungen'));
      expect(haken('Sammlungen')).toBe('false');
      await speichern();
      expect(seite()).toEqual(['Noch zu lesen', 'Sagas', 'Alle Bücher']);
    });
  });

  // ---------------------------------------------------------------- AK-2
  describe('AK-2 Reihenfolge ändern wirkt sofort', () => {
    it('[REQ-155/AK-2] „Alle Bücher“ an die erste Stelle gezogen: Blatt und Seite „Bücher“ sofort neu, ohne „Speichern“', async () => {
      const repo = await zeige();
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      const neu = ['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen'];
      expect(blattFolge()).toEqual(neu);
      expect(blatt()).not.toBeNull();
      expect(seite()).toEqual(neu);
      // sofort dauerhaft über das Repository
      await waitFor(async () => expect(await repo.lesen('fuerDichReihenfolge')).toBeDefined());
    });

    it('[REQ-155/AK-2] während des Ziehens: Zeile wird mitgeführt, übrige weichen aus', async () => {
      await zeige();
      await oeffne();
      const g = griff('Alle Bücher');
      fireEvent.pointerDown(g, { clientY: 400, pointerId: 3, button: 0 });
      fireEvent.pointerMove(g, { clientY: 400 - 2 * R, pointerId: 3 });
      const z = (id: string) => blatt()!.querySelector<HTMLElement>(`[data-fuer-dich-zeile="${id}"]`)!;
      expect(z('alle-buecher')).toHaveAttribute('data-gezogen', 'true');
      expect(z('alle-buecher').style.transform).toBe(`translateY(${-2 * R}px)`);
      expect(z('sagas').style.transform).toBe(`translateY(${R}px)`);
      expect(z('sammlungen').style.transform).toBe(`translateY(${R}px)`);
      expect(z('noch-zu-lesen').style.transform).toBe('');
      // noch nicht losgelassen: Reihenfolge unverändert
      expect(blattFolge()).toEqual(STANDARD);
      fireEvent.pointerUp(g, { clientY: 400 - 2 * R, pointerId: 3 });
      expect(blattFolge()).toEqual(['Noch zu lesen', 'Alle Bücher', 'Sagas', 'Sammlungen']);
      expect(z('alle-buecher')).not.toHaveAttribute('data-gezogen');
    });

    it('[REQ-155/AK-2] Grenzwert halbes Raster: genau R/2 verschiebt nicht, knapp darüber um einen Platz', async () => {
      await zeige();
      await oeffne();
      await ziehe('Sagas', -R / 2);
      expect(blattFolge()).toEqual(STANDARD);
      await ziehe('Sagas', -(R / 2 + 1));
      expect(blattFolge()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      await ziehe('Sagas', R / 2 + 1);
      expect(blattFolge()).toEqual(STANDARD);
    });

    it('[REQ-155/AK-2] Grenzfälle erster und letzter Platz: über den Rand hinaus bleibt am Rand, erste ganz nach unten', async () => {
      await zeige();
      await oeffne();
      await ziehe('Noch zu lesen', -2 * R);
      expect(blattFolge()).toEqual(STANDARD);
      await ziehe('Alle Bücher', 3 * R);
      expect(blattFolge()).toEqual(STANDARD);
      await ziehe('Noch zu lesen', 1000);
      expect(blattFolge()).toEqual(['Sagas', 'Sammlungen', 'Alle Bücher', 'Noch zu lesen']);
      expect(seite()).toEqual(['Sagas', 'Sammlungen', 'Alle Bücher', 'Noch zu lesen']);
      await ziehe('Noch zu lesen', -1000);
      expect(blattFolge()).toEqual(STANDARD);
      expect(seite()).toEqual(STANDARD);
    });

    it('[REQ-155/AK-2] Pfeiltasten am Griff verschieben um einen Platz, am Rand nichts', async () => {
      await zeige();
      await oeffne();
      await taste('Noch zu lesen', 'ArrowUp');
      await taste('Alle Bücher', 'ArrowDown');
      expect(blattFolge()).toEqual(STANDARD);
      await taste('Alle Bücher', 'ArrowUp');
      expect(blattFolge()).toEqual(['Noch zu lesen', 'Sagas', 'Alle Bücher', 'Sammlungen']);
      expect(seite()).toEqual(['Noch zu lesen', 'Sagas', 'Alle Bücher', 'Sammlungen']);
    });

    it('[REQ-155/AK-2] Ziehen am Griff schließt das Blatt nicht, auch nicht nach unten', async () => {
      await zeige();
      await oeffne();
      await ziehe('Noch zu lesen', 3 * R);
      expect(blatt()).not.toBeNull();
      expect(blattFolge()).toEqual(['Sagas', 'Sammlungen', 'Alle Bücher', 'Noch zu lesen']);
    });

    it('[REQ-155/AK-2] Negativfall: Ziehen auf Name/Haken statt am Griff ändert die Reihenfolge nicht', async () => {
      await zeige();
      await oeffne();
      const h = zeile('Alle Bücher');
      fireEvent.pointerDown(h, { clientY: 400, pointerId: 4, button: 0 });
      fireEvent.pointerMove(h, { clientY: 400 - 3 * R, pointerId: 4 });
      fireEvent.pointerUp(h, { clientY: 400 - 3 * R, pointerId: 4 });
      expect(blattFolge()).toEqual(STANDARD);
      expect(seite()).toEqual(STANDARD);
    });
  });

  // ---------------------------------------------------------------- AK-3
  describe('AK-3 Dauerhaft', () => {
    it('[REQ-155/AK-3] nach Neustart zeigen Seite „Bücher“ und Blatt „Alle Bücher“, „Noch zu lesen“, „Sagas“, „Sammlungen“', async () => {
      const repo = new InMemoryEinstellungRepository();
      await startApp(repo);
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      await schliessenX();
      await neustart(repo);
      const neu = ['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen'];
      await waitFor(() => expect(seite()).toEqual(neu));
      await oeffne();
      expect(blattFolge()).toEqual(neu);
    });

    it('[REQ-155/AK-3] Reihenfolge ohne „Speichern“ dauerhaft, Haken-Änderung ohne „Speichern“ nach Neustart verworfen', async () => {
      const repo = new InMemoryEinstellungRepository();
      await startApp(repo);
      await oeffne();
      await ziehe('Sammlungen', -2 * R);
      await tippe(zeile('Sagas'));
      await schliessenX();
      await neustart(repo);
      const neu = ['Sammlungen', 'Noch zu lesen', 'Sagas', 'Alle Bücher'];
      await waitFor(() => expect(seite()).toEqual(neu));
      await oeffne();
      expect(blattFolge()).toEqual(neu);
      expect(haken('Sagas')).toBe('true');
    });

    it('[REQ-155/AK-3] mehrere Züge nacheinander: nach Neustart gilt der letzte Stand', async () => {
      const repo = new InMemoryEinstellungRepository();
      await startApp(repo);
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      await ziehe('Sammlungen', -R);
      await ziehe('Noch zu lesen', 2 * R);
      const neu = ['Alle Bücher', 'Sammlungen', 'Sagas', 'Noch zu lesen'];
      expect(blattFolge()).toEqual(neu);
      await neustart(repo);
      await waitFor(() => expect(seite()).toEqual(neu));
    });
  });

  // ---------------------------------------------------------------- AK-4
  describe('AK-4 Schließen ohne „Speichern“', () => {
    it('[REQ-155/AK-4] „Sagas“ nach oben, Haken „Sammlungen“ weg, X: „Sagas“ zuerst, „Sammlungen“ weiter sichtbar', async () => {
      await zeige();
      await oeffne();
      await ziehe('Sagas', -R);
      await tippe(zeile('Sammlungen'));
      expect(haken('Sammlungen')).toBe('false');
      await schliessenX();
      expect(seite()[0]).toBe('Sagas');
      expect(seite()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      await oeffne();
      expect(blattFolge()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      expect(haken('Sammlungen')).toBe('true');
    });

    it('[REQ-155/AK-4] Variante Haken zuerst, dann ziehen: Haken-Entwurf bleibt bis X erhalten und wird dann verworfen', async () => {
      await zeige();
      await oeffne();
      await tippe(zeile('Sammlungen'));
      await ziehe('Sagas', -R);
      expect(haken('Sammlungen')).toBe('false');
      expect(seite()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      await schliessenX();
      expect(seite()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
    });
  });

  // ---------------------------------------------------------------- AK-5
  describe('AK-5 Ausgeblendete Abschnitte behalten ihren Platz', () => {
    it('[REQ-155/AK-5] „Sagas“ ausgeblendet, „Alle Bücher“ nach oben, später „Sagas“ angehakt + Speichern', async () => {
      await zeige();
      await oeffne();
      await tippe(zeile('Sagas'));
      await speichern();
      expect(seite()).toEqual(['Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      await ziehe('Alle Bücher', -3 * R);
      expect(blattFolge()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
      expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sammlungen']);
      await schliessenX();
      await oeffne();
      await tippe(zeile('Sagas'));
      await speichern();
      expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    });

    it('[REQ-155/AK-5] Grenzfall: andere Zeile über den ausgeblendeten Abschnitt gezogen; Wiedereinblenden an dessen Platz', async () => {
      await zeige();
      await oeffne();
      await tippe(zeile('Sagas'));
      await speichern();
      await oeffne();
      await ziehe('Noch zu lesen', R); // über „Sagas“ hinweg
      expect(blattFolge()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      expect(seite()).toEqual(['Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
      await tippe(zeile('Sagas'));
      await speichern();
      expect(seite()).toEqual(['Sagas', 'Noch zu lesen', 'Sammlungen', 'Alle Bücher']);
    });

    it('[REQ-155/AK-5] ausgeblendeter Abschnitt lässt sich selbst verschieben und erscheint nach Neustart + Einblenden dort', async () => {
      const repo = new InMemoryEinstellungRepository();
      await startApp(repo);
      await oeffne();
      await tippe(zeile('Sagas'));
      await speichern();
      await oeffne();
      await ziehe('Sagas', 2 * R);
      expect(blattFolge()).toEqual(['Noch zu lesen', 'Sammlungen', 'Alle Bücher', 'Sagas']);
      expect(haken('Sagas')).toBe('false');
      await schliessenX();
      await neustart(repo);
      await waitFor(() => expect(seite()).toEqual(['Noch zu lesen', 'Sammlungen', 'Alle Bücher']));
      await oeffne();
      await tippe(zeile('Sagas'));
      await speichern();
      expect(seite()).toEqual(['Noch zu lesen', 'Sammlungen', 'Alle Bücher', 'Sagas']);
    });
  });

  // ---------------------------------------------------------------- AK-6
  describe('AK-6 Kein Zurücksetzen, neuer Abschnitt am Ende', () => {
    const mitNeu = [...buecherAbschnitte, { id: 'neu', titel: 'Neu', darstellen: () => <section aria-label="Neu" /> }];

    it('[REQ-155/AK-6] gespeicherte Reihenfolge + neuer Abschnitt: neu mit Haken an letzter Stelle, übrige unverändert', async () => {
      const repo = await zeige();
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      await ziehe('Sagas', R);
      const alt = ['Alle Bücher', 'Noch zu lesen', 'Sammlungen', 'Sagas'];
      expect(blattFolge()).toEqual(alt);
      await warte(30);
      cleanup();
      await zeige(repo, { abschnitte: mitNeu });
      await waitFor(() => expect(seite()).toEqual([...alt, 'Neu']));
      await oeffne();
      expect(blattFolge()).toEqual([...alt, 'Neu']);
      expect(haken('Neu')).toBe('true');
    });

    it('[REQ-155/AK-6] neuer Abschnitt ist danach wie die übrigen verschiebbar', async () => {
      const repo = await zeige();
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      await warte(30);
      cleanup();
      await zeige(repo, { abschnitte: mitNeu });
      await oeffne();
      await ziehe('Neu', -4 * R);
      expect(blattFolge()).toEqual(['Neu', 'Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
      expect(seite()).toEqual(['Neu', 'Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    });

    it('[REQ-155/AK-6] das Blatt bietet kein „Zurücksetzen“', async () => {
      await zeige();
      await oeffne();
      await ziehe('Alle Bücher', -3 * R);
      expect(within(blatt()!).queryByRole('button', { name: /zurücksetzen/i })).toBeNull();
      expect(within(blatt()!).queryByText(/zurücksetzen/i)).toBeNull();
    });
  });

  // ---------------------------------------------------------------- AK-7
  describe('AK-7 Antippen schaltet weiterhin nur den Haken', () => {
    it('[REQ-155/AK-7] Name „Sagas“ antippen: nur Haken ändert sich, Reihenfolge bleibt, keine Reihenfolge gespeichert', async () => {
      const repo = await zeige();
      await oeffne();
      const name = zeile('Sagas').querySelector<HTMLElement>('[data-fuer-dich-name]')!;
      await tippe(name);
      expect(haken('Sagas')).toBe('false');
      expect(blattFolge()).toEqual(STANDARD);
      expect(seite()).toEqual(STANDARD);
      expect(await repo.lesen('fuerDichReihenfolge')).toBeUndefined();
      await tippe(name);
      expect(haken('Sagas')).toBe('true');
      expect(blattFolge()).toEqual(STANDARD);
    });

    it('[REQ-155/AK-7] Griff nur antippen (ohne Ziehen): weder Haken noch Reihenfolge ändern sich', async () => {
      await zeige();
      await oeffne();
      await ziehe('Sagas', 0);
      await tippe(griff('Sagas'));
      expect(haken('Sagas')).toBe('true');
      expect(blattFolge()).toEqual(STANDARD);
      expect(blatt()).not.toBeNull();
    });
  });
});
