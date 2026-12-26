import { useState } from 'react';
import type { Bildquelle } from '@/bild/bildquelle';
import BlattUnten, { sichernStil } from '@/buchdetails/BlattUnten';
import { refVon, type Ort, type Szene } from '@/domain/figuren';
import { istSeite } from '@/domain/zitat';
import { abstand } from '@/theme';
import { BuchWahl, Feld, FigurenWahl, LoeschFrage, LoeschKnopf, LOESCH_FEHLER, QUER, useBlattAblauf } from './bausteine';
import { umgeschaltet } from './BlattOrt';
import { bilderAblegen, bilderEntwurf, useBilderFeld } from './useBilderFeld';
import type { FigurenBereit } from './useFiguren';

/** Blatt „Neue Szene“ bzw. „Szene ändern“ an einem Ort (REQ-194). */
export default function BlattSzene({ f, ort, id: vorhanden, bildquelle }: { f: FigurenBereit; ort: Ort; id?: string; bildquelle?: Bildquelle }) {
  const { buch, stand } = f;
  const [id] = useState(() => vorhanden ?? crypto.randomUUID());
  const gespeichert = ort.szenen.find((s) => s.id === id);
  const [start] = useState(() => ({
    titel: gespeichert?.titel ?? '',
    text: gespeichert?.text ?? '',
    buch: gespeichert?.buch ?? refVon(buch),
    seite: gespeichert?.seite === undefined ? '' : String(gespeichert.seite),
    figurIds: gespeichert?.figurIds ?? [],
    bilder: bilderEntwurf(gespeichert?.bilder),
  }));
  const [e, setE] = useState(start);
  const [fehler, setFehler] = useState({ titel: false, seite: false });
  const [loeschFrage, setLoeschFrage] = useState(false);
  const setze = (teil: Partial<typeof e>) => {
    setE((alt) => ({ ...alt, ...teil }));
    setFehler((alt) => ({ titel: alt.titel && !('titel' in teil), seite: alt.seite && !('seite' in teil) }));
  };
  const zu = () => f.setBlatt(null);
  const ablauf = useBlattAblauf(() => JSON.stringify(e) !== JSON.stringify(start), zu);
  const { feld: bilderFeld, fenster: bilderFenster } = useBilderFeld({
    wert: e.bilder,
    onWert: (aendern) => setE((alt) => ({ ...alt, bilder: aendern(alt.bilder) })),
    verhaeltnis: QUER,
    name: e.titel,
    laden: f.ausschnitt,
    ganzLaden: f.ganzesBild,
    bildquelle,
  });

  /** Ändert die Szenen des gespeicherten Ortes; alles andere an ihm bleibt, wie es ist. */
  const szenenSichern = (aendern: (szenen: Szene[], ablegen: (bild: string) => Promise<string>) => Promise<Szene[]>) =>
    f.ortSichern(ort.id, async (ablegen, alt) => {
      if (!alt) throw new Error('Ort nicht mehr vorhanden');
      return { ...alt, szenen: await aendern(alt.szenen, ablegen) };
    });

  const sichern = async () => {
    const roh = e.seite.trim();
    const seite = roh === '' ? undefined : /^\d+$/.test(roh) ? Number(roh) : NaN;
    const falsch = { titel: e.titel.trim() === '', seite: seite !== undefined && !istSeite(seite) };
    setFehler(falsch);
    if (falsch.titel || falsch.seite) return;
    const ok = await ablauf.ausfuehren(() =>
      szenenSichern(async (szenen, ablegen) => {
        const szene: Szene = {
          id,
          titel: e.titel.trim(),
          ...(e.text.trim() ? { text: e.text.trim() } : {}),
          buch: e.buch,
          ...(seite === undefined ? {} : { seite }),
          figurIds: e.figurIds,
          bilder: await bilderAblegen(e.bilder, ablegen),
        };
        return szenen.some((s) => s.id === id) ? szenen.map((s) => (s.id === id ? szene : s)) : [...szenen, szene];
      }),
    );
    if (ok) zu();
  };
  const loeschen = async () => {
    setLoeschFrage(false);
    if (await ablauf.ausfuehren(() => szenenSichern(async (szenen) => szenen.filter((s) => s.id !== id)), LOESCH_FEHLER)) zu();
  };

  return (
    <>
      <BlattUnten
        titel={gespeichert ? 'Szene ändern' : 'Neue Szene'}
        onSchliessen={zu}
        vorSchliessen={ablauf.vorSchliessen}
        ziehbar
        nurInhaltScrollt
        ebene={1}
        attribute={{ 'data-blatt-szene': '' }}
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
        <Feld name="titel" titel="Titel" wert={e.titel} fehler={fehler.titel} onWert={(titel) => setze({ titel })} />
        <Feld name="text" titel="Was passiert?" zeilen={3} wert={e.text} onWert={(text) => setze({ text })} />
        <BuchWahl titel="Buch" attribut="data-szene-buch" sagaId={ort.sagaId} stand={stand} wert={e.buch} onWert={(b) => setze({ buch: b })} />
        <Feld name="seite" titel="Seite" zahl wert={e.seite} fehler={fehler.seite} onWert={(seite) => setze({ seite })} />
        {f.figuren.length > 0 ? <FigurenWahl titel="Figuren" attribut="data-figur-wahl" figuren={f.figuren} gewaehlt={e.figurIds} onAntippen={(x) => setze({ figurIds: umgeschaltet(e.figurIds, x) })} laden={f.ausschnitt} /> : null}
        {gespeichert ? <LoeschKnopf text="Szene löschen" onClick={() => setLoeschFrage(true)} /> : null}
      </BlattUnten>
      {bilderFenster}
      {ablauf.fenster}
      {loeschFrage && gespeichert ? (
        <LoeschFrage text={`‚${gespeichert.titel}‘ mit allen Bildern wirklich löschen?`} gesperrt={ablauf.beschaeftigt} onLoeschen={() => void loeschen()} onAbbrechen={() => setLoeschFrage(false)} />
      ) : null}
    </>
  );
}
