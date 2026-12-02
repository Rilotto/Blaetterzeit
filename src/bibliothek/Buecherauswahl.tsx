import { useMemo, useRef, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import type { Buch } from '@/domain/buch';
import type { Liste, Zugehoerigkeit } from '@/domain/listen';
import { abdunklung, bibliothekFarbe, textstufe, schrift, schriftgroesse } from '@/theme';
import {
  AUSBLENDEN_TEXT,
  AUSWAHL_PILLEN,
  KEINE_BUECHER,
  aenderungenText,
  alleDrin,
  auswahlListe,
  hakenGesetzt,
  kennzeichnung,
  mitSortierknopf,
  sortierknopfText,
  type AuswahlPille,
  type AuswahlSortierung,
} from './auswahl';
import { HALTEDAUER_MS, TIPP_TOLERANZ_PX, buecherAnzahlText } from './konstanten';
import { Ceo, Linie } from './Symbole';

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

const fensterStil: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  height: '88%',
  display: 'flex',
  flexDirection: 'column',
  padding: '10px 16px 0',
  boxSizing: 'border-box',
  borderRadius: '26px 26px 0 0',
  backgroundColor: bibliothekFarbe('leisteFlaeche'),
  color: bibliothekFarbe('leisteText'),
};
const serif: CSSProperties = { fontFamily: schrift };
const pille = (an: boolean): CSSProperties => ({
  flex: 'none',
  border: `1px solid ${an ? bibliothekFarbe('pilleAktivFlaeche') : bibliothekFarbe('pilleRahmen')}`,
  background: an ? bibliothekFarbe('pilleAktivFlaeche') : 'transparent',
  color: an ? bibliothekFarbe('pilleAktivSchrift') : bibliothekFarbe('leisteText'),
  borderRadius: 18,
  padding: '7px 13px',
  font: 'inherit',
  fontSize: schriftgroesse('meta'),
  whiteSpace: 'nowrap',
  cursor: 'pointer',
});

