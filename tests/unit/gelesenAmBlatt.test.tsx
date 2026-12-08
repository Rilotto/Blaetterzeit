/** Unit-Tests REQ-149: Zeile „Gelesen am“ mit Monatsansicht im Menü „Aktuelle Seite“. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BlattAktuelleSeite from '@/buchdetails/BlattAktuelleSeite';

afterEach(() => cleanup());
const heute = new Date(2026, 11, 7, 15);
const klick = async (el: Element) => act(async () => void fireEvent.click(el));
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);

function zeige(onSichern = vi.fn(() => true as boolean | void), onLeeren = vi.fn()) {
  render(
    <BlattAktuelleSeite
      seitenanzahl={400}
      startModus="seite"
      startWert=""
      heute={heute}
      sitzungstage={new Set(['2026-12-02', '2026-12-05'])}
      onSichern={onSichern}
      onLeeren={onLeeren}
      onSchliessen={() => {}}
    />,
  );
  return { onSichern, onLeeren };
}

describe('Gelesen am (REQ-149)', () => {
  it('Standard „Heute“, Monatsansicht Dezember 2026 mit heute, Punkten, gesperrter Zukunft und ‹ ›', async () => {
    zeige();
    expect(q('[data-gelesen-am]')).toHaveTextContent('Gelesen am');
    expect(q('[data-gelesen-am-wert]')).toHaveTextContent('Heute');
    expect(q('[data-kalender]')).toBeNull();
    await klick(q('[data-gelesen-am]')!);
    expect(q('[data-kalender-titel]')).toHaveTextContent('Dezember 2026');
    expect(q('[data-kalender-tag="2026-12-07"]')).toHaveAttribute('data-heute', 'true');
    expect(q('[data-kalender-tag="2026-12-07"]')).toHaveAttribute('data-gewaehlt', 'true');
    expect(q('[data-kalender-tag="2026-12-02"]')).toHaveAttribute('data-sitzung', 'true');
    expect(q('[data-kalender-tag="2026-12-03"]')).not.toHaveAttribute('data-sitzung');
    for (let t = 8; t <= 31; t++) expect(q(`[data-kalender-tag="2026-12-${String(t).padStart(2, '0')}"]`)).toBeDisabled();
    expect(q('[data-kalender-vor]')).toBeDisabled();
    await klick(q('[data-kalender-zurueck]')!);
    expect(q('[data-kalender-titel]')).toHaveTextContent('November 2026');
    expect(document.querySelectorAll('[data-kalender-tag][data-gesperrt]')).toHaveLength(0);
    expect(q('[data-kalender-vor]')).not.toBeDisabled();
  });

  it('Tag wählen zeigt „06.12.2026“ und klappt zu; gesperrter Tag ändert nichts; erneutes Antippen klappt zu', async () => {
    zeige();
    await klick(q('[data-gelesen-am]')!);
    await klick(q('[data-kalender-tag="2026-12-10"]')!);
    expect(q('[data-gelesen-am-wert]')).toHaveTextContent('Heute');
    await klick(q('[data-kalender-tag="2026-12-06"]')!);
    expect(q('[data-gelesen-am-wert]')).toHaveTextContent('06.12.2026');
    expect(q('[data-kalender]')).toBeNull();
    await klick(q('[data-gelesen-am]')!);
    expect(q('[data-kalender-tag="2026-12-06"]')).toHaveAttribute('data-gewaehlt', 'true');
    await klick(q('[data-gelesen-am]')!);
    expect(q('[data-kalender]')).toBeNull();
  });

  it('Markierungen kreisrund (Breite = Höhe), Monatsansicht schmaler und rechtsbündig', async () => {
    zeige();
    await klick(q('[data-gelesen-am]')!);
    for (const el of document.querySelectorAll<HTMLElement>('[data-kalender-kreis], [data-kalender-punkt]')) {
      expect(el.style.width).not.toBe('');
      expect(el.style.width).toBe(el.style.height);
      expect(el.style.borderRadius).toBe('50%');
    }
    const k = q('[data-kalender]')!;
    expect(parseFloat(k.style.width)).toBeLessThanOrEqual(85);
    expect(k.style.width).toMatch(/%$/);
    expect(k.style.marginLeft).toBe('auto');
    expect(k.style.marginRight === '' || k.style.marginRight === '0px' || k.style.marginRight === '0').toBe(true);
  });

  it('Sichern übergibt den gewählten Tag; false lässt das Menü offen und hebt das Feld hervor', async () => {
    const { onSichern, onLeeren } = zeige(vi.fn(() => false));
    await klick(q('[data-gelesen-am]')!);
    await klick(q('[data-kalender-tag="2026-12-06"]')!);
    const feld = screen.getByRole('textbox', { name: 'Aktuelle Seite' });
    await act(async () => void fireEvent.change(feld, { target: { value: '260' } }));
    await klick(screen.getByRole('button', { name: 'Sichern' }));
    expect(onSichern).toHaveBeenCalledWith('seite', 260, '2026-12-06');
    expect(feld).toHaveAttribute('aria-invalid', 'true');
    expect(feld).toHaveAttribute('data-fehler', 'true');
    await act(async () => void fireEvent.change(feld, { target: { value: '' } }));
    await klick(screen.getByRole('button', { name: 'Sichern' }));
    expect(onLeeren).toHaveBeenCalledWith('2026-12-06');
  });
});
