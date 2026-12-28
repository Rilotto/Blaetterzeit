import type { CSSProperties, ReactNode } from 'react';
import { KOPFSCHRIFTEN, type Kopfschrift } from '@/domain/regal';
import { Brett, Winkel } from '@/regal/Regal';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import { abstand, bibliothekFarbe, detailsFarbe, himmelVerlauf, regalSchatten, textstufe } from '@/theme';
import { BRETTER, brettEintrag, waendeFuer, wandEintragFuer, type WandEintrag } from './aussehen';
import { panelStil } from './Bearbeitungsleiste';
import { SchliessenIcon, gruppenTitelStil, pilleStil, primaerPilleStil, schliessenKnopfStil } from './bausteine';
import { Ceo } from './Symbole';

// Ansicht „Aussehen“ (Werkzeug „Palette“, REQ-147): Vorschau, „Sichern“ und „✕“, darunter die Bereiche „Wand“ und
// „Regalbrett“ mit allen Einträgen des Katalogs (src/bibliothek/aussehen.ts) und „Kopfschrift“ (REQ-151). Die Wahl
// wirkt sofort in der Vorschau (die Kopfschrift nicht, Auslegung); das Regal ändert sich erst mit „Sichern“ (und
// gespeichert wird erst mit „Fertig“, REQ-134). Darstellung im klassischen Stil (REQ-154).

/** Gerade gewählte, noch nicht gesicherte Wahl. */
export interface AussehenEntwurf {
  wand: string;
  brett: string;
  /** Eigenes Bild der Bibliothek (UUID); bleibt, auch wenn eine andere Wand gewählt ist. */
  wandBild?: string;
  /** Kopfschrift (REQ-151). */
  kopfschrift: Kopfschrift;
}

/** Namen der Kopfschriften in der Reihenfolge der Auswahl (REQ-151). */
export const KOPFSCHRIFT_NAMEN: Readonly<Record<Kopfschrift, string>> = { dunkel: 'Dunkel', hell: 'Hell' };

