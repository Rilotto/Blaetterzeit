import { useAutorText, useDesign } from '@/design/designwahl';
import { useMemo, useRef, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import type { Buch } from '@/domain/buch';
import type { Liste, Zugehoerigkeit } from '@/domain/listen';
import { Marke } from '@/profil/FensterDesign';
import { abdunklung, abstand, bibliothekFarbe, textstufe } from '@/theme';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import {
  AUSBLENDEN_TEXT,
  AUSWAHL_PILLEN,
  KEINE_BUECHER,
  aenderungenText,
  alleAngehakt,
  alleDrin,
  alleRaus,
  alleUmschaltenText,
  auswahlListe,
  hakenGesetzt,
  kennzeichnung,
  mitSortierknopf,
  sortierknopfText,
  type AuswahlPille,
  type AuswahlSortierung,
} from './auswahl';
import { SchliessenIcon, blattStil, ghostKnopfStil, griffStil, gruppenTitelStil, pilleStil, primaerPilleStil, schliessenKnopfStil, suchfeldStil } from './bausteine';
import { HALTEDAUER_MS, TIPP_TOLERANZ_PX, buecherAnzahlText } from './konstanten';
import { Ceo } from './Symbole';

/** Zustand des Fensters; bleibt beim Ziehen aus dem Fenster erhalten (REQ-137). */
export interface AuswahlZustand {
  pille: AuswahlPille;
  suche: string;
  ausblenden: boolean;
  sortierung: AuswahlSortierung;
  sammlungId?: string;
  /** Umgeschaltete Haken in der Reihenfolge des Anhakens. */
  umgeschaltet: string[];
}

export const neuerAuswahlZustand = (): AuswahlZustand => ({ pille: 'buecher', suche: '', ausblenden: false, sortierung: 'az', umgeschaltet: [] });

interface Props {
  name: string;
  buecher: readonly Buch[];
  listen: readonly Liste[];
  zug: readonly Zugehoerigkeit[];
  inListe: ReadonlySet<string>;
  ausgestellt: ReadonlySet<string>;
  cover: Readonly<Record<string, string | undefined>>;
  zustand: AuswahlZustand;
  onZustand: (z: AuswahlZustand) => void;
  onSchliessen: () => void;
  onHinzufuegen: () => void;
  /** Gedrückt gehalten: Buch greifen (nur nicht ausgestellte), sonst Hinweis „schon“. */
  onGreifen: (buchId: string, x: number, y: number) => void;
  onSchon: () => void;
}

// Blatt von unten im klassischen Stil (REQ-154): Fläche, Rundung und Ziehgriff wie das Fenster „Design“. Die
// Fußzeile mit „Hinzufügen“ liegt über dem sicheren Bereich unten (REQ-131, AK-10): Das Blatt deckt die
// Hauptnavigation ab und reicht bis an den Bildschirmrand.
const fensterStil: CSSProperties = {
  ...blattStil,
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  height: '88%',
  display: 'flex',
  flexDirection: 'column',
};
const meta: CSSProperties = { ...textstufe('meta'), color: bibliothekFarbe('leisteTextSchwach') };
const pille = (an: boolean): CSSProperties => ({ ...pilleStil(an), flex: 'none' });

export default function Buecherauswahl(p: Props) {
  const { zustand: z } = p;
  const { autorformat } = useDesign();
  const autorText = useAutorText();
  const umgeschaltet = useMemo(() => new Set(z.umgeschaltet), [z.umgeschaltet]);
  const ergebnis = useMemo(
    () =>
      auswahlListe({
        buecher: p.buecher,
        listen: p.listen,
        zug: p.zug,
        inListe: p.inListe,
        ausgestellt: p.ausgestellt,
        pille: z.pille,
        suche: z.suche,
        ausblenden: z.ausblenden,
        sortierung: z.sortierung,
        sammlungId: z.sammlungId,
        autorformat,
      }),
    [p.buecher, p.listen, p.zug, p.inListe, p.ausgestellt, z.pille, z.suche, z.ausblenden, z.sortierung, z.sammlungId, autorformat],
  );
  const setze = (teil: Partial<AuswahlZustand>) => p.onZustand({ ...z, ...teil });
  const umschalten = (id: string) =>
    setze({ umgeschaltet: umgeschaltet.has(id) ? z.umgeschaltet.filter((x) => x !== id) : [...z.umgeschaltet, id] });
  const n = z.umgeschaltet.length;

  // Gedrückthalten einer Zeile greift das Buch (REQ-137); ein danach folgender Klick wird ignoriert.
  const druck = useRef<{ id: string; x: number; y: number; t: ReturnType<typeof setTimeout> } | null>(null);
  const klickSperre = useRef(false);
  const zeileDruck = (id: string) => (e: RPointerEvent) => {
    if ((e.target as Element).closest('[data-buecherauswahl-haken]')) return;
    const x = e.clientX;
    const y = e.clientY;
    const t = setTimeout(() => {
      druck.current = null;
      klickSperre.current = true;
      if (p.ausgestellt.has(id)) p.onSchon();
      else p.onGreifen(id, x, y);
    }, HALTEDAUER_MS);
    druck.current = { id, x, y, t };
  };
  const druckEnde = () => {
    if (druck.current) clearTimeout(druck.current.t);
    druck.current = null;
  };
  const druckBewegt = (e: RPointerEvent) => {
    const d = druck.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > TIPP_TOLERANZ_PX) druckEnde();
  };
  const zeileKlick = (id: string) => {
    if (klickSperre.current) {
      klickSperre.current = false;
      return;
    }
    umschalten(id);
  };

  const angezeigt = ergebnis.gruppen.flatMap((g) => g.buecher.map((b) => b.id));
  // Umschalter „Alle drin“ / „Alle raus“ (REQ-152): wirkt nur auf die angezeigten Bücher.
  const alleAn = alleAngehakt(angezeigt, p.inListe, umgeschaltet);
  const alleBedienbar = angezeigt.length > 0;
  const alleUmschalten = () => {
    if (!alleBedienbar) return;
    setze({ umgeschaltet: [...(alleAn ? alleRaus : alleDrin)(angezeigt, p.inListe, umgeschaltet)] });
  };
  const alleKnopf = (
    <button
      type="button"
      data-buecherauswahl-alle-drin=""
      data-alle-umschalten={alleAn ? 'raus' : 'drin'}
      aria-pressed={alleAn}
      disabled={!alleBedienbar}
      onClick={alleUmschalten}
      style={{ ...pille(false), opacity: alleBedienbar ? 1 : 0.45, cursor: alleBedienbar ? 'pointer' : 'default' }}
    >
      {alleUmschaltenText(alleAn)}
    </button>
  );

  return (
    <div data-buecherauswahl="" style={{ position: 'fixed', inset: 0, zIndex: 50 }}>
      <div data-buecherauswahl-aussen="" onClick={p.onSchliessen} style={{ position: 'absolute', inset: 0, backgroundColor: abdunklung }} />
      <div role="dialog" aria-label={`Hinzufügen zu „${p.name}“`} data-buecherauswahl-fenster="" style={fensterStil}>
        <div style={griffStil} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: abstand('s') }}>
          <div style={{ minWidth: 0 }}>
            <div data-buecherauswahl-titel="" style={{ ...textstufe('abschnitt'), fontWeight: 700, lineHeight: 1.2 }}>{`Hinzufügen zu „${p.name}“`}</div>
            <div data-buecherauswahl-anzahl-bibliothek="" style={meta}>
              {`${p.inListe.size} in dieser Bibliothek`}
            </div>
          </div>
          <button type="button" data-buecherauswahl-schliessen="" aria-label="Schließen" onClick={p.onSchliessen} style={schliessenKnopfStil}>
            <SchliessenIcon />
          </button>
        </div>
        <input
          type="search"
          data-buecherauswahl-suche=""
          data-bz-eingabe=""
          placeholder="Suchen"
          aria-label="Suchen"
          value={z.suche}
          onChange={(e) => setze({ suche: e.target.value })}
          style={suchfeldStil}
        />
        <div style={{ display: 'flex', gap: abstand('s'), overflowX: 'auto', paddingBottom: 2, flex: 'none', scrollbarWidth: 'none' }}>
          {AUSWAHL_PILLEN.map((pl) => (
            <button
              key={pl.id}
              type="button"
              data-buecherauswahl-pille={pl.id}
              aria-pressed={z.pille === pl.id}
              onClick={() => setze({ pille: pl.id, sammlungId: undefined })}
              style={pille(z.pille === pl.id)}
            >
              {pl.text}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: '0 -4px', padding: '0 4px' }} data-buecherauswahl-liste="">
          {ergebnis.sammlungen ? (
            <div>
              {/* In der Übersicht der Sammlungen ist der Umschalter nicht bedienbar (REQ-152, Auslegung). */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', margin: `${abstand('s')} 0` }}>{alleKnopf}</div>
              {ergebnis.sammlungen.map(({ liste, anzahl }) => (
                <button
                  key={liste.id}
                  type="button"
                  data-buecherauswahl-sammlung={liste.id}
                  onClick={() => setze({ sammlungId: liste.id })}
                  style={{ display: 'block', width: '100%', minHeight: 44, textAlign: 'left', border: 0, borderBottom: `1px solid ${bibliothekFarbe('trennlinie')}`, background: 'transparent', padding: `${abstand('s')} ${abstand('xs')}`, fontFamily: 'inherit', ...textstufe('text'), color: 'inherit', cursor: 'pointer' }}
                >
                  {liste.name} <span style={meta}>{`· ${buecherAnzahlText(anzahl)} ›`}</span>
                </button>
              ))}
            </div>
          ) : null}
          {/* Zeile mit Anzahl, „Sammlungen“, Sortierung und „Alle drin“/„Alle raus“ (REQ-152). */}
          {!ergebnis.sammlungen ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: `${abstand('s')} 0`, gap: abstand('s'), flexWrap: 'wrap' }}>
                <span data-buecherauswahl-anzahl="" style={meta}>
                  {buecherAnzahlText(ergebnis.anzahl)}
                </span>
                <div style={{ display: 'flex', gap: abstand('xs'), flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {z.pille === 'sammlungen' ? (
                    <button type="button" data-buecherauswahl-zurueck-sammlungen="" onClick={() => setze({ sammlungId: undefined })} style={{ ...pille(false), display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Ceo name="zurueck" farbe={bibliothekFarbe('leisteText')} groesse={14} /> Sammlungen
                    </button>
                  ) : null}
                  {mitSortierknopf(z.pille) ? (
                    <button type="button" data-buecherauswahl-sortierung={z.sortierung} onClick={() => setze({ sortierung: z.sortierung === 'az' ? 'genre' : 'az' })} style={pille(false)}>
                      {sortierknopfText(z.sortierung)}
                    </button>
                  ) : null}
                  {alleKnopf}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={z.ausblenden}
                data-buecherauswahl-ausblenden={z.ausblenden ? 'an' : 'aus'}
                onClick={() => setze({ ausblenden: !z.ausblenden })}
                style={{ ...ghostKnopfStil(), width: '100%', justifyContent: 'space-between', textAlign: 'left', marginBottom: abstand('xs'), padding: `${abstand('xs')} ${abstand('m')}` }}
              >
                <span>{AUSBLENDEN_TEXT}</span>
                <Marke aktiv={z.ausblenden} />
              </button>
              {ergebnis.gruppen.length === 0 ? (
                <div data-buecherauswahl-leer="" style={{ ...textstufe('text'), textAlign: 'center', color: bibliothekFarbe('leisteTextSchwach'), padding: abstand('xl') }}>
                  {KEINE_BUECHER}
                </div>
              ) : (
                ergebnis.gruppen.map((g) => (
                  <div key={g.titel || '-'} data-buecherauswahl-gruppe={g.titel}>
                    {g.titel ? (
                      <div style={{ ...gruppenTitelStil, marginTop: abstand('m'), display: 'flex', justifyContent: 'space-between' }}>
                        <span data-buecherauswahl-gruppe-titel="">{g.titel.toUpperCase()}</span>
                        <span data-buecherauswahl-gruppe-anzahl="">{g.buecher.length}</span>
                      </div>
                    ) : null}
                    {g.buecher.map((b) => {
                      const an = hakenGesetzt(b.id, p.inListe, umgeschaltet);
                      const k = kennzeichnung(b.id, p.inListe, p.ausgestellt);
                      return (
                        <div
                          key={b.id}
                          data-buecherauswahl-buch={b.id}
                          data-buecherauswahl-gesetzt={an ? 'ja' : 'nein'}
                          onClick={() => zeileKlick(b.id)}
                          onPointerDown={zeileDruck(b.id)}
                          onPointerMove={druckBewegt}
                          onPointerUp={druckEnde}
                          onPointerCancel={druckEnde}
                          onContextMenu={(e) => e.preventDefault()}
                          style={{ display: 'flex', gap: abstand('m'), alignItems: 'center', padding: `${abstand('s')} 0`, borderBottom: `1px solid ${bibliothekFarbe('trennlinie')}`, touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'pointer' }}
                        >
                          <div {...buchFormAttr(38)} style={{ width: 38, height: 56, flex: 'none', overflow: 'hidden', backgroundColor: bibliothekFarbe('knopfFlaeche'), ...buchForm(38) }}>
                            {p.cover[b.id] ? <img src={p.cover[b.id]} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} /> : null}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ ...textstufe('text'), fontWeight: 600, lineHeight: 1.25 }}>{b.titel}</div>
                            {autorText(b) ? <div style={meta}>{autorText(b)}</div> : null}
                            {k ? (
                              <span
                                data-buecherauswahl-kennzeichnung={k}
                                style={{ display: 'inline-block', ...textstufe('label'), borderRadius: 999, padding: '2px 8px', marginTop: 3, background: bibliothekFarbe('kennzeichenFlaeche'), color: bibliothekFarbe('kennzeichenSchrift') }}
                              >
                                {k}
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={an}
                            aria-label={b.titel}
                            data-buecherauswahl-haken={b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              umschalten(b.id);
                            }}
                            // Haken wie im Blatt „„Für dich“ anpassen“ (REQ-114), mit Tippfläche 44 px.
                            style={{ width: 44, height: 44, flex: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0, border: 0, background: 'transparent' }}
                          >
                            <Marke aktiv={an} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </>
          ) : null}
        </div>
        <div data-buecherauswahl-fuss="" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: abstand('s'), padding: `${abstand('m')} 0`, borderTop: `1px solid ${bibliothekFarbe('trennlinie')}` }}>
          <span data-buecherauswahl-aenderungen="" style={meta}>
            {aenderungenText(n)}
          </span>
          <button type="button" data-buecherauswahl-hinzufuegen="" disabled={n === 0} onClick={p.onHinzufuegen} style={primaerPilleStil(n > 0)}>
            Hinzufügen
          </button>
        </div>
      </div>
    </div>
  );
}
