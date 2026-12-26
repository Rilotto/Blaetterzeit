import type { Bildquelle } from '@/bild/bildquelle';
import BlattFigur from './BlattFigur';
import BlattOrt from './BlattOrt';
import BlattSzene from './BlattSzene';
import KartenBlatt from './KartenBlatt';
import { istBereit, type Figurensteuerung } from './useFiguren';

/** Geöffnete Karte und geöffnetes Blatt von „Figuren & Orte“, über jedem Reiter der Buchdetails. */
export default function FigurenFenster({ f, jetzt, bildquelle }: { f: Figurensteuerung; jetzt: () => Date; bildquelle?: Bildquelle }) {
  if (!istBereit(f)) return null;
  const { blatt } = f;
  const ort = blatt?.art === 'szene' ? f.ortVon(blatt.ortId) : undefined;
  return (
    <>
      {f.stapel.length > 0 ? <KartenBlatt f={f} /> : null}
      {blatt?.art === 'figur' ? <BlattFigur f={f} id={blatt.id} jetzt={jetzt} bildquelle={bildquelle} /> : null}
      {blatt?.art === 'ort' ? <BlattOrt f={f} id={blatt.id} jetzt={jetzt} bildquelle={bildquelle} /> : null}
      {blatt?.art === 'szene' && ort ? <BlattSzene f={f} ort={ort} id={blatt.id} bildquelle={bildquelle} /> : null}
    </>
  );
}
