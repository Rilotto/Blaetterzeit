/**
 * Akzeptanztests REQ-190 – Zugehörigkeit der Karten: zufällige Folgen von Änderungen an Sagas und Büchern.
 * Abgeleitet aus dem REQ-Text („Es darf nie still Karten einer Saga verlieren“); Fachlogik src/domain/figuren.ts laut
 * sprints/sprint-18/plan-0.18.8.md. Die einzelnen Fälle prüft REQ-190-figuren-und-orte-uebersicht.test.tsx in der App.
 */
import { describe, expect, it } from 'vitest';
import { refVon, sagaAbgleichen, sichtbareKarten, vorBuchLoeschen, type Karte, type SagaStand } from '@/domain/figuren';

type Buch = SagaStand['buecher'][number];
interface Welt {
  buecher: Buch[];
  listen: { id: string; art: 'saga'; name: string }[];
  zugehoerigkeiten: { listeId: string; buchId: string }[];
  karten: Karte[];
}
/** Wiederholbarer Zufall. */
const wuerfel = (saat: number) => () => {
  saat = (saat * 1103515245 + 12345) % 2147483648;
  return saat / 2147483648;
};

describe('REQ-190 Zugehörigkeit', () => {
  it.each(Array.from({ length: 40 }, (_, i) => i + 1))('[REQ-190/AK-8] Folge %i: Karten verschwinden nur mit ihrem Buch ohne Saga und bleiben sonst erreichbar', (saat) => {
    const z = wuerfel(saat * 7919);
    const eins = <T>(a: readonly T[]): T => a[Math.floor(z() * a.length)];
    const w: Welt = {
      buecher: [1, 2, 2.5, undefined].map((bandnummer, i) => ({ id: `b${i}`, titel: `Buch ${i}`, ...(bandnummer === undefined ? {} : { bandnummer }) })),
      listen: ['s1', 's2'].map((id) => ({ id, art: 'saga', name: id })),
      zugehoerigkeiten: [],
      karten: [],
    };
    w.karten = w.buecher.map((b, i) => ({
      id: `k${i}`,
      art: 'figur',
      buchId: b.id,
      angelegtAm: new Date(i).toISOString(),
      name: `Figur ${i}`,
      erstes: refVon(b),
      bilder: [{ id: `v${i}`, ausschnittId: `a${i}` }],
      steckbrief: { alter: String(i) },
      eigene: [],
      status: [{ ab: refVon(b), wert: 'lebt' }],
      eigenschaften: ['stur'],
    }));
    const inhalt = (k: Karte) => JSON.stringify([k.name, k.erstes, k.bilder, k.art === 'figur' && [k.steckbrief, k.status, k.eigenschaften]]);
    const vorher = new Map(w.karten.map((k) => [k.id, inhalt(k)]));

    for (let schritt = 0; schritt < 25; schritt++) {
      const [b, l] = [w.buecher.length ? eins(w.buecher) : undefined, w.listen.length ? eins(w.listen) : undefined];
      const wurf = z();
      let geloescht: string[] = [];
      if (wurf < 0.5 && b && l) {
        const drin = w.zugehoerigkeiten.some((x) => x.listeId === l.id && x.buchId === b.id);
        w.zugehoerigkeiten = drin ? w.zugehoerigkeiten.filter((x) => x.listeId !== l.id || x.buchId !== b.id) : [...w.zugehoerigkeiten, { listeId: l.id, buchId: b.id }];
      } else if (wurf < 0.6 && l) {
        w.listen = w.listen.filter((x) => x !== l);
        w.zugehoerigkeiten = w.zugehoerigkeiten.filter((x) => x.listeId !== l.id);
      } else if (wurf < 0.7 && b) {
        const r = vorBuchLoeschen(w.karten, b.id, w);
        const inSaga = w.zugehoerigkeiten.some((x) => x.buchId === b.id);
        geloescht = r.loeschen;
        if (inSaga) expect(geloescht, `Schritt ${schritt}: Buch in einer Saga gelöscht`).toEqual([]);
        else for (const id of geloescht) expect(w.karten.find((k) => k.id === id)?.sagaId).toBeUndefined();
        w.karten = r.karten.filter((k) => !geloescht.includes(k.id));
        w.zugehoerigkeiten = w.zugehoerigkeiten.filter((x) => x.buchId !== b.id);
        w.buecher = w.buecher.filter((x) => x !== b);
      } else if (wurf < 0.8) {
        w.listen = [...w.listen, { id: `s${schritt + 3}`, art: 'saga', name: `s${schritt + 3}` }];
      } else if (w.buecher.length < 5) {
        w.buecher = [...w.buecher, { id: `n${schritt}`, titel: `Neu ${schritt}`, bandnummer: schritt }];
      }
      for (const id of geloescht) vorher.delete(id);
      w.karten = sagaAbgleichen(w.karten, w);
      expect(w.karten.map((k) => k.id).sort(), `Schritt ${schritt}`).toEqual([...vorher.keys()].sort());
      for (const k of w.karten) {
        expect(inhalt(k), `Schritt ${schritt}: Angaben von ${k.id}`).toBe(vorher.get(k.id));
        const mitglieder = w.zugehoerigkeiten.filter((x) => x.listeId === k.sagaId);
        if (k.sagaId === undefined) {
          const heim = w.buecher.find((x) => x.id === k.buchId);
          expect(heim, `Schritt ${schritt}: Buch zu ${k.id}`).toBeDefined();
          expect(sichtbareKarten([k], heim!, w.zugehoerigkeiten, w.buecher)).toHaveLength(1);
          expect(w.zugehoerigkeiten.some((x) => x.buchId === k.buchId), `Schritt ${schritt}: ${k.id} folgt ihrem Buch in die Saga`).toBe(false);
        } else if (mitglieder.length === 0) {
          expect(w.buecher.some((x) => x.id === k.erstes.buchId), `Schritt ${schritt}: ${k.id} bleibt nur ohne eigenes Buch bei der leeren Saga`).toBe(false);
        }
      }
    }
  });
});
