import { useState, type CSSProperties } from 'react';
import { neuPilleStil, Pille, pillenStil } from '@/auswahl/bausteine';
import type { Bildquelle } from '@/bild/bildquelle';
import { Ceo } from '@/bibliothek/Symbole';
import BlattUnten, { blattEingabeStil, sichernStil } from '@/buchdetails/BlattUnten';
import {
  beziehungenVon,
  gehoertZu,
  neueZugehoerigkeit,
  refText,
  refVon,
  ROLLEN,
  standAendern,
  standIn,
  STATUS,
  STECKBRIEF,
  type Beziehung,
  type BuchRef,
  type Figur,
  type Stand,
  type StatusId,
  type SteckbriefId,
} from '@/domain/figuren';
import { abstand, figurenFarbe, stilRolle, textstufe } from '@/theme';
import { Aufklappen, Ausschnitt, BuchWahl, EinfachWahl, Feld, HOCH, kachelStil, LoeschFrage, LoeschKnopf, LOESCH_FEHLER, useBlattAblauf } from './bausteine';
import BlattBeziehung from './BlattBeziehung';
import { naechsterZeitpunkt } from './naechsterZeitpunkt';
import { bilderAblegen, bilderEntwurf, bilderNachSichern, useBilderFeld, type BilderEntwurf } from './useBilderFeld';
import type { FigurenBereit } from './useFiguren';

interface Entwurf {
  name: string;
  beinamen: string;
  rolle: string;
  erstes: BuchRef;
  steckbrief: Partial<Record<SteckbriefId, string>>;
  eigene: { name: string; wert: string }[];
  status: StatusId | null;
  eigenschaften: string[];
  eindruck: string;
  wunschbesetzung: string;
  bilder: BilderEntwurf;
}

const gleich = (a: string, b: string): boolean => a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de');
/** Fügt eine Eigenschaft hinzu; dieselbe steht je Figur nur einmal. */
const mitEigenschaft = (alle: string[], neu: string): string[] => (neu.trim() === '' || alle.some((e) => gleich(e, neu)) ? alle : [...alle, neu.trim()]);

