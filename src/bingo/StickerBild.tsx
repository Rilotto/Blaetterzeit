import type { CSSProperties } from 'react';
import { bingoFarbe } from '@/theme';
import { istStickerId, STICKER } from './sticker';

/**
 * Gezeichneter Sticker in den Farben der aktiven Palette (REQ-182): Linie Primär, Fläche Kartenfläche. Unbekannte
 * Kennungen zeigen nichts. Der SVG-Inhalt stammt nur aus der festen Liste in sticker.ts, nie aus Eingaben.
 */
export default function StickerBild({ id, groesse, stil }: { id: string; groesse: string; stil?: CSSProperties }) {
  if (!istStickerId(id)) return null;
  return (
    <svg
      aria-hidden="true"
      data-bingo-zeichnung={id}
      viewBox="0 0 64 64"
      fill={bingoFarbe('stickerFlaeche')}
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flex: '0 0 auto', width: groesse, height: groesse, color: bingoFarbe('stickerLinie'), ...stil }}
      dangerouslySetInnerHTML={{ __html: STICKER[id][1] }}
    />
  );
}