/** Hintergrund einer Wand als CSS (Textur, eigenes Bild oder leer). */
export function wandHintergrund(w: WandEintrag, bildUrl: string | undefined): CSSProperties {
  if (w.art === 'himmel') return { background: himmelVerlauf };
  const url = w.art === 'textur' ? w.bild : bildUrl;
  return url ? { backgroundImage: `url("${url}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { backgroundColor: bibliothekFarbe('knopfFlaeche') };
}

/** Kleines Brett mit den Winkeln eines Katalogeintrags (Vorschau und Auswahl). */
function MiniBrett({ brettId, skala }: { brettId: string; skala: number }) {
  const b = brettEintrag(brettId);
  return (
    <div style={{ position: 'relative', boxShadow: regalSchatten.brett }}>
      <Brett hoehe={12 * skala} />
      <Winkel variante={b.winkel} skala={skala} stil={{ position: 'absolute', left: '12%', top: '100%' }} />
      <Winkel variante={b.winkel} skala={skala} gespiegelt stil={{ position: 'absolute', right: '12%', top: '100%' }} />
    </div>
  );
}

/** Auswahl-Kachel wie die Zeilen im Fenster „Design“ (REQ-067): Rahmen und Fläche der gewählten bzw. übrigen Kacheln. */
const kachel = (an: boolean): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: abstand('xs'),
  width: 96,
  padding: abstand('xs'),
  boxSizing: 'border-box',
  border: `2px solid ${detailsFarbe(an ? 'kachelGewaehltRahmen' : 'kachelRahmen')}`,
  borderRadius: 14,
  backgroundColor: detailsFarbe(an ? 'kachelGewaehltFlaeche' : 'kachelFlaeche'),
  color: detailsFarbe('zeileBezeichnung'),
  fontFamily: 'inherit',
  ...textstufe('meta'),
  fontWeight: 600,
  lineHeight: 1.2,
  cursor: 'pointer',
});
const kachelBild: CSSProperties = { position: 'relative', width: 84, height: 52, borderRadius: 8, overflow: 'hidden', display: 'grid', placeItems: 'center' };

interface Props {
  entwurf: AussehenEntwurf;
  /** Adresse des eigenen Bildes (neu gewählt oder gespeichert); undefined = (noch) keins. */
  bildUrl?: string;
  onWand: (id: string) => void;
  onBrett: (id: string) => void;
  onKopfschrift: (k: Kopfschrift) => void;
  /** „Eigenes Bild“ ohne Bild bzw. „Anderes Bild“: Galerie und Zuschnitt. */
  onBildWaehlen: () => void;
  onSichern: () => void;
  onVerwerfen: () => void;
}

export default function AussehenAnsicht({ entwurf, bildUrl, onWand, onBrett, onKopfschrift, onBildWaehlen, onSichern, onVerwerfen }: Props) {
  const fensterplatz = useFensterplatz() !== null;
  const elixier = useElixier();
  const wand = wandEintragFuer(entwurf.wand, fensterplatz, elixier);
  const brett = brettEintrag(entwurf.brett);
  const hatBild = !!entwurf.wandBild;
  const gruppe = (id: 'wand' | 'brett' | 'kopfschrift', titel: string, inhalt: ReactNode) => (
    <section data-aussehen-reiter={id} aria-label={titel}>
      <div style={gruppenTitelStil}>{titel.toUpperCase()}</div>
      <div role="radiogroup" aria-label={titel} style={{ display: 'flex', flexWrap: 'wrap', gap: abstand('s') }}>
        {inhalt}
      </div>
    </section>
  );
  return (
    <div data-aussehen="" role="dialog" aria-label="Aussehen" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 6, padding: `0 ${abstand('s')} ${abstand('s')}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: abstand('s') }}>
        <button type="button" data-aussehen-verwerfen="" aria-label="Verwerfen" onClick={onVerwerfen} style={schliessenKnopfStil}>
          <SchliessenIcon />
        </button>
        <button type="button" data-aussehen-sichern="" onClick={onSichern} style={primaerPilleStil()}>
          Sichern
        </button>
      </div>
      <div style={{ ...panelStil, marginBottom: 0, maxHeight: '60vh', overflowY: 'auto' }}>
        <div
          data-aussehen-vorschau=""
          data-wand={wand.id}
          data-brett-variante={brett.id}
          style={{ ...wandHintergrund(wand, bildUrl), position: 'relative', height: 108, borderRadius: 14, overflow: 'hidden', padding: '26px 14% 0', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 32 }}
        >
          <MiniBrett brettId={brett.id} skala={0.8} />
          <MiniBrett brettId={brett.id} skala={0.8} />
        </div>
        {gruppe(
          'wand',
          'Wand',
          <>
            {waendeFuer(fensterplatz, undefined, elixier).map((w) => {
              const an = w.id === wand.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={an}
                  data-wand-option={w.id}
                  data-aktiv={an ? 'true' : 'false'}
                  onClick={() => (w.art === 'eigenesBild' && !hatBild ? onBildWaehlen() : onWand(w.id))}
                  style={kachel(an)}
                >
                  <span style={{ ...kachelBild, ...wandHintergrund(w, bildUrl) }}>
                    {w.art === 'eigenesBild' && !bildUrl ? <Ceo name="plus" farbe={bibliothekFarbe('leisteText')} groesse={20} /> : null}
                  </span>
                  {w.name}
                </button>
              );
            })}
            {hatBild ? (
              <button type="button" data-wand-anderes-bild="" onClick={onBildWaehlen} style={kachel(false)}>
                <span style={{ ...kachelBild, backgroundColor: bibliothekFarbe('knopfFlaeche') }}>
                  <Ceo name="plus" farbe={bibliothekFarbe('leisteText')} groesse={20} />
                </span>
                Anderes Bild
              </button>
            ) : null}
          </>,
        )}
        {gruppe(
          'brett',
          'Regalbrett',
          BRETTER.map((b) => {
            const an = b.id === brett.id;
            return (
              <button key={b.id} type="button" role="radio" aria-checked={an} data-brett-option={b.id} data-aktiv={an ? 'true' : 'false'} onClick={() => onBrett(b.id)} style={kachel(an)}>
                <span style={{ ...kachelBild, display: 'block', padding: '18px 6px 0', boxSizing: 'border-box', backgroundColor: bibliothekFarbe('knopfFlaeche') }}>
                  <MiniBrett brettId={b.id} skala={0.6} />
                </span>
                {b.name}
              </button>
            );
          }),
        )}
        {gruppe(
          'kopfschrift',
          'Kopfschrift',
          KOPFSCHRIFTEN.map((k) => {
            const an = k === entwurf.kopfschrift;
            return (
              <button key={k} type="button" role="radio" aria-checked={an} aria-pressed={an} data-kopfschrift-option={k} data-aktiv={an ? 'true' : 'false'} onClick={() => onKopfschrift(k)} style={pilleStil(an)}>
                {KOPFSCHRIFT_NAMEN[k]}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