const eingabeZeileStil: CSSProperties = { ...blattEingabeStil, textAlign: 'left', fontWeight: 400, minWidth: 0 };
const xStil: CSSProperties = { ...kachelStil, flex: '0 0 auto', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' };

/** Blatt „Neue Figur“ bzw. „Figur ändern“ (REQ-191), mit den Beziehungen der Figur (REQ-193). */
export default function BlattFigur({ f, id: vorhanden, jetzt, bildquelle }: { f: FigurenBereit; id?: string; jetzt: () => Date; bildquelle?: Bildquelle }) {
  const { buch, stand } = f;
  const [id] = useState(() => vorhanden ?? crypto.randomUUID());
  const gespeichert = stand.karten.find((k): k is Figur => k.id === id && k.art === 'figur');
  const [start, setStart] = useState<Entwurf>(() => ({
    name: gespeichert?.name ?? '',
    beinamen: gespeichert?.beinamen ?? '',
    rolle: gespeichert?.rolle ?? '',
    erstes: gespeichert?.erstes ?? refVon(buch),
    steckbrief: gespeichert?.steckbrief ?? {},
    eigene: gespeichert?.eigene ?? [],
    status: gespeichert ? (standIn(gespeichert.status, buch, stand.buecher)?.wert ?? null) : null,
    eigenschaften: gespeichert?.eigenschaften ?? [],
    eindruck: gespeichert?.eindruck ?? '',
    wunschbesetzung: gespeichert?.wunschbesetzung ?? '',
    bilder: bilderEntwurf(gespeichert?.bilder),
  }));
  const [e, setE] = useState(start);
  const [eigenschaft, setEigenschaft] = useState('');
  const [nameFehlt, setNameFehlt] = useState(false);
  const [loeschFrage, setLoeschFrage] = useState(false);
  const [beziehung, setBeziehung] = useState<Beziehung | 'neu' | null>(null);
  const setze = (teil: Partial<Entwurf>) => setE((alt) => ({ ...alt, ...teil }));

  const zu = () => f.setBlatt(null);
  const ablauf = useBlattAblauf(() => eigenschaft.trim() !== '' || JSON.stringify(e) !== JSON.stringify(start), zu);
  const { feld: bilderFeld, fenster: bilderFenster } = useBilderFeld({
    wert: e.bilder,
    onWert: (aendern) => setE((alt) => ({ ...alt, bilder: aendern(alt.bilder) })),
    verhaeltnis: HOCH,
    name: e.name,
    laden: f.ausschnitt,
    ganzLaden: f.ganzesBild,
    bildquelle,
  });

  const zugehoerigkeit = gespeichert ?? neueZugehoerigkeit(buch.id, stand);

  /** Sichert den Entwurf; danach ist er der neue Ausgangsstand. `false` ohne Name oder bei einem Fehler. */
  const sichern = async (danach: () => void): Promise<void> => {
    if (e.name.trim() === '') {
      setNameFehlt(true);
      return;
    }
    const eigenschaften = mitEigenschaft(e.eigenschaften, eigenschaft);
    await ablauf.ausfuehren(async () => {
      const figur = await f.figurSichern(id, async (ablegen, alt) => {
        const basis: Figur = alt ?? {
          id,
          art: 'figur',
          ...neueZugehoerigkeit(buch.id, stand),
          angelegtAm: naechsterZeitpunkt(stand.karten, jetzt()),
          name: '',
          erstes: e.erstes,
          bilder: [],
          steckbrief: {},
          eigene: [],
          status: [],
          eigenschaften: [],
        };
        const { beinamen: _b, rolle: _r, eindruck: _e, wunschbesetzung: _w, ...rest } = basis;
        void [_b, _r, _e, _w];
        const text = (k: 'beinamen' | 'rolle' | 'eindruck' | 'wunschbesetzung') => (e[k].trim() === '' ? {} : { [k]: e[k].trim() });
        return {
          ...rest,
          name: e.name.trim(),
          ...text('beinamen'),
          ...text('rolle'),
          ...text('eindruck'),
          ...text('wunschbesetzung'),
          erstes: e.erstes,
          steckbrief: Object.fromEntries(Object.entries(e.steckbrief).map(([k, w]) => [k, w.trim()]).filter(([, w]) => w !== '')),
          eigene: e.eigene.map((x) => ({ name: x.name.trim(), wert: x.wert.trim() })).filter((x) => x.name !== '' || x.wert !== ''),
          // Nur eine Änderung des Status gibt einen neuen Stand ab diesem Buch.
          status: e.status === start.status ? basis.status : standAendern<Stand<StatusId | null>>(basis.status, buch, { wert: e.status }, 'neu', stand.buecher),
          eigenschaften,
          bilder: await bilderAblegen(e.bilder, ablegen),
        };
      });
      setStart({ ...e, eigenschaften, bilder: bilderEntwurf(figur.bilder) });
      // Während des Sicherns Eingegebenes bleibt als Entwurf stehen.
      setE((alt) => ({ ...alt, eigenschaften: mitEigenschaft(alt.eigenschaften, eigenschaft), bilder: bilderNachSichern(alt.bilder, e.bilder, figur.bilder) }));
      setEigenschaft((alt) => (alt === eigenschaft ? '' : alt));
      danach();
    });
  };

  const loeschen = async () => {
    setLoeschFrage(false);
    if (await ablauf.ausfuehren(() => f.karteLoeschen(id), LOESCH_FEHLER)) zu();
  };

  // Eigenschaften anderer Figuren; solche, die in diesem Band noch nicht vorkommen, verraten nichts.
  const vorschlaege =
    eigenschaft.trim() === ''
      ? []
      : [
          ...new Set(
            stand.karten.flatMap((k) =>
              k.art === 'figur' && k.id !== id && (f.figuren.some((s) => s.id === k.id) || !gehoertZu(k, buch.id, stand.zugehoerigkeiten)) ? k.eigenschaften : [],
            ),
          ),
        ]
          .filter((v) => v.toLocaleLowerCase('de').includes(eigenschaft.trim().toLocaleLowerCase('de')) && !e.eigenschaften.some((x) => gleich(x, v)))
          .slice(0, 8);
  const eigenschaftDazu = (text: string) => {
    setze({ eigenschaften: mitEigenschaft(e.eigenschaften, text) });
    setEigenschaft('');
  };

  const ausgefuellt =
    Object.values(e.steckbrief).filter((w) => w.trim() !== '').length + e.eigene.filter((x) => x.name.trim() !== '' || x.wert.trim() !== '').length + (e.status === null ? 0 : 1);
  const beziehungen = beziehungenVon(id, stand.beziehungen, f.figuren, buch, stand.buecher);
  const eigenesAendern = (i: number, teil: Partial<{ name: string; wert: string }>) => setze({ eigene: e.eigene.map((x, j) => (j === i ? { ...x, ...teil } : x)) });

  return (
    <>
      <BlattUnten
        titel={gespeichert ? 'Figur ändern' : 'Neue Figur'}
        onSchliessen={zu}
        vorSchliessen={ablauf.vorSchliessen}
        ziehbar
        nurInhaltScrollt
        ebene={1}
        attribute={{ 'data-blatt-figur': '' }}
        fuss={
          <>
            {ablauf.hinweis}
            <button type="button" data-sichern="" disabled={ablauf.beschaeftigt} onClick={() => void sichern(zu)} style={{ ...sichernStil, marginTop: abstand('s') }}>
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
        <Feld name="beinamen" titel="Spitz- und Decknamen" wert={e.beinamen} onWert={(beinamen) => setze({ beinamen })} />
        <EinfachWahl titel="Rolle" attribut="data-rolle" optionen={ROLLEN} wert={e.rolle} onWert={(rolle) => setze({ rolle })} abwaehlbar eigenesFeld="rolle" />
        <BuchWahl titel="Erstes Auftreten" attribut="data-erstes" sagaId={zugehoerigkeit.sagaId} stand={stand} wert={e.erstes} onWert={(erstes) => setze({ erstes })} />
        <div style={{ height: abstand('xl') }} />
        <Aufklappen id="steckbrief" titel="Steckbrief" anzahl={`${ausgefuellt} ausgefüllt`}>
          <EinfachWahl titel="Status" attribut="data-status" optionen={STATUS} wert={e.status ?? ''} onWert={(w) => setze({ status: STATUS.find((s) => s === w) ?? null })} abwaehlbar />
          {STECKBRIEF.map((s) => (
            <Feld key={s.id} name={s.id} titel={s.text} wert={e.steckbrief[s.id] ?? ''} onWert={(w) => setze({ steckbrief: { ...e.steckbrief, [s.id]: w } })} />
          ))}
          {e.eigene.map((x, i) => (
            <div key={i} data-eigenes-feld={i} style={{ display: 'flex', alignItems: 'center', gap: abstand('s'), marginTop: abstand('m') }}>
              <input data-feld="eigen-name" aria-label="Bezeichnung" placeholder="Bezeichnung" autoComplete="off" value={x.name} onChange={(ev) => eigenesAendern(i, { name: ev.target.value })} style={{ ...eingabeZeileStil, flex: '2 1 0' }} />
              <input data-feld="eigen-wert" aria-label="Wert" placeholder="Wert" autoComplete="off" value={x.wert} onChange={(ev) => eigenesAendern(i, { wert: ev.target.value })} style={{ ...eingabeZeileStil, flex: '3 1 0' }} />
              <button type="button" data-eigenes-feld-loeschen="" aria-label="Eigenes Feld löschen" onClick={() => setze({ eigene: e.eigene.filter((_, j) => j !== i) })} style={xStil}>
                <Ceo name="x" farbe={figurenFarbe('nebentext')} groesse={14} />
              </button>
            </div>
          ))}
          <button type="button" data-eigenes-feld-neu="" onClick={() => setze({ eigene: [...e.eigene, { name: '', wert: '' }] })} style={{ ...neuPilleStil, marginTop: abstand('m') }}>
            + Eigenes Feld
          </button>
        </Aufklappen>
        <Aufklappen id="eigenschaften" titel="Eigenschaften" anzahl={String(e.eigenschaften.length)}>
          {e.eigenschaften.length > 0 ? (
            <div style={{ ...pillenStil, margin: `0 0 ${abstand('m')}` }}>
              {e.eigenschaften.map((x) => (
                <button key={x} type="button" data-eigenschaft={x} aria-label={`${x} entfernen`} onClick={() => setze({ eigenschaften: e.eigenschaften.filter((y) => y !== x) })} {...stilRolle('reiter')} data-aktiv="true" style={eigenschaftStil}>
                  <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{x}</span>
                  <Ceo name="x" farbe="currentColor" groesse={10} />
                </button>
              ))}
            </div>
          ) : null}
          <div style={{ display: 'flex', gap: abstand('s'), alignItems: 'center' }}>
            <input
              data-feld="eigenschaft"
              aria-label="Eigenschaft"
              placeholder="z. B. loyal"
              autoComplete="off"
              enterKeyHint="done"
              value={eigenschaft}
              onChange={(ev) => setEigenschaft(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key !== 'Enter') return;
                ev.preventDefault();
                eigenschaftDazu(eigenschaft);
              }}
              style={eingabeZeileStil}
            />
            <button type="button" data-eigenschaft-hinzufuegen="" aria-label="Eigenschaft hinzufügen" onClick={() => eigenschaftDazu(eigenschaft)} style={xStil}>
              <Ceo name="plus" farbe={figurenFarbe('plus')} groesse={20} />
            </button>
          </div>
          {vorschlaege.length > 0 ? (
            <div style={pillenStil}>
              {vorschlaege.map((v) => (
                <Pille key={v} an={false} attribute={{ 'data-eigenschaft-vorschlag': v }} onAntippen={() => eigenschaftDazu(v)}>
                  {v}
                </Pille>
              ))}
            </div>
          ) : null}
        </Aufklappen>
        <Aufklappen id="beziehungen" titel="Beziehungen" anzahl={String(beziehungen.length)}>
          {beziehungen.map(({ beziehung: b, andere, staende }) => {
            const aktuell = staende[staende.length - 1];
            return (
              <button key={b.id} type="button" data-beziehung={b.id} onClick={() => setBeziehung(b)} style={{ ...kachelStil, display: 'flex', alignItems: 'center', gap: abstand('m'), marginBottom: abstand('m'), textAlign: 'left' }}>
                <span style={{ flex: '0 0 38px' }}>
                  <Ausschnitt bild={andere.bilder[0]} name={andere.name} laden={f.ausschnitt} verhaeltnis={HOCH} radius={8} buchstabe="text" />
                </span>
                <span style={{ flex: '1 1 auto', minWidth: 0, ...textstufe('meta'), lineHeight: 1.4, overflowWrap: 'break-word', color: figurenFarbe('nebentext') }}>
                  <span style={{ display: 'block', ...textstufe('text'), fontWeight: 600, color: figurenFarbe('name') }}>{andere.name}</span>
                  {aktuell.art}, {refText(aktuell.ab, buch, stand.buecher)}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            data-beziehung-neu=""
            onClick={() => {
              // Eine neue Figur wird vorher gesichert, damit die Beziehung auf sie verweisen kann (REQ-191).
              if (gespeichert) setBeziehung('neu');
              else void sichern(() => setBeziehung('neu'));
            }}
            style={neuPilleStil}
          >
            + Beziehung
          </button>
        </Aufklappen>
        <Aufklappen id="eindruck" titel="Mein Eindruck">
          <Feld name="eindruck" titel="Mein Eindruck" zeilen={4} wert={e.eindruck} onWert={(eindruck) => setze({ eindruck })} />
          <Feld name="wunschbesetzung" titel="Wunschbesetzung" wert={e.wunschbesetzung} onWert={(wunschbesetzung) => setze({ wunschbesetzung })} />
        </Aufklappen>
        {gespeichert ? <LoeschKnopf text="Figur löschen" onClick={() => setLoeschFrage(true)} /> : null}
      </BlattUnten>
      {bilderFenster}
      {beziehung !== null && gespeichert ? <BlattBeziehung f={f} figur={gespeichert} beziehung={beziehung === 'neu' ? undefined : beziehung} onSchliessen={() => setBeziehung(null)} /> : null}
      {ablauf.fenster}
      {loeschFrage && gespeichert ? (
        <LoeschFrage
          text={`‚${gespeichert.name}‘ wirklich löschen? Bilder und Beziehungen gehen dabei verloren${gespeichert.sagaId ? ', in allen Büchern der Saga' : ''}.`}
          gesperrt={ablauf.beschaeftigt}
          onLoeschen={() => void loeschen()}
          onAbbrechen={() => setLoeschFrage(false)}
        />
      ) : null}
    </>
  );
}

const eigenschaftStil: CSSProperties = {
  ...kachelStil,
  display: 'inline-flex',
  alignItems: 'center',
  gap: abstand('s'),
  width: 'auto',
  maxWidth: '100%',
  minHeight: '34px',
  padding: `${abstand('xs')} 13px`,
  borderRadius: '17px',
  backgroundColor: figurenFarbe('gewaehlt'),
  color: figurenFarbe('markeSchrift'),
  ...textstufe('text'),
  fontWeight: 600,
  lineHeight: 1.2,
  textAlign: 'left',
};
