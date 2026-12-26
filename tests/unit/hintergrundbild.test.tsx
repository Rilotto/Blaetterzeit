import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import {
  abdeckungAusText,
  ausschnitt,
  ausschnittEcken,
  bildschirmVerhaeltnis,
  HintergrundSteuerung,
  idsAusText,
  MAX_ZOOM,
  STANDARD_ABDECKUNG,
  verschieben,
  zoomen,
} from '@/profil/hintergrundbild';
import ProfilAnsicht from '@/views/ProfilAnsicht';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryProfilRepository } from '@/storage/InMemoryProfilRepository';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const BILD_A = 'data:image/jpeg;base64,QUFB';
const BILD_B = 'data:image/jpeg;base64,QkJC';

describe('Hintergrundbild – Steuerung (REQ-128)', () => {
  it('Voreinstellung: kein Bild, Abdeckung 60 %', async () => {
    const s = new HintergrundSteuerung(new InMemoryEinstellungRepository(), new InMemoryImageStore());
    await s.bereit;
    expect(s.lesen()).toMatchObject({ bilder: [], aktiv: undefined, abdeckung: STANDARD_ABDECKUNG, geladen: true });
  });

  it('hinzufügen macht das Bild aktiv, neuestes zuerst, bleibt nach Neustart', async () => {
    const e = new InMemoryEinstellungRepository();
    const b = new InMemoryImageStore();
    const s = new HintergrundSteuerung(e, b);
    const a = await s.hinzufuegen(BILD_A);
    const bb = await s.hinzufuegen(BILD_B);
    expect(s.lesen().bilder.map((x) => x.id)).toEqual([bb, a]);
    expect(s.lesen().aktiv).toBe(bb);
    const neu = new HintergrundSteuerung(e, b);
    await neu.bereit;
    expect(neu.lesen().bilder).toEqual([
      { id: bb, url: BILD_B },
      { id: a, url: BILD_A },
    ]);
    expect(neu.lesen().aktiv).toBe(bb);
  });

  it('wechseln, „Kein Bild“, löschen (AK-3)', async () => {
    const e = new InMemoryEinstellungRepository();
    const b = new InMemoryImageStore();
    const s = new HintergrundSteuerung(e, b);
    const idB = await s.hinzufuegen(BILD_B);
    const idA = await s.hinzufuegen(BILD_A);
    expect(s.lesen().aktiv).toBe(idA);
    await s.waehlen(idB);
    expect(s.lesen().aktiv).toBe(idB);
    await s.waehlen(undefined);
    expect(s.lesen().aktiv).toBeUndefined();
    await s.waehlen(idB);
    await s.loeschen(idA);
    expect(s.lesen().bilder.map((x) => x.id)).toEqual([idB]);
    expect(s.lesen().aktiv).toBe(idB);
    expect(await b.get(idA, 'cover')).toBeUndefined();
    await s.loeschen(idB);
    expect(s.lesen().aktiv).toBeUndefined();
    const neu = new HintergrundSteuerung(e, b);
    await neu.bereit;
    expect(neu.lesen()).toMatchObject({ bilder: [], aktiv: undefined });
  });

  it('Abdeckung wird begrenzt und dauerhaft gespeichert (AK-5)', async () => {
    const e = new InMemoryEinstellungRepository();
    const s = new HintergrundSteuerung(e, new InMemoryImageStore());
    await s.abdeckungSetzen(20);
    expect(s.lesen().abdeckung).toBe(20);
    const neu = new HintergrundSteuerung(e, new InMemoryImageStore());
    await neu.bereit;
    expect(neu.lesen().abdeckung).toBe(20);
    await s.abdeckungSetzen(140);
    expect(s.lesen().abdeckung).toBe(100);
    expect(abdeckungAusText(undefined)).toBe(60);
    expect(abdeckungAusText('x')).toBe(60);
    expect(abdeckungAusText('-5')).toBe(0);
  });

  it('fehlende Bilddateien und unlesbare Listen werden übergangen', async () => {
    const e = new InMemoryEinstellungRepository();
    await e.speichern('hintergrundBilder', '["fehlt"]');
    await e.speichern('hintergrundBild', 'fehlt');
    const s = new HintergrundSteuerung(e, new InMemoryImageStore());
    await s.bereit;
    expect(s.lesen()).toMatchObject({ bilder: [], aktiv: undefined });
    expect(idsAusText('{kaputt')).toEqual([]);
    expect(idsAusText('["a","a",3]')).toEqual(['a']);
  });
});

