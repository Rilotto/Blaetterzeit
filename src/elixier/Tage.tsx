import type { CSSProperties } from 'react';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { KALENDER_WOCHENTAGE, type Kalender } from '@/domain/statistik';
import { coverschein, elixierBilder as b, elixierFarben as f, textstufe } from '@/theme';
import { flaechig, randlos } from './bild';

interface Props {
  kalender: Kalender;
  frontcover: Record<string, string>;
}
type Tag = Kalender['tage'][number];

const wochentag = (spalte: number): string => `${KALENDER_WOCHENTAGE[spalte].charAt(0)}${KALENDER_WOCHENTAGE[spalte].slice(1).toLowerCase()}`;
const tagAttribute = (t: Tag, spalte: number) => ({
  'data-kalender-tag': t.schluessel,
  'data-tag': t.tag,
  'data-spalte': spalte,
  'data-heute': t.heute ? 'true' : 'false',
  'data-gelesen': t.gelesen ? 'true' : 'false',
  ...(t.buch ? { 'data-buch-id': t.buch.id } : {}),
});

/** Cover eines Lesetags mit Lichtschein: golden, am Tag des Beendens violett (REQ-207). */
function Lesetag({ tag, frontcover }: { tag: Tag; frontcover: Record<string, string> }) {
  const buch = tag.buch!;
  const cover = frontcover[buch.id];
  const beendet = buch.beendetAm === tag.schluessel;
  const stil: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', borderRadius: '2px 3px 3px 2px' };
  return (
    <span data-lichtschein={beendet ? 'beendet' : 'gelesen'} style={{ position: 'absolute', inset: 0, borderRadius: '2px 3px 3px 2px', boxShadow: coverschein(beendet ? f.lichtViolett : f.lichtGold) }}>
      {cover ? (
        <img data-kalender-cover={buch.id} src={cover} alt={buch.titel} style={stil} />
      ) : (
        <span data-kalender-cover-platzhalter={buch.id} style={{ ...stil, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CoverPlatzhalter breite={44} hoehe={66} buchfarbe={buch.buchfarbe} />
        </span>
      )}
    </span>
  );
}

const Leerflakon = ({ i }: { i: number }) => <span data-leerer-flakon="" aria-hidden="true" style={{ position: 'absolute', left: '14%', right: '14%', bottom: 0, height: '88%', backgroundImage: `url("${i % 2 ? b.flakon2 : b.flakon1}")`, backgroundSize: 'contain', backgroundPosition: 'bottom', backgroundRepeat: 'no-repeat' }} />;

/** „Diese Woche“ der Startseite (REQ-205): Cover der Lesetage auf einem Brett, an den übrigen Tagen ein leeres Fläschchen. */
export function Wochenbrett({ kalender, frontcover }: Props) {
  return (
    <div data-kalender-raster="" data-wochenbrett="" style={{ position: 'relative', ...randlos, padding: '14px 22px 0' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '56px', ...flaechig(b.brett2) }} />
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {kalender.tage.map((t, i) => {
          const spalte = (kalender.versatz + i) % 7;
          return (
            <div key={t.schluessel} {...tagAttribute(t, spalte)} style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: '80%', aspectRatio: '2 / 3' }}>{t.buch ? <Lesetag tag={t} frontcover={frontcover} /> : <Leerflakon i={i} />}</div>
              <span data-kalender-tagzahl="" data-kapitaelchen="" style={{ position: 'relative', height: '38px', paddingTop: '9px', boxSizing: 'border-box', ...textstufe('text'), lineHeight: 1, color: t.buch ? f.holzschrift : f.holzschriftLeise, ...(t.heute ? { textDecoration: 'underline', textUnderlineOffset: '4px' } : {}) }}>
                {wochentag(spalte)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Kalender der Statistik als Setzkasten (REQ-207): je Tag ein Fach, je Woche eine Reihe. */
export function Setzkasten({ kalender, frontcover, art }: Props & { art: 'woche' | 'monat' }) {
  const felder = [...Array.from({ length: kalender.versatz }, () => undefined), ...kalender.tage];
  const reihen = Array.from({ length: Math.ceil(felder.length / 7) }, (_, r) => Array.from({ length: 7 }, (_x, s) => felder[r * 7 + s]));
  return (
    <div data-setzkasten={reihen.length} style={{ margin: '0 -4px' }}>
      {art === 'monat' ? (
        <div data-kalender-wochentage="" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', padding: '0 2.700% 6px' }}>
          {KALENDER_WOCHENTAGE.map((w, i) => (
            <span key={w} data-kalender-wochentag={w} data-kapitaelchen="" style={{ textAlign: 'center', ...textstufe('text'), lineHeight: 1, color: f.holzschrift }}>
              {wochentag(i)}
            </span>
          ))}
        </div>
      ) : null}
      <div aria-hidden="true" style={{ aspectRatio: '372 / 16', ...flaechig(b.kastenOben) }} />
      <div data-kalender-raster="">
        {reihen.map((reihe, r) => (
          <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', padding: '0 2.700%', aspectRatio: '372 / 80', boxSizing: 'border-box', ...flaechig(b.kastenReihe) }}>
            {reihe.map((t, s) =>
              t ? (
                <div key={t.schluessel} {...tagAttribute(t, s)} style={{ position: 'relative', minWidth: 0 }}>
                  <div style={{ position: 'absolute', left: '13%', right: '13%', bottom: '20%', aspectRatio: '2 / 3' }}>{t.buch ? <Lesetag tag={t} frontcover={frontcover} /> : null}</div>
                  <span data-kalender-tagzahl="" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '19%', display: 'flex', alignItems: 'center', justifyContent: 'center', ...textstufe('label'), textTransform: 'none', letterSpacing: 0, fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums', color: t.buch ? f.holzschrift : f.holzschriftLeise, ...(t.heute ? { textDecoration: 'underline', textUnderlineOffset: '2px' } : {}) }}>
                    {art === 'woche' ? `${wochentag(s)} ${t.tag}` : t.tag}
                  </span>
                </div>
              ) : (
                <span key={`leer-${s}`} />
              ),
            )}
          </div>
        ))}
      </div>
      <div aria-hidden="true" style={{ aspectRatio: '372 / 12', ...flaechig(b.kastenUnten) }} />
    </div>
  );
}
