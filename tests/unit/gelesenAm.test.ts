/** Unit-Tests REQ-149: Nachtragen mit „Gelesen am“ und zeitliche Auswertung der Sitzungen (reine Logik). */
import { describe, expect, it } from 'vitest';
import type { Buch } from '@/domain/buch';
import { fortschrittSichernAm, istNachtrag, sitzungstage, tagAlsDatum } from '@/domain/fortschritt';
import { kalender, lesetage, seitenJeTag, serie, zeitraumFuer } from '@/domain/statistik';

const heute = new Date(2026, 11, 7, 18, 30);
const um = (t: number, h = 12) => new Date(2026, 11, t, h).toISOString();
const buch = (f: Partial<Buch> = {}): Buch => ({ id: 'b', titel: 'B', status: 'am_lesen', seitenanzahl: 400, ...f });

describe('fortschrittSichernAm (REQ-149)', () => {
  it('heute: wie REQ-024, Sitzung mit dem Zeitpunkt jetzt', () => {
    const r = fortschrittSichernAm(buch({ aktuelleSeite: 10 }), 'seite', 42, '2026-12-07', heute);
    expect(r.ok && r.buch.aktuelleSeite).toBe(42);
    expect(r.ok && r.buch.sitzungen).toEqual([{ zeitpunkt: heute.toISOString(), seite: 42 }]);
  });

  it('Fall A: früherer Tag ohne spätere Sitzung → Fortschritt 150, Sitzung am 05.12. um 12:00', () => {
    const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3, 9), seite: 100 }] });
    const r = fortschrittSichernAm(b, 'seite', 150, '2026-12-05', heute);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.buch.aktuelleSeite).toBe(150);
    expect(r.buch.sitzungen?.[1]).toEqual({ zeitpunkt: um(5), seite: 150 });
  });

  it('Fall A ohne Steigerung: keine Sitzung (REQ-024)', () => {
    const b = buch({ aktuelleSeite: 100, sitzungen: [{ zeitpunkt: um(3), seite: 100 }] });
    const r = fortschrittSichernAm(b, 'seite', 90, '2026-12-05', heute);
    expect(r.ok && r.buch.sitzungen).toHaveLength(1);
    expect(r.ok && r.buch.aktuelleSeite).toBe(90);
  });

  it('Fall B: Nachtrag zwischen Sitzungen, aktuelle Seite bleibt 250', () => {
    const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5, 20), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
    expect(istNachtrag(b, '2026-12-06', heute)).toBe(true);
    const r = fortschrittSichernAm(b, 'seite', 214, '2026-12-06', heute);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.buch.aktuelleSeite).toBe(250);
    expect(r.buch.sitzungen).toContainEqual({ zeitpunkt: um(6), seite: 214 });
  });

  it.each([260, 180, 170, 0])('Fall B ungültig: %i liegt nicht zwischen 180 (exkl.) und 250 (inkl.)', (wert) => {
    const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(5), seite: 180 }, { zeitpunkt: um(7, 8), seite: 250 }] });
    expect(fortschrittSichernAm(b, 'seite', wert, '2026-12-06', heute)).toEqual({ ok: false });
  });

  it('Fall B: Obergrenze ist inklusive, ohne vorherige Sitzung muss der Wert > 0 sein', () => {
    const b = buch({ aktuelleSeite: 250, sitzungen: [{ zeitpunkt: um(7, 8), seite: 250 }] });
    expect(fortschrittSichernAm(b, 'seite', 250, '2026-12-06', heute).ok).toBe(true);
    expect(fortschrittSichernAm(b, 'seite', 0, '2026-12-06', heute).ok).toBe(false);
  });

  it('Modus „%“: Prozentwert bleibt 50, gestern Sitzung mit 30 % (= Seite 120)', () => {
    const b = buch({ fortschrittsmodus: 'prozent', fortschrittProzent: 50, sitzungen: [{ zeitpunkt: um(7, 8), seite: 200 }] });
    const r = fortschrittSichernAm(b, 'prozent', 30, '2026-12-06', heute);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.buch.fortschrittProzent).toBe(50);
    expect(r.buch.sitzungen?.at(-1)).toEqual({ zeitpunkt: um(6), seite: 120 });
  });

  it('heute und Zukunft sind nie ein Nachtrag; ungültiger Tag speichert nichts', () => {
    const b = buch({ sitzungen: [{ zeitpunkt: um(7, 8), seite: 10 }] });
    expect(istNachtrag(b, '2026-12-07', heute)).toBe(false);
    expect(fortschrittSichernAm(b, 'seite', 20, '2026-13-40', new Date(2027, 0, 1)).ok).toBe(false);
    expect(tagAlsDatum('2026-02-30')).toBeUndefined();
  });
});

describe('Statistik in zeitlicher Reihenfolge (REQ-149, AK-7)', () => {
  // Reihenfolge des Anlegens: 05.12., 07.12., dann Nachtrag 06.12.
  const b = buch({
    aktuelleSeite: 250,
    sitzungen: [
      { zeitpunkt: um(5, 20), seite: 180 },
      { zeitpunkt: um(7, 8), seite: 250 },
      { zeitpunkt: um(6), seite: 214 },
    ],
  });

  it('Seiten je Tag aus der Differenz zur zeitlich vorherigen Sitzung: 180, 34, 36', () => {
    const s = seitenJeTag([b]);
    expect(s.get('2026-12-05')?.inSessions).toBe(180);
    expect(s.get('2026-12-06')?.inSessions).toBe(34);
    expect(s.get('2026-12-07')?.inSessions).toBe(36);
  });

  it('Lesetag, Serie 3 Tage, Kalender zeigt das Buch am 06.12., Punkte der Monatsansicht', () => {
    const z = zeitraumFuer('monat', heute);
    expect(lesetage([b], z).gelesen).toBe(3);
    expect(serie([b], heute)).toBe(3);
    expect(kalender([b], z, heute).tage.find((t) => t.schluessel === '2026-12-06')?.buch?.id).toBe('b');
    expect([...sitzungstage(b)].sort()).toEqual(['2026-12-05', '2026-12-06', '2026-12-07']);
  });
});