describe('Hintergrundbild – Zuschnitt-Rechnung (REQ-128, AK-2)', () => {
  const r = 9 / 19.5;
  it('Bildschirmverhältnis im Hochformat', () => {
    expect(bildschirmVerhaeltnis(800, 400)).toBe(0.5);
    expect(bildschirmVerhaeltnis(400, 800)).toBe(0.5);
    expect(bildschirmVerhaeltnis(0, 0)).toBeCloseTo(r);
  });
  it('Querformat: volle Höhe, mittiger Ausschnitt im Rahmenverhältnis', () => {
    const a = ausschnitt({ zoom: 1, mitteX: 0.5, mitteY: 0.5 }, 1.5, r);
    expect(a.h).toBe(1);
    expect((a.b * 1.5) / a.h).toBeCloseTo(r);
    expect(a.x + a.b / 2).toBeCloseTo(0.5);
    const e = ausschnittEcken(a);
    expect(e[2].x - e[0].x).toBeCloseTo(a.b);
  });
  it('Verschieben bleibt im Bild, Zoom begrenzt', () => {
    let s = verschieben({ zoom: 1, mitteX: 0.5, mitteY: 0.5 }, 10000, 0, 100, 200, 1.5, r);
    expect(ausschnitt(s, 1.5, r).x).toBeCloseTo(0);
    s = zoomen(s, 100, 1.5, r);
    expect(s.zoom).toBe(MAX_ZOOM);
    s = zoomen(s, 0.0001, 1.5, r);
    expect(s.zoom).toBe(1);
  });
});

const W = { timeout: 3000 };
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((res) => setTimeout(res, 10));
  });
}

describe('Hintergrundbild – Profil und App (REQ-128)', () => {
  it('Zeile direkt unter „Design“, Hinzufügen über Zuschnitt, Bild hinter der Seite, Löschen mit Rückfrage', async () => {
    const einst = new InMemoryEinstellungRepository();
    const bilder = new InMemoryImageStore();
    render(<App einstellungRepository={einst} bildspeicher={bilder} />);
    await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Profil' }));
    const karte = await vi.waitFor(() => {
      const k = document.querySelector<HTMLElement>('[data-profil-karte]');
      expect(k).not.toBeNull();
      return k!;
    }, W);
    const reihenfolge = Array.from(karte.children).map((z) => z.getAttribute('data-profil-zeile'));
    expect(reihenfolge).toEqual(['design', 'hintergrundbild', 'regalbretter', 'charakterkarten', 'buchschatten', 'deine-startseite', 'logo', 'autorennamen', 'versionsinfo']);
    const zeile = karte.querySelector<HTMLElement>('[data-profil-zeile="hintergrundbild"]')!;
    expect(zeile.textContent).toMatch(/Hintergrundbild\s*Kein Bild/);
    expect(document.querySelector('[data-hintergrundbild]')).toBeNull();
    expect(screen.getByRole('main').style.backgroundColor).not.toBe('transparent');
    await tippe(zeile);
    const fenster = screen.getByRole('dialog', { name: 'Hintergrundbild' });
    const kacheln = Array.from(fenster.querySelectorAll('[data-hintergrund-kachel]')).map((k) => k.getAttribute('data-hintergrund-kachel'));
    expect(kacheln).toEqual(['kein-bild', 'hinzufuegen']);
    expect(within(fenster).getByText('60 %')).toBeInTheDocument();
    // Galerie ist in der App die der Plattform; hier über die Steuerung wie nach „Übernehmen“.
    await act(async () => {
      fireEvent.change(fenster.querySelector('[data-abdeckung-regler]')!, { target: { value: '20' } });
      await new Promise((res) => setTimeout(res, 10));
    });
    expect(await einst.lesen('hintergrundAbdeckung')).toBe('20');
    await tippe(within(fenster).getByRole('button', { name: 'Schließen' }));
  });

  it('ProfilAnsicht: „Bild hinzufügen“ → Zuschnitt → „Übernehmen“ speichert und macht aktiv; Abbrechen speichert nichts', async () => {
    const einst = new InMemoryEinstellungRepository();
    const bilder = new InMemoryImageStore();
    const galerie = vi.fn(async () => BILD_A);
    render(
      <ProfilAnsicht
        einstellungRepository={einst}
        bildspeicher={bilder}
        bildquelle={{ galerie }}
        repository={new InMemoryBookRepository()}
        profilRepository={new InMemoryProfilRepository()}
      />,
    );
    await tippe(document.querySelector('[data-profil-zeile="hintergrundbild"]')!);
    const fenster = () => screen.getByRole('dialog', { name: 'Hintergrundbild' });
    await tippe(fenster().querySelector('[data-hintergrund-kachel="hinzufuegen"]')!);
    expect(document.querySelector('[data-hintergrund-zuschnitt]')).not.toBeNull();
    await tippe(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(document.querySelector('[data-hintergrund-zuschnitt]')).toBeNull();
    expect(await einst.lesen('hintergrundBilder')).toBeUndefined();

    await tippe(fenster().querySelector('[data-hintergrund-kachel="hinzufuegen"]')!);
    await tippe(screen.getByRole('button', { name: 'Übernehmen' }));
    await vi.waitFor(() => expect(fenster().querySelectorAll('[data-hintergrund-bild]')).toHaveLength(1), W);
    const id = fenster().querySelector('[data-hintergrund-bild]')!.getAttribute('data-hintergrund-bild')!;
    expect(fenster().querySelector('[data-hintergrund-bild]')!.getAttribute('data-aktiv')).toBe('true');
    expect(await bilder.get(id, 'cover')).toBe(BILD_A);
    expect(await einst.lesen('hintergrundBild')).toBe(id);
    expect(document.querySelector('[data-hintergrundbild-anzeige]')!.textContent).toMatch(/Eigenes Bild/);

    // Löschen mit Rückfrage; „Abbrechen“ behält, „Löschen“ entfernt und es gilt „Kein Bild“.
    await tippe(fenster().querySelector(`[data-hintergrund-loeschen="${id}"]`)!);
    const frage = screen.getByRole('alertdialog', { name: 'Bild löschen?' });
    await tippe(within(frage).getByRole('button', { name: 'Löschen' }));
    await vi.waitFor(() => expect(fenster().querySelectorAll('[data-hintergrund-bild]')).toHaveLength(0), W);
    expect(fenster().querySelector('[data-hintergrund-kachel="kein-bild"]')!.getAttribute('data-aktiv')).toBe('true');
    expect(await bilder.get(id, 'cover')).toBeUndefined();
  });

  it('App mit gespeichertem Bild: Bild und Abdeckung hinter dem Inhalt, Inhalt durchsichtig', async () => {
    const einst = new InMemoryEinstellungRepository();
    const bilder = new InMemoryImageStore();
    const s = new HintergrundSteuerung(einst, bilder);
    await s.hinzufuegen(BILD_A, '3f0c7c1e-2b4d-4e6f-8a9b-0c1d2e3f4a5b');
    await s.abdeckungSetzen(20);
    render(<App einstellungRepository={einst} bildspeicher={bilder} />);
    const ebene = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-hintergrundbild]');
      expect(el).not.toBeNull();
      return el!;
    }, W);
    expect(ebene.style.backgroundImage).toContain(BILD_A);
    const schicht = ebene.querySelector<HTMLElement>('[data-hintergrund-abdeckung]')!;
    expect(schicht.style.opacity).toBe('0.2');
    expect(schicht.style.backgroundColor).toBe('var(--bz-farbe-hintergrund)');
    expect(screen.getByRole('main').style.backgroundColor).toBe('transparent');
  });
});

