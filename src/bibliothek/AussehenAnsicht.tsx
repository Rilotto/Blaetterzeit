import type { CSSProperties, ReactNode } from 'react';
import { Brett, Winkel } from '@/regal/Regal';
import { bibliothekFarbe, kartenSchatten, regalSchatten, schrift, schriftgroesse } from '@/theme';
import { BRETTER, WAENDE, brettEintrag, type WandEintrag } from './aussehen';
import { panelStil } from './Bearbeitungsleiste';
import { Ceo } from './Symbole';

// Ansicht „Aussehen“ (Werkzeug „Palette“, REQ-147): Vorschau, „Sichern“ und „✕“, darunter die Bereiche „Wand“ und
// „Regalbrett“ mit allen Einträgen des Katalogs (src/bibliothek/aussehen.ts). Die Wahl wirkt sofort in der Vorschau;
// das Regal ändert sich erst mit „Sichern“ (und gespeichert wird erst mit „Fertig“, REQ-134).

/** Gerade gewählte, noch nicht gesicherte Wahl. */
export interface AussehenEntwurf {
  wand: string;
  brett: string;
  /** Eigenes Bild der Bibliothek (UUID); bleibt, auch wenn eine andere Wand gewählt ist. */
  wandBild?: string;
}

/** Hintergrund einer Wand als CSS (Textur, eigenes Bild oder leer). */
export function wandHintergrund(w: WandEintrag, bildUrl: string | undefined): CSSProperties {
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

const kachel = (an: boolean): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  width: 96,
  padding: 4,
  border: `2px solid ${an ? bibliothekFarbe('pilleAktivFlaeche') : 'transparent'}`,
  borderRadius: 12,
  background: 'transparent',
  color: bibliothekFarbe('leisteText'),
  fontFamily: schrift,
  fontSize: schriftgroesse('meta'),
  cursor: 'pointer',
});
const kachelBild: CSSProperties = { position: 'relative', width: 84, height: 56, borderRadius: 8, overflow: 'hidden', display: 'grid', placeItems: 'center' };
const gruppenTitel: CSSProperties = { fontSize: schriftgroesse('label'), letterSpacing: '.05em', color: bibliothekFarbe('leisteTextSchwach'), margin: '10px 0 6px' };

interface Props {
  entwurf: AussehenEntwurf;
  /** Adresse des eigenen Bildes (neu gewählt oder gespeichert); undefined = (noch) keins. */
  bildUrl?: string;
  onWand: (id: string) => void;
  onBrett: (id: string) => void;
  /** „Eigenes Bild“ ohne Bild bzw. „Anderes Bild“: Galerie und Zuschnitt. */
  onBildWaehlen: () => void;
  onSichern: () => void;
  onVerwerfen: () => void;
}

export default function AussehenAnsicht({ entwurf, bildUrl, onWand, onBrett, onBildWaehlen, onSichern, onVerwerfen }: Props) {
  const wand = WAENDE.find((w) => w.id === entwurf.wand) ?? WAENDE[0];
  const brett = brettEintrag(entwurf.brett);
  const hatBild = !!entwurf.wandBild;
  const gruppe = (id: 'wand' | 'brett', titel: string, inhalt: ReactNode) => (
    <section data-aussehen-reiter={id} aria-label={titel}>
      <div style={gruppenTitel}>{titel.toUpperCase()}</div>
      <div role="radiogroup" aria-label={titel} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {inhalt}
      </div>
    </section>
  );
  return (
    <div data-aussehen="" role="dialog" aria-label="Aussehen" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 6, padding: '0 10px 10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <button
          type="button"
          data-aussehen-verwerfen=""
          aria-label="Verwerfen"
          onClick={onVerwerfen}
          style={{ width: 40, height: 40, borderRadius: '50%', border: 0, display: 'grid', placeItems: 'center', background: bibliothekFarbe('leisteFlaeche'), boxShadow: kartenSchatten, cursor: 'pointer' }}
        >
          <Ceo name="x" farbe={bibliothekFarbe('leisteText')} groesse={18} />
        </button>
        <button
          type="button"
          data-aussehen-sichern=""
          onClick={onSichern}
          style={{ border: 0, borderRadius: 22, padding: '10px 18px', fontFamily: schrift, fontSize: schriftgroesse('text'), fontWeight: 500, background: bibliothekFarbe('hauptFlaeche'), color: bibliothekFarbe('hauptSchrift'), cursor: 'pointer' }}
        >
          Sichern
        </button>
      </div>
      <div style={{ ...panelStil, maxHeight: '60vh', overflowY: 'auto' }}>
        <div
          data-aussehen-vorschau=""
          data-wand={wand.id}
          data-brett-variante={brett.id}
          style={{ ...wandHintergrund(wand, bildUrl), position: 'relative', height: 120, borderRadius: 14, overflow: 'hidden', padding: '30px 14% 0', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 36 }}
        >
          <MiniBrett brettId={brett.id} skala={0.8} />
          <MiniBrett brettId={brett.id} skala={0.8} />
        </div>
        {gruppe(
          'wand',
          'Wand',
          <>
            {WAENDE.map((w) => {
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
      </div>
    </div>
  );
}
