import { useState } from 'react';
import BlattUnten, { blattHinweisStil, sichernStil } from '@/buchdetails/BlattUnten';
import { beziehungAendern, BEZIEHUNGSARTEN, refText, refVon, staendeBis, type Beziehung, type Figur } from '@/domain/figuren';
import { abstand, figurenFarbe, kartenSchatten, rezensionFarbe, stilRolle, textstufe } from '@/theme';
import { gruppenStil, umschalterKnopfStil, umschalterPilleStil } from '@/profil/Umschaltleiste';
import { Ausschnitt, BuchWahl, EinfachWahl, Feld, FigurenWahl, Gruppe, HOCH, kachelStil, LoeschFrage, LoeschKnopf, LOESCH_FEHLER, useBlattAblauf } from './bausteine';
import type { FigurenBereit } from './useFiguren';

/** Blatt „Beziehung“ bzw. „Beziehung ändern“ (REQ-193), geöffnet bei `figur`. */
export default function BlattBeziehung({ f, figur, beziehung, onSchliessen }: { f: FigurenBereit; figur: Figur; beziehung?: Beziehung; onSchliessen: () => void }) {
  const { buch, stand } = f;
  const [id] = useState(() => beziehung?.id ?? crypto.randomUUID());
  // Nur Stände, die in diesem Buch schon bekannt sind; spätere bleiben unerwähnt.
  const aktuell = beziehung ? staendeBis(beziehung.staende, buch, stand.buecher).at(-1) : undefined;
  const [start] = useState({ zu: '', art: aktuell?.art ?? '', gegenseitig: undefined as boolean | undefined, seit: refVon(buch), notiz: aktuell?.notiz ?? '' });
  const [e, setE] = useState(start);
  const [modus, setModus] = useState<'neu' | 'ueberschreiben'>('neu');
  const [fehler, setFehler] = useState({ zu: false, art: false, gegenseitig: false });
  const [loeschFrage, setLoeschFrage] = useState(false);
  const ablauf = useBlattAblauf(() => modus !== 'neu' || JSON.stringify(e) !== JSON.stringify(start), onSchliessen);
  const setze = (teil: Partial<typeof e>) => {
    setE((alt) => ({ ...alt, ...teil }));
    setFehler((alt) => ({ zu: alt.zu && !('zu' in teil), art: alt.art && !('art' in teil), gegenseitig: alt.gegenseitig && !('gegenseitig' in teil) }));
  };

  const andere = beziehung ? f.figuren.find((x) => x.id === (beziehung.vonId === figur.id ? beziehung.zuId : beziehung.vonId)) : f.figuren.find((x) => x.id === e.zu);
  const waehlbar = f.figuren.filter((x) => x.id !== figur.id);
  const art = e.art.trim();
  const notiz = e.notiz.trim();
  // Stammt der aktuelle Stand schon aus diesem Buch, wird er ohne Wahl ersetzt.
  const mitWahl = aktuell !== undefined && aktuell.ab.buchId !== buch.id;
  const hier = refText(refVon(buch), buch, stand.buecher);

  const sichern = async () => {
    const fehlt = { zu: !beziehung && !e.zu, art: art === '', gegenseitig: !beziehung && e.gegenseitig === undefined };
    setFehler(fehlt);
    if (fehlt.zu || fehlt.art || fehlt.gegenseitig) return;
    const werte = { art, ...(notiz ? { notiz } : {}) };
    // Nichts geändert: kein neuer Stand.
    const unveraendert = aktuell !== undefined && art === aktuell.art && notiz === (aktuell.notiz ?? '').trim();
    const ok =
      unveraendert ||
      (await ablauf.ausfuehren(() =>
        f.beziehungSichern(id, (gespeichert) => {
          const alt = gespeichert ?? beziehung;
          if (alt) return beziehungAendern(alt, buch, werte, modus, stand.buecher);
          return { id, vonId: figur.id, zuId: e.zu, gegenseitig: e.gegenseitig === true, staende: [{ ab: e.seit, ...werte }] };
        }),
      ));
    if (ok) onSchliessen();
  };
  const loeschen = async () => {
    setLoeschFrage(false);
    if (await ablauf.ausfuehren(() => f.beziehungLoeschen(id), LOESCH_FEHLER)) onSchliessen();
  };

  const bild = (x: Figur, breite: number) => (
    <span style={{ display: 'block', flex: `0 0 ${breite}px`, width: `${breite}px` }}>
      <Ausschnitt bild={x.bilder[0]} name={x.name} laden={f.ausschnitt} verhaeltnis={HOCH} radius={11} buchstabe="abschnitt" />
    </span>
  );
  const wahl = (wert: 'neu' | 'ueberschreiben', titel: string, text: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', padding: `${abstand('m')} 0`, ...(wert === 'neu' ? { borderBottom: `1.5px solid ${figurenFarbe('trennlinie')}` } : {}) }}>
      <button type="button" role="radio" data-stand={wert} aria-checked={modus === wert} onClick={() => setModus(wert)} style={{ ...kachelStil, display: 'flex', alignItems: 'center', gap: abstand('m'), textAlign: 'left', ...textstufe('text'), fontWeight: 600 }}>
        <span aria-hidden="true" style={{ flex: '0 0 21px', height: '21px', boxSizing: 'border-box', borderRadius: '50%', border: modus === wert ? `6.5px solid ${figurenFarbe('gewaehlt')}` : `1.5px solid ${figurenFarbe('nebentext')}` }} />
        <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{titel}</span>
      </button>
      <span style={{ margin: `${abstand('xs')} 0 0 33px`, ...textstufe('meta'), lineHeight: 1.4, overflowWrap: 'break-word', color: figurenFarbe('nebentext') }}>{text}</span>
    </div>
  );

  return (
    <>
      <BlattUnten
        titel={beziehung ? 'Beziehung ändern' : 'Beziehung'}
        onSchliessen={onSchliessen}
        vorSchliessen={ablauf.vorSchliessen}
        ziehbar
        nurInhaltScrollt
        ebene={2}
        attribute={{ 'data-blatt-beziehung': '' }}
        fuss={
          <>
            {ablauf.hinweis}
            <button type="button" data-sichern="" disabled={ablauf.beschaeftigt} onClick={() => void sichern()} style={{ ...sichernStil, marginTop: abstand('s') }}>
              Sichern
            </button>
          </>
        }
      >
        {beziehung && andere && aktuell ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: abstand('l') }}>
            {bild(andere, 54)}
            <div style={{ minWidth: 0, ...textstufe('text'), lineHeight: 1.5, overflowWrap: 'break-word', color: figurenFarbe('nebentext') }}>
              <span style={{ display: 'block', fontWeight: 600, color: figurenFarbe('name') }}>
                {figur.name} und {andere.name}
              </span>
              {aktuell.art}, seit {refText(aktuell.ab, buch, stand.buecher)}
              {beziehung.gegenseitig ? '' : ', einseitig'}
            </div>
          </div>
        ) : waehlbar.length > 0 ? (
          <FigurenWahl titel={`${figur.name} und …`} attribut="data-beziehung-zu" figuren={waehlbar} gewaehlt={e.zu ? [e.zu] : []} onAntippen={(zu) => setze({ zu })} laden={f.ausschnitt} fehler={fehler.zu} />
        ) : (
          <p style={{ ...blattHinweisStil, textAlign: 'center', ...(fehler.zu ? {} : { color: figurenFarbe('nebentext') }) }}>Lege zuerst eine weitere Figur an.</p>
        )}
        <EinfachWahl titel={beziehung ? 'Neue Beziehung' : 'Art der Beziehung'} attribut="data-beziehung-art" optionen={BEZIEHUNGSARTEN} wert={e.art} onWert={(a) => setze({ art: a })} eigenesFeld="beziehung-art" fehler={fehler.art} />
        {beziehung ? null : (
          <Gruppe titel="Gilt das auch umgekehrt?" fehler={fehler.gegenseitig}>
            <div {...stilRolle('leiste')} style={{ ...gruppenStil, marginTop: abstand('s'), height: 'auto', minHeight: '44px', color: rezensionFarbe('reiterInaktivIcon') }}>
              {e.gegenseitig === undefined ? null : <div aria-hidden="true" {...stilRolle('leistenpille')} style={umschalterPilleStil(e.gegenseitig ? 0 : 1, 2)} />}
              {([['ja', true, 'Ja, für beide'], ['nein', false, `Nein, nur ${figur.name}`]] as const).map(([wert, gegenseitig, text]) => (
                <button key={wert} type="button" data-umgekehrt={wert} aria-pressed={e.gegenseitig === gegenseitig} onClick={() => setze({ gegenseitig })} {...stilRolle('reiter')} style={{ ...umschalterKnopfStil(e.gegenseitig === gegenseitig), minWidth: 0, minHeight: '36px', padding: `${abstand('xs')} ${abstand('s')}`, lineHeight: 1.2, overflowWrap: 'break-word' }}>
                  {text}
                </button>
              ))}
            </div>
          </Gruppe>
        )}
        {beziehung ? null : <BuchWahl titel="Seit" attribut="data-seit" sagaId={figur.sagaId} stand={stand} wert={e.seit} onWert={(seit) => setze({ seit })} />}
        <Feld name="notiz" titel="Notiz" zeilen={2} wert={e.notiz} onWert={(n) => setze({ notiz: n })} />
        {mitWahl ? (
          <div role="radiogroup" aria-label="Was soll mit dem alten Stand passieren?" {...stilRolle('karte')} style={{ margin: `${abstand('l')} 2px 0`, padding: `${abstand('xs')} ${abstand('l')}`, borderRadius: '22px', backgroundColor: figurenFarbe('flaeche'), boxShadow: kartenSchatten }}>
            {wahl('neu', `Neuer Stand ab ${hier}`, `${aktuell.art} (${refText(aktuell.ab, buch, stand.buecher)}) → ${art || '…'} (${hier})`)}
            {wahl('ueberschreiben', 'Alten Stand überschreiben', `„${aktuell.art}“ wird durch „${art || '…'}“ ersetzt`)}
          </div>
        ) : null}
        {beziehung ? <LoeschKnopf text="Beziehung löschen" onClick={() => setLoeschFrage(true)} /> : null}
      </BlattUnten>
      {ablauf.fenster}
      {loeschFrage ? (
        <LoeschFrage
          text={`Diese Beziehung${andere ? ` zu ‚${andere.name}‘` : ''} mit ihrem ganzen Verlauf löschen?${figur.sagaId ? ' Sie verschwindet in allen Büchern der Saga.' : ''}`}
          gesperrt={ablauf.beschaeftigt}
          onLoeschen={() => void loeschen()}
          onAbbrechen={() => setLoeschFrage(false)}
        />
      ) : null}
    </>
  );
}