describe('Hintergrundbild – Zuschnitt schlägt fehl (REQ-128)', () => {
  it('speichert nichts und zeigt einen Hinweis', async () => {
    const { default: HintergrundZuschnitt, ZUSCHNITT_FEHLER_TEXT } = await import('@/profil/HintergrundZuschnitt');
    const onUebernehmen = vi.fn();
    const ausschneiden = vi.fn(async () => {
      throw new Error('kaputt');
    });
    const { container } = render(
      <HintergrundZuschnitt bild="data:image/png;base64,AAAA" verhaeltnis={0.5} onUebernehmen={onUebernehmen} onAbbrechen={() => {}} ausschneiden={ausschneiden} />,
    );
    await act(async () => void fireEvent.click(container.querySelector('[data-zuschnitt-uebernehmen]')!));
    expect(ausschneiden).toHaveBeenCalled();
    expect(onUebernehmen).not.toHaveBeenCalled();
    expect(container.querySelector('[data-zuschnitt-hinweis]')!.textContent).toBe(ZUSCHNITT_FEHLER_TEXT);
    expect(container.querySelector('[data-hintergrund-zuschnitt]')).not.toBeNull();
  });
});

describe('Zuschnittrahmen ohne cqw/cqh (alte WebView)', () => {
  it.each([[2 / 3, 340, 480, 320, 480], [3 / 2, 340, 480, 340, 340 / 1.5], [2 / 3, 300, 600, 300, 450]])('Verhältnis %f in %i × %i', async (v, b, h, breite, hoehe) => {
    const { default: HintergrundZuschnitt } = await import('@/profil/HintergrundZuschnitt');
    vi.stubGlobal('CSS', { supports: () => false });
    const w = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(b);
    const k = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
    render(<HintergrundZuschnitt bild="data:image/png;base64,AA" verhaeltnis={v} onUebernehmen={() => {}} onAbbrechen={() => {}} />);
    const { style } = document.querySelector<HTMLElement>('[data-zuschnitt-rahmen]')!;
    expect(parseFloat(style.width)).toBeCloseTo(breite, 2);
    expect(parseFloat(style.height)).toBeCloseTo(hoehe, 2);
    w.mockRestore();
    k.mockRestore();
    vi.unstubAllGlobals();
  });
});
