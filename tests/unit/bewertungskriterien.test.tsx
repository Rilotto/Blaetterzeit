import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BlattBewertungskriterien from '@/buchdetails/reiter/BlattBewertungskriterien';
import {
  KRITERIEN,
  kriterienAuswahlAusDaten,
  kriterienAuswahlSetzen,
  sichtbareKriterien,
  standardKriterienAuswahl,
  type KriterienAuswahl,
} from '@/domain/bewertung';
import { buchAusDaten } from '@/domain/buch';

afterEach(() => cleanup());

const IDS = KRITERIEN.map((k) => k.id);

describe('Kriterienauswahl (REQ-164), reine Logik', () => {
  it('ohne Auswahl: alle 14 in Standardreihenfolge', () => {
    expect(sichtbareKriterien(undefined).map((k) => k.id)).toEqual(IDS);
    expect(standardKriterienAuswahl()).toEqual({ reihenfolge: IDS, ausgeblendet: [] });
  });

  it('bereinigt: Sterne zuerst und nie ausgeblendet, unbekannte/doppelte weg, fehlende am Ende', () => {
    const a = kriterienAuswahlAusDaten({ reihenfolge: ['dialoge', 'sterne', 'x', 'dialoge', 'tempo'], ausgeblendet: ['sterne', 'tempo', 'y'] })!;
    expect(a.reihenfolge.slice(0, 3)).toEqual(['sterne', 'dialoge', 'tempo']);
    expect(a.reihenfolge).toHaveLength(14);
    expect(a.reihenfolge.slice(3)).toEqual(IDS.filter((id) => !['sterne', 'dialoge', 'tempo'].includes(id)));
    expect(a.ausgeblendet).toEqual(['tempo']);
    expect(kriterienAuswahlAusDaten(null)).toBeUndefined();
    expect(kriterienAuswahlAusDaten({ ausgeblendet: [] })).toBeUndefined();
  });

  it('Setzen lässt Bewertungen unverändert; buchAusDaten übernimmt die Auswahl', () => {
    const b = buchAusDaten({ id: '1', titel: 'T', status: 'gelesen', bewertungen: { spice: 4 } });
    const neu = kriterienAuswahlSetzen(b, { reihenfolge: IDS, ausgeblendet: ['spice'] });
    expect(neu.bewertungen).toEqual({ spice: 4 });
    expect(sichtbareKriterien(neu.kriterienAuswahl).map((k) => k.id)).not.toContain('spice');
    expect(buchAusDaten(neu)).toEqual(neu);
  });
});

function zeige(auswahl?: KriterienAuswahl) {
  const onSpeichern = vi.fn();
  const onSchliessen = vi.fn();
  render(<BlattBewertungskriterien auswahl={auswahl} onSpeichern={onSpeichern} onSchliessen={onSchliessen} />);
  return { onSpeichern, onSchliessen };
}
const reihe = () => [...document.querySelectorAll('[data-kriterien-zeile]')].map((z) => z.getAttribute('data-kriterien-zeile'));
function ziehe(id: string, dy: number) {
  const g = document.querySelector(`[data-kriterien-griff="${id}"]`)!;
  act(() => {
    fireEvent.pointerDown(g, { clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(g, { clientY: dy, pointerId: 1 });
    fireEvent.pointerUp(g, { clientY: dy, pointerId: 1 });
  });
}

describe('Blatt „Bewertungskriterien“ (REQ-164)', () => {
  it('Sterne fest oben ohne Griff, nicht abwählbar; übrige mit Griff', () => {
    zeige();
    expect(screen.getByRole('dialog', { name: 'Bewertungskriterien' })).toBeInTheDocument();
    expect(reihe()).toEqual(IDS);
    expect(document.querySelector('[data-kriterien-griff="sterne"]')).toBeNull();
    expect(document.querySelectorAll('[data-kriterien-griff]')).toHaveLength(13);
    fireEvent.click(document.querySelector('[data-kriterien-haken="sterne"]')!);
    expect(document.querySelector('[data-kriterien-haken="sterne"]')).toHaveAttribute('aria-checked', 'true');
  });

  it('Ziehen über Sterne hinaus landet an zweiter Stelle; Speichern liefert Haken und Reihenfolge', () => {
    const { onSpeichern } = zeige();
    ziehe('humor', -10000);
    expect(reihe().slice(0, 2)).toEqual(['sterne', 'humor']);
    fireEvent.click(document.querySelector('[data-kriterien-haken="spice"]')!);
    fireEvent.click(document.querySelector('[data-kriterien-speichern]')!);
    expect(onSpeichern).toHaveBeenCalledWith({ reihenfolge: reihe(), ausgeblendet: ['spice'] });
  });

  it('„✕“ verwirft und speichert nichts', () => {
    const { onSpeichern, onSchliessen } = zeige();
    ziehe('dialoge', -10000);
    fireEvent.click(document.querySelector('[data-kriterien-schliessen]')!);
    expect(onSchliessen).toHaveBeenCalled();
    expect(onSpeichern).not.toHaveBeenCalled();
  });

  it('zeigt eine gespeicherte Auswahl; ausgeblendete behalten ihren Platz', () => {
    const reihenfolge = ['sterne', 'dialoge', ...IDS.slice(1, -1)] as KriterienAuswahl['reihenfolge'];
    zeige({ reihenfolge, ausgeblendet: ['tempo'] });
    expect(reihe()).toEqual(reihenfolge);
    expect(document.querySelector('[data-kriterien-haken="tempo"]')).toHaveAttribute('aria-checked', 'false');
  });
});