export default function Buecherauswahl(p: Props) {
  const { zustand: z } = p;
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
      }),
    [p.buecher, p.listen, p.zug, p.inListe, p.ausgestellt, z.pille, z.suche, z.ausblenden, z.sortierung, z.sammlungId],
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

  return (
    <div data-buecherauswahl="" style={{ position: 'fixed', inset: 0, zIndex: 50 }}>
      <div data-buecherauswahl-aussen="" onClick={p.onSchliessen} style={{ position: 'absolute', inset: 0, backgroundColor: abdunklung }} />
      <div role="dialog" aria-label={`Hinzufügen zu „${p.name}“`} data-buecherauswahl-fenster="" style={fensterStil}>
        <div style={{ width: 44, height: 5, borderRadius: 3, background: bibliothekFarbe('leisteTextSchwach'), opacity: 0.6, margin: '0 auto 10px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div data-buecherauswahl-titel="" style={{ ...serif, fontSize: schriftgroesse('abschnitt'), lineHeight: 1.2 }}>{`Hinzufügen zu „${p.name}“`}</div>
            <div data-buecherauswahl-anzahl-bibliothek="" style={{ ...serif, fontStyle: 'italic', color: bibliothekFarbe('leisteTextSchwach') }}>
              {`${p.inListe.size} in dieser Bibliothek`}
            </div>
          </div>
          <button
            type="button"
            data-buecherauswahl-schliessen=""
            aria-label="Schließen"
            onClick={p.onSchliessen}
            style={{ width: 40, height: 40, borderRadius: '50%', border: `1.5px solid ${bibliothekFarbe('pilleRahmen')}`, background: 'transparent', display: 'grid', placeItems: 'center', flex: 'none', cursor: 'pointer' }}
          >
            <Ceo name="x" farbe={bibliothekFarbe('leisteText')} groesse={18} />
          </button>
        </div>
        <input
          type="search"
          data-buecherauswahl-suche=""
          placeholder="Suchen"
          aria-label="Suchen"
          value={z.suche}
          onChange={(e) => setze({ suche: e.target.value })}
          style={{ width: '100%', boxSizing: 'border-box', border: `1.5px solid ${bibliothekFarbe('pilleRahmen')}`, borderRadius: 22, padding: '10px 16px', margin: '10px 0', font: 'inherit', fontSize: schriftgroesse('text'), background: 'transparent', color: 'inherit' }}
        />
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, flex: 'none' }}>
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
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: '0 -16px', padding: '0 16px' }} data-buecherauswahl-liste="">
          {ergebnis.sammlungen ? (
            <div>
              {ergebnis.sammlungen.map(({ liste, anzahl }) => (
                <button
                  key={liste.id}
                  type="button"
                  data-buecherauswahl-sammlung={liste.id}
                  onClick={() => setze({ sammlungId: liste.id })}
                  style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, borderBottom: `1px solid ${bibliothekFarbe('trennlinie')}`, background: 'transparent', padding: '12px 6px', ...serif, fontSize: schriftgroesse('text'), color: 'inherit', cursor: 'pointer' }}
                >
                  {liste.name} <span style={{ fontSize: schriftgroesse('meta'), color: bibliothekFarbe('leisteTextSchwach') }}>{`· ${buecherAnzahlText(anzahl)} ›`}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0', gap: 8, flexWrap: 'wrap' }}>
                <span data-buecherauswahl-anzahl="" style={{ ...serif, fontStyle: 'italic', color: bibliothekFarbe('leisteTextSchwach') }}>
                  {buecherAnzahlText(ergebnis.anzahl)}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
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
                  <button
                    type="button"
                    data-buecherauswahl-alle-drin=""
                    onClick={() => setze({ umgeschaltet: [...alleDrin(angezeigt, p.inListe, umgeschaltet)] })}
                    style={pille(false)}
                  >
                    Alle drin
                  </button>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={z.ausblenden}
                data-buecherauswahl-ausblenden={z.ausblenden ? 'an' : 'aus'}
                onClick={() => setze({ ausblenden: !z.ausblenden })}
                style={{ ...pille(z.ausblenden), width: '100%', whiteSpace: 'normal', marginBottom: 4 }}
              >
                {AUSBLENDEN_TEXT}
              </button>
              {ergebnis.gruppen.length === 0 ? (
                <div data-buecherauswahl-leer="" style={{ textAlign: 'center', color: bibliothekFarbe('leisteTextSchwach'), padding: 24 }}>
                  {KEINE_BUECHER}
                </div>
              ) : (
                ergebnis.gruppen.map((g) => (
                  <div key={g.titel || '-'} data-buecherauswahl-gruppe={g.titel}>
                    {g.titel ? (
                      <div style={{ fontSize: schriftgroesse('label'), letterSpacing: '.05em', color: bibliothekFarbe('leisteTextSchwach'), margin: '14px 0 2px', display: 'flex', justifyContent: 'space-between' }}>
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
                          style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${bibliothekFarbe('knopfFlaeche')}`, touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'pointer' }}
                        >
                          <div style={{ width: 38, height: 56, flex: 'none', borderRadius: 2, overflow: 'hidden', backgroundColor: bibliothekFarbe('knopfFlaeche') }}>
                            {p.cover[b.id] ? <img src={p.cover[b.id]} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} /> : null}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ ...serif, fontSize: schriftgroesse('text'), lineHeight: 1.2 }}>{b.titel}</div>
                            {b.autor ? <div style={{ fontSize: schriftgroesse('meta'), color: bibliothekFarbe('leisteTextSchwach') }}>{b.autor}</div> : null}
                            {k ? (
                              <span
                                data-buecherauswahl-kennzeichnung={k}
                                style={{ display: 'inline-block', fontSize: schriftgroesse('label'), letterSpacing: '.05em', borderRadius: 6, padding: '2px 7px', marginTop: 3, background: bibliothekFarbe('kennzeichenFlaeche'), color: bibliothekFarbe('kennzeichenSchrift') }}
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
                            style={{ width: 30, height: 30, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0, border: `2px solid ${an ? bibliothekFarbe('hakenFlaeche') : bibliothekFarbe('hakenRahmen')}`, background: an ? bibliothekFarbe('hakenFlaeche') : 'transparent', color: bibliothekFarbe('hakenIcon') }}
                          >
                            {an ? <Linie name="haken" groesse={18} /> : null}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${bibliothekFarbe('trennlinie')}` }}>
          <span data-buecherauswahl-aenderungen="" style={{ ...serif, fontStyle: 'italic', color: bibliothekFarbe('leisteTextSchwach') }}>
            {aenderungenText(n)}
          </span>
          <button
            type="button"
            data-buecherauswahl-hinzufuegen=""
            disabled={n === 0}
            onClick={p.onHinzufuegen}
            style={{ border: 0, borderRadius: 22, padding: '10px 18px', ...serif, ...textstufe('text'), fontWeight: 500, background: bibliothekFarbe('hauptFlaeche'), color: bibliothekFarbe('hauptSchrift'), opacity: n === 0 ? 0.45 : 1, cursor: n === 0 ? 'default' : 'pointer' }}
          >
            Hinzufügen
          </button>
        </div>
      </div>
    </div>
  );
}
