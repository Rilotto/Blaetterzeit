import { useState } from 'react';
import type { Bildquelle } from '@/bild/bildquelle';
import BlattUnten, { sichernStil } from '@/buchdetails/BlattUnten';
import { neueZugehoerigkeit, refVon, type Ort } from '@/domain/figuren';
import { abstand } from '@/theme';
import { BuchWahl, Feld, FigurenWahl, LoeschFrage, LoeschKnopf, LOESCH_FEHLER, QUER, useBlattAblauf } from './bausteine';
import { naechsterZeitpunkt } from './naechsterZeitpunkt';
import { bilderAblegen, bilderEntwurf, useBilderFeld } from './useBilderFeld';
import type { FigurenBereit } from './useFiguren';

/** Schaltet eine Figur um; in diesem Band verborgene Figuren stehen weiter in der Liste und bleiben erhalten. */
export const umgeschaltet = (ids: readonly string[], id: string): string[] => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

/** Blatt „Neuer Ort“ bzw. „Ort ändern“ (REQ-194). */
export default function BlattOrt({ f, id: vorhanden, jetzt, bildquelle }: { f: FigurenBereit; id?: string; jetzt: () => Date; bildquelle?: Bildquelle }) {
  const { buch, stand } = f;
  const [id] = useState(() => vorhanden ?? crypto.randomUUID());
  const gespeichert = stand.karten.find((k): k is Ort => k.id === id && k.art === 'ort');
  const [start] = useState(() => ({
    name: gespeichert?.name ?? '',
    ortsart: gespeichert?.ortsart ?? '',
    erstes: gespeichert?.erstes ?? refVon(buch),
    beschreibung: gespeichert?.beschreibung ?? '',
    figurIds: gespeichert?.figurIds ?? [],
    bilder: bilderEntwurf(gespeichert?.bilder),
  }));
  const [e, setE] = useState(start);
  const [nameFehlt, setNameFehlt] = useState(false);
  const [loeschFrage, setLoeschFrage] = useState(false);
  const setze = (teil: Partial<typeof e>) => setE((alt) => ({ ...alt, ...teil }));
  const zu = () => f.setBlatt(null);
  const ablauf = useBlattAblauf(() => JSON.stringify(e) !== JSON.stringify(start), zu);
  const { feld: bilderFeld, fenster: bilderFenster } = useBilderFeld({
    wert: e.bilder,
    onWert: (aendern) => setE((alt) => ({ ...alt, bilder: aendern(alt.bilder) })),
    verhaeltnis: QUER,
    name: e.name,
    laden: f.ausschnitt,
    ganzLaden: f.ganzesBild,
    bildquelle,
  });

  const sichern = async () => {
    if (e.name.trim() === '') {
      setNameFehlt(true);
      return;
    }
    const ok = await ablauf.ausfuehren(() =>
      f.ortSichern(id, async (ablegen, alt) => {
        const basis: Ort = alt ?? {
          id,
          art: 'ort',
          ...neueZugehoerigkeit(buch.id, stand),
          angelegtAm: naechsterZeitpunkt(stand.karten, jetzt()),
          name: '',
          erstes: e.erstes,
          bilder: [],
          figurIds: [],
          szenen: [],
        };
        const { ortsart: _a, beschreibung: _b, ...rest } = basis;
        void [_a, _b];
        return {
          ...rest,
          name: e.name.trim(),
          ...(e.ortsart.trim() ? { ortsart: e.ortsart.trim() } : {}),
          ...(e.beschreibung.trim() ? { beschreibung: e.beschreibung.trim() } : {}),
          erstes: e.erstes,
          figurIds: e.figurIds,
          bilder: await bilderAblegen(e.bilder, ablegen),
        };
      }),
    );
    if (ok) zu();
  };
  const loeschen = async () => {
    setLoeschFrage(false);
    if (await ablauf.ausfuehren(() => f.karteLoeschen(id), LOESCH_FEHLER)) zu();
  };

  return (
    <>
      <BlattUnten
        titel={gespeichert ? 'Ort ändern' : 'Neuer Ort'}
        onSchliessen={zu}
        vorSchliessen={ablauf.vorSchliessen}
        ziehbar
        nurInhaltScrollt
        ebene={1}
        attribute={{ 'data-blatt-ort': '' }}
        fuss={
          <>
            {ablauf.hinweis}
            <button type="button" data-sichern="" disabled={ablauf.beschaeftigt} onClick={() => void sichern()} style={{ ...sichernStil, marginTop: abstand('s') }}>
              Sichern
            </button>
          </>
        }
      >
        {bilderFeld}
        <Feld
          name="name"
          titel="Name"
          wert={e.name}
          fehler={nameFehlt}
          onWert={(name) => {
            setNameFehlt(false);
            setze({ name });
          }}
        />
        <Feld name="ortsart" titel="Art" platzhalter="z. B. Stadt" wert={e.ortsart} onWert={(ortsart) => setze({ ortsart })} />
        <BuchWahl titel="Erstes Auftreten" attribut="data-erstes" sagaId={(gespeichert ?? neueZugehoerigkeit(buch.id, stand)).sagaId} stand={stand} wert={e.erstes} onWert={(erstes) => setze({ erstes })} />
        <Feld name="beschreibung" titel="Beschreibung" zeilen={4} wert={e.beschreibung} onWert={(beschreibung) => setze({ beschreibung })} />
        {f.figuren.length > 0 ? <FigurenWahl titel="Figuren hier" attribut="data-figur-wahl" figuren={f.figuren} gewaehlt={e.figurIds} onAntippen={(x) => setze({ figurIds: umgeschaltet(e.figurIds, x) })} laden={f.ausschnitt} /> : null}
        {gespeichert ? <LoeschKnopf text="Ort löschen" onClick={() => setLoeschFrage(true)} /> : null}
      </BlattUnten>
      {bilderFenster}
      {ablauf.fenster}
      {loeschFrage && gespeichert ? (
        <LoeschFrage
          text={`‚${gespeichert.name}‘ wirklich löschen? Alle Szenen und Bilder dieses Ortes gehen dabei verloren${gespeichert.sagaId ? ', in allen Büchern der Saga' : ''}.`}
          gesperrt={ablauf.beschaeftigt}
          onLoeschen={() => void loeschen()}
          onAbbrechen={() => setLoeschFrage(false)}
        />
      ) : null}
    </>
  );
}
