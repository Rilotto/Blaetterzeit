import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Bildquelle } from '@/bild/bildquelle';
import { buchAusEingaben, eingabenAusVorbelegung, erschienenUngueltig, LEERE_EINGABEN, seitenFiltern, titelFehlt } from '@/buchanlegen/eingabe';
import { demodatenAktiv, demodatenEinspielen } from '@/buecher/buchQuelle';
import { demoBuecher } from '@/buecher/demodaten';
import { buchAusDaten, istErscheinungsdatum } from '@/domain/buch';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/bild/bildverarbeitung', () => ({
  ausgangsbild: async (bild: string) => bild,
  zuschneiden: async (bild: string) => bild,
  bildBegrenzen: async (bild: string) => bild,
  mittigZuschneiden: async (bild: string) => bild,
}));

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';

afterEach(() => cleanup());

describe('Eingaberegeln Manueller Eintrag', () => {
  it('Seiten: nur Ziffern', () => {
    expect(seitenFiltern('3x50')).toBe('350');
  });

  it('Titel aus Leerzeichen fehlt; „Erschienen“ ungültig bei 1–3 Ziffern, Zukunft oder unmöglichem Datum (REQ-031, REQ-092)', () => {
    const jetzt = new Date(2026, 10, 23, 12);
    expect(titelFehlt({ ...LEERE_EINGABEN, titel: '   ' })).toBe(true);
    expect(erschienenUngueltig({ ...LEERE_EINGABEN, erschienen: '199' }, jetzt)).toBe(true);
    expect(erschienenUngueltig({ ...LEERE_EINGABEN, erschienen: '31.02.2025' }, jetzt)).toBe(true);
    expect(erschienenUngueltig({ ...LEERE_EINGABEN, erschienen: '2027' }, jetzt)).toBe(true);
    expect(erschienenUngueltig({ ...LEERE_EINGABEN }, jetzt)).toBe(false);
    expect(erschienenUngueltig({ ...LEERE_EINGABEN, erschienen: '2019' }, jetzt)).toBe(false);
  });

  it('baut ein Buch ohne Platzhalterwerte; „Erschienen“ als Jahr oder Datum (REQ-092)', () => {
    const b = buchAusEingaben({ titel: ' Testbuch ', vorname: '', nachname: '', seiten: '12' }, new Date('2026-11-12T10:00:00.000Z'));
    expect(Object.keys(b).sort()).toEqual(['eingetragenAm', 'id', 'seitenanzahl', 'status', 'titel']);
    expect(b.eingetragenAm).toBe('2026-11-12T10:00:00.000Z');
    expect(b).toMatchObject({ titel: 'Testbuch', status: 'ungelesen' });
    const v = buchAusEingaben({ titel: 'T', vorname: 'A', nachname: 'B', seiten: '350', erschienen: '2019' });
    expect(v).toMatchObject({ vorname: 'A', nachname: 'B', erscheinungsjahr: 2019, seitenanzahl: 350 });
    expect(v.erscheinungsdatum).toBeUndefined();
    const d = buchAusEingaben({ titel: 'T', vorname: '', nachname: '', seiten: '350', erschienen: '15.03.2021' });
    expect(d.erscheinungsdatum).toBe('15.03.2021');
    expect(d.erscheinungsjahr).toBeUndefined();
    expect(() => buchAusEingaben({ ...LEERE_EINGABEN, titel: 'T', seiten: '1', erschienen: '19' })).toThrow();
    expect(() => buchAusEingaben({ ...LEERE_EINGABEN, titel: 'T' })).toThrow('Seitenzahl fehlt');
  });

  it('Vorbelegung: Jahr ohne Datum geht nach „Erschienen“, Bandnummer wird übernommen, ungültiger Band nicht (REQ-092, REQ-099)', () => {
    expect(eingabenAusVorbelegung({ erscheinungsjahr: 2019 }).erschienen).toBe('2019');
    expect(eingabenAusVorbelegung({ erscheinungsjahr: 2019, erscheinungsdatum: '03.02.2019' }).erschienen).toBe('03.02.2019');
    expect(eingabenAusVorbelegung({ bandnummer: 2 }).bandnummer).toBe(2);
    expect(eingabenAusVorbelegung({ bandnummer: 0 }).bandnummer).toBeUndefined();
    const b = buchAusEingaben({ ...eingabenAusVorbelegung({ titel: 'T', seitenanzahl: 10, bandnummer: 2, reihe: 'The Empyrean' }) });
    expect(b.bandnummer).toBe(2);
  });

  it('Erscheinungsdatum TT.MM.JJJJ und Datensätze ohne Ersatzwerte', () => {
    expect(istErscheinungsdatum('03.09.2019')).toBe(true);
    expect(istErscheinungsdatum('31.02.2019')).toBe(false);
    expect(istErscheinungsdatum('2019-09-03')).toBe(false);
    expect(buchAusDaten({ id: 'x', titel: 'T', status: 'ungelesen', autor: null, seitenanzahl: null })).toEqual({
      id: 'x',
      titel: 'T',
      status: 'ungelesen',
    });
    expect(() => buchAusDaten({ id: 'x', titel: 'T', status: 'unbekannt' })).toThrow();
  });
});

