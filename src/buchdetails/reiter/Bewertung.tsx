import type { CSSProperties } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { sichtbareKriterien, stufentext, type Bewertungen, type KriterienAuswahl, type KriteriumId } from '@/domain/bewertung';
import { kriteriumBlass, kriteriumVoll, rezensionFarbe, textstufe, pillenhoehe, abstand, stilRolle, bewertungSymbolPx, bewertungSymbolAbstandPx, ueberschriftAttr } from '@/theme';
import { KRITERIUM_SYMBOL, STUFEN, abschnittKopfStil, abschnittSchaltflaecheStil, abschnittUeberschriftStil, karteStil } from './rezension';

const zeileStil = (letzte: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: abstand('s'),
  minHeight: '60px',
  padding: `${abstand('s')} 0`,
  borderBottom: letzte ? 'none' : `1.5px solid ${rezensionFarbe('trennlinie')}`,
});

const namenBereichStil: CSSProperties = { flex: '1 1 auto', minWidth: 0 };

const nameStil: CSSProperties = {
  display: 'block',
  ...textstufe('text'),
  fontWeight: 700,
  lineHeight: 1.2,
  overflowWrap: 'break-word',
  color: rezensionFarbe('kriteriumName'),
};

const stufentextStil: CSSProperties = {
  display: 'block',
  marginTop: abstand('xs'),
  ...textstufe('meta'),
  fontStyle: 'italic',
  lineHeight: 1.25,
  color: rezensionFarbe('stufentext'),
};

const symboleStil: CSSProperties = { display: 'flex', flex: '0 0 auto' };

const symbolSchaltflaecheStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  // Breite = Symbol + Abstand: zwischen zwei Symbolen liegt 2/3 des Abstands von 0.16.0 (REQ-044, AK-5); den
  // gewonnenen Platz bekommen die Kriteriennamen. Die Tippfläche erweitert index.css per ::before auf 44 px (REQ-065).
  width: `${bewertungSymbolPx + bewertungSymbolAbstandPx}px`,
  height: pillenhoehe,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

interface Props {
  bewertungen: Bewertungen | undefined;
  /** n-tes Symbol eines Kriteriums angetippt (REQ-045). */
  onAntippen: (kriterium: KriteriumId, n: number) => void;
  /** Kriterienauswahl des Buches (REQ-164); fehlend = alle 14 in Standardreihenfolge (REQ-044). */
  auswahl?: KriterienAuswahl;
  /** Filtersymbol angetippt: Blatt „Bewertungskriterien“ öffnen (REQ-164, REQ-044 AK-4). */
  onFilter?: () => void;
}

/**
 * Bereich „Bewertung“ mit den angehakten Kriterien in der Reihenfolge des Buches (REQ-164; ohne eigene Auswahl alle
 * 14, REQ-044), je fünf Symbole und Stufentext (REQ-045, REQ-046, REQ-048).
 */
export default function Bewertung({ bewertungen, onAntippen, auswahl, onFilter }: Props) {
  const kriterien = sichtbareKriterien(auswahl);
  return (
    <section aria-label="Bewertung" data-bereich-bewertung="">
      <div style={abschnittKopfStil}>
        <h2 data-abschnitt-ueberschrift="" {...ueberschriftAttr} style={abschnittUeberschriftStil}>
          Bewertung
        </h2>
        {/* Filtersymbol öffnet das Blatt „Bewertungskriterien“ (REQ-164, REQ-044 AK-4). */}
        <button type="button" aria-label="Bewertungskriterien filtern" data-bewertung-filter="" onClick={onFilter} style={abschnittSchaltflaecheStil}>
          <Symbolbild name="filter" farbe={rezensionFarbe('abschnittsIcon')} groesse={26} />
        </button>
      </div>
      <div data-bewertung-karte="" {...stilRolle('karte')} style={karteStil}>
        {kriterien.map((k, i) => {
          const wert = bewertungen?.[k.id];
          const text = stufentext(k.id, wert);
          return (
            <div key={k.id} data-kriterium={k.id} data-wert={wert ?? ''} style={zeileStil(i === kriterien.length - 1)}>
              <div style={namenBereichStil}>
                <span data-kriterium-name="" style={nameStil}>
                  {k.name}
                </span>
                {text ? (
                  <span data-stufentext="" style={stufentextStil}>
                    {text}
                  </span>
                ) : null}
              </div>
              <div style={symboleStil}>
                {STUFEN.map((n) => {
                  const voll = wert !== undefined && n <= wert;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${k.name} ${n}`}
                      aria-pressed={wert === n}
                      data-symbol-nr={n}
                      data-voll={voll ? 'true' : 'false'}
                      onClick={() => onAntippen(k.id, n)}
                      style={symbolSchaltflaecheStil}
                    >
                      <Symbolbild name={KRITERIUM_SYMBOL[k.id]} farbe={voll ? kriteriumVoll(k.id) : kriteriumBlass(k.id)} groesse={bewertungSymbolPx} />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
