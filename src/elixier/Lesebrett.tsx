import type { CSSProperties } from 'react';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import type { Buch } from '@/domain/buch';
import { anzeigeProzent, hatSeitenanzahl } from '@/domain/fortschritt';
import { buchschein, elixierBilder as b, elixierFarben as f, startFarbe, stilRolle, textstufe } from '@/theme';
import { flaechig, randlos } from './bild';
import { Messingschild } from './Messingschild';

/** So viele Bücher stehen auf dem Brett; weitere folgen darunter als Zeilen. */
export const BRETT_BUECHER = 3;
/** Breite der Cover; auf schmalen Handys kleiner, damit drei nebeneinander passen. */
const GROSS = { px: 126, css: 'min(126px, 31vw)' } as const;
const KLEIN = { px: 98, css: 'min(98px, 24vw)' } as const;

const knopfStil: CSSProperties = { display: 'block', margin: 0, padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', color: 'inherit', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' };

/** Reihenfolge von links nach rechts: Das zuletzt gelesene Buch steht in der Mitte. */
export const aufstellung = <T,>(buecher: readonly T[]): T[] => (buecher.length === 3 ? [buecher[1], buecher[0], buecher[2]] : [...buecher]);

/**
 * Bis zu drei gerade gelesene Bücher auf einem Brett (REQ-205): Cover und Titel öffnen die Buchdetails, das Schild mit der
 * Prozentzahl öffnet das Menü „Aktuelle Seite“ bzw. ohne Seitenanzahl „Buchlänge“.
 */
export default function Lesebrett({ buecher, frontcover, onBuch, onFortschritt }: { buecher: readonly Buch[]; frontcover: Record<string, string>; onBuch: (b: Buch) => void; onFortschritt: (b: Buch) => void }) {
  const reihe = aufstellung(buecher);
  return (
    <div data-lesebrett={buecher.length} style={{ position: 'relative', ...randlos, display: 'grid', gridTemplateColumns: reihe.length === 3 ? '1fr 1.25fr 1fr' : `repeat(${reihe.length}, minmax(0, 1fr))`, gridTemplateRows: 'auto auto auto', padding: '0 18px' }}>
      <div aria-hidden="true" style={{ gridRow: 1, gridColumn: '1 / -1', alignSelf: 'end', justifySelf: 'center', width: '260px', height: '226px', margin: '0 0 -18px', ...flaechig(b.runenkreis), backgroundSize: 'contain', backgroundPosition: 'center' }} />
      <div aria-hidden="true" style={{ gridRow: 2, gridColumn: '1 / -1', height: '56px', margin: '-18px -18px 0', ...flaechig(b.brett1) }} />
      {reihe.map((buch, i) => {
        const gross = buch === buecher[0];
        const breite = gross ? GROSS : KLEIN;
        const cover = frontcover[buch.id] ?? buch.cover;
        const mitSeiten = hatSeitenanzahl(buch);
        const spalte: CSSProperties = { gridColumn: i + 1, position: 'relative', justifySelf: 'center' };
        return [
          <button key={`c${buch.id}`} type="button" data-start-lesekarte={buch.id} aria-label={`${buch.titel} öffnen`} onClick={() => onBuch(buch)} style={{ ...knopfStil, ...spalte, gridRow: 1, alignSelf: 'end', width: breite.css, zIndex: 1 }}>
            <span aria-hidden="true" style={{ position: 'absolute', inset: '-16%', zIndex: -1, background: buchschein(gross ? f.lichtGold : f.lichtViolett), opacity: 0.55 }} />
            {cover ? (
              <img src={cover} alt="" data-start-cover="" {...buchFormAttr(breite.px)} style={{ display: 'block', width: '100%', aspectRatio: '2 / 3', objectFit: 'cover', ...buchForm(breite.px) }} />
            ) : (
              <CoverPlatzhalter fuellend buchfarbe={buch.buchfarbe} />
            )}
          </button>,
          <div key={`p${buch.id}`} style={{ ...spalte, gridRow: 2, marginTop: '-4px' }}>
            <Messingschild
              label={mitSeiten ? `Seitenzahl aktualisieren, ${buch.titel}, ${anzeigeProzent(buch)} % gelesen` : `Buchlänge festlegen, ${buch.titel}`}
              attribute={{ 'data-lesestand': buch.id }}
              onAntippen={() => onFortschritt(buch)}
            >
              {mitSeiten ? `${anzeigeProzent(buch)} %` : 'Seiten?'}
            </Messingschild>
          </div>,
          <button key={`t${buch.id}`} type="button" onClick={() => onBuch(buch)} style={{ ...knopfStil, ...spalte, gridRow: 3, alignSelf: 'start', minHeight: '44px', maxWidth: reihe.length === 1 ? '300px' : '31vw', textAlign: 'center' }}>
            <span data-buchtitel="" data-kapitaelchen="" {...stilRolle('buchtitel')} style={{ ...textstufe('titel'), lineHeight: 1.12, color: startFarbe('buchtitel'), textWrap: 'balance', overflowWrap: 'break-word' }}>
              {buch.titel}
            </span>
          </button>,
        ];
      })}
    </div>
  );
}