describe('Demodaten-Schalter', () => {
  it('VITE_DEMODATEN=aus schaltet die Demodaten ab, sonst sind sie aktiv', () => {
    expect(demodatenAktiv('aus')).toBe(false);
    expect(demodatenAktiv(' AUS ')).toBe(false);
    expect(demodatenAktiv(undefined)).toBe(true);
    expect(demodatenAktiv('an')).toBe(true);
  });

  it('spielt Demodaten nur in einen leeren Speicher und nur, wenn aktiv', async () => {
    const leer = new InMemoryBookRepository();
    await demodatenEinspielen(leer, false);
    expect(await leer.list()).toEqual([]);
    await demodatenEinspielen(leer, true);
    expect(await leer.list()).toEqual(demoBuecher);

    const belegt = new InMemoryBookRepository();
    await belegt.save({ id: 'eigen', titel: 'Eigenes Buch', status: 'ungelesen' });
    await demodatenEinspielen(belegt, true);
    expect((await belegt.list()).map((b) => b.id)).toEqual(['eigen']);
  });
});

describe('Buch anlegen über das Plus-Menü', () => {
  const plus = () => screen.getByRole('button', { name: 'Buch hinzufügen' });
  const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });

  function starte(repo = new InMemoryBookRepository(), bildquelle?: Bildquelle) {
    const speicher = new InMemoryImageStore();
    render(<BuecherAnsicht repository={repo} bildspeicher={speicher} bildquelle={bildquelle} />);
    return { repo, speicher };
  }
  function oeffneBlatt() {
    fireEvent.click(plus());
    fireEvent.click(within(screen.getByRole('menu', { name: 'Buch hinzufügen' })).getByRole('menuitem', { name: /Von Hand eintragen/ }));
    return blatt()!;
  }

  it('Plus öffnet das Menü mit „ד, Tippen außerhalb schließt es wieder', () => {
    starte();
    fireEvent.click(plus());
    const menue = screen.getByRole('menu', { name: 'Buch hinzufügen' });
    expect(within(menue).getAllByRole('menuitem')).toHaveLength(3);
    expect(menue.querySelector('[data-icon="icon-hand-eintragen.png"]')).not.toBeNull();
    const x = screen.getByRole('button', { name: 'Menü schließen' });
    expect(x.querySelector('[data-icon="icon-x.png"]')).not.toBeNull();
    fireEvent.click(menue);
    expect(screen.queryByRole('menu')).not.toBeNull();
    fireEvent.click(document.querySelector('[data-menue-hintergrund]')!);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(plus().querySelector('[data-icon="icon-plus.png"]')).not.toBeNull();
    fireEvent.click(plus());
    fireEvent.click(screen.getByRole('button', { name: 'Menü schließen' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(blatt()).toBeNull();
  });

  it('ohne Titel: Hinweis, nichts gespeichert; kein Feld „Jahr“, ungültiges „Erschienen“ bleibt im Blatt markiert', async () => {
    const { repo } = starte();
    const b = oeffneBlatt();
    fireEvent.change(within(b).getByLabelText('Nachname'), { target: { value: 'A' } });
    fireEvent.click(within(b).getByRole('button', { name: 'Hinzufügen' }));
    expect(within(b).getByRole('alert')).toHaveTextContent('Bitte gib einen Titel ein');
    fireEvent.change(within(b).getByLabelText('Titel'), { target: { value: 'T' } });
    expect(within(b).queryByRole('alert')).toBeNull();
    expect(within(b).queryByLabelText('Jahr')).toBeNull();
    fireEvent.click(b.querySelector('[data-ausgabe-zeile="erschienen"]')!);
    const feld = document.querySelector<HTMLInputElement>('[data-blatt-feld="erschienen"]')!;
    fireEvent.change(feld, { target: { value: '199' } });
    fireEvent.click(document.querySelector('[data-blatt-sichern="erschienen"]')!);
    expect(feld).toHaveAttribute('data-fehler', 'true');
    fireEvent.change(feld, { target: { value: '1999' } });
    expect(feld).not.toHaveAttribute('data-fehler');
    fireEvent.click(document.querySelector('[data-blatt-sichern="erschienen"]')!);
    expect(document.querySelector('[data-blatt-feld="erschienen"]')).toBeNull();
    expect(b.querySelector('[data-ausgabe-zeile="erschienen"]')).toHaveTextContent('1999');
    await act(async () => {});
    expect(await repo.list()).toEqual([]);
    expect(blatt()).not.toBeNull();
  });

  it('Hinzufügen speichert alle Angaben samt Cover und zeigt die Buchdetails', async () => {
    const quelle: Bildquelle = { scannen: async () => null, galerie: async () => PNG };
    const { repo, speicher } = starte(undefined, quelle);
    const b = oeffneBlatt();
    fireEvent.change(within(b).getByLabelText('Titel'), { target: { value: 'Testbuch' } });
    fireEvent.change(within(b).getByLabelText('Nachname'), { target: { value: 'Vorname Nachname' } });
    fireEvent.click(b.querySelector('[data-ausgabe-zeile="erschienen"]')!);
    fireEvent.change(document.querySelector('[data-blatt-feld="erschienen"]')!, { target: { value: '2019' } });
    fireEvent.click(document.querySelector('[data-blatt-sichern="erschienen"]')!);
    fireEvent.change(within(b).getByLabelText('Seiten'), { target: { value: '350' } });
    fireEvent.click(within(b).getByRole('button', { name: 'Cover hinzufügen' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Aus Galerie auswählen/ }));
    const zuschnitt = await screen.findByRole('region', { name: 'Zuschnitt' });
    expect(zuschnitt).toHaveAttribute('data-startformat', 'cover');
    fireEvent.click(within(zuschnitt).getByRole('button', { name: /Bestätigen|Übernehmen|Fertig/ }));
    const b2 = await screen.findByRole('dialog', { name: 'Manueller Eintrag' });
    await waitFor(() => expect(b2.querySelector('[data-cover-vorschau]')).not.toBeNull());
    expect(within(b2).getByLabelText('Titel')).toHaveValue('Testbuch');
    fireEvent.click(within(b2).getByRole('button', { name: 'Hinzufügen' }));
    const details = await screen.findByRole('region', { name: 'Buchdetails' });
    expect(details.querySelector('[data-buchdetails-titel]')).toHaveTextContent('Testbuch');
    const [buch] = await repo.list();
    expect(buch).toMatchObject({ titel: 'Testbuch', nachname: 'Vorname Nachname', erscheinungsjahr: 2019, seitenanzahl: 350, status: 'ungelesen' });
    expect(await speicher.get(buch.id, 'cover')).toBe(PNG);
  });

  it('X, Zurück-Taste und Herunterziehen schließen ohne Speichern; Antippen des Griffs nicht', async () => {
    const { repo } = starte();
    let b = oeffneBlatt();
    fireEvent.change(within(b).getByLabelText('Titel'), { target: { value: 'T' } });
    fireEvent.click(within(b).getByRole('button', { name: 'Schließen' }));
    expect(blatt()).toBeNull();

    b = oeffneBlatt();
    fireEvent.change(within(b).getByLabelText('Titel'), { target: { value: 'T' } });
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(blatt()).toBeNull();

    b = oeffneBlatt();
    fireEvent.change(within(b).getByLabelText('Titel'), { target: { value: 'T' } });
    const griff = b.querySelector('[data-ziehgriff]')!;
    fireEvent.pointerDown(griff, { clientY: 20, pointerId: 1 });
    fireEvent.pointerUp(griff, { clientY: 22, pointerId: 1 });
    expect(blatt()).not.toBeNull();
    expect(within(b).getByLabelText('Titel')).toHaveValue('T');
    fireEvent.pointerDown(griff, { clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(griff, { clientY: 300, pointerId: 1 });
    fireEvent.pointerUp(griff, { clientY: 300, pointerId: 1 });
    expect(blatt()).toBeNull();
    expect(await repo.list()).toEqual([]);
  });
});
