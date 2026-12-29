import type { CSSProperties } from 'react';
import { elixierBilder as b, STATUSLEISTE } from '@/theme';

const wandStil: CSSProperties = { position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none', backgroundImage: `url("${b.wand}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
const efeuStil = (seite: 'left' | 'right', bild: string): CSSProperties => ({
  position: 'absolute',
  top: 0,
  bottom: 0,
  [seite]: '-12px',
  width: '46px',
  pointerEvents: 'none',
  backgroundImage: `url("${bild}")`,
  backgroundSize: '100% auto',
  backgroundRepeat: 'repeat-y',
});

/** Steinmauer hinter allen Seiten des Stils „Elixier“ (REQ-204); sie steht beim Scrollen still. */
export const Mauer = () => <div data-elixier-mauer="" aria-hidden="true" style={wandStil} />;

/** Efeu an beiden Bildschirmrändern (REQ-204), nur Zierde: nimmt keine Berührungen an und liegt unter Blättern und Menüs. */
export const Efeurahmen = () => (
  <>
    <div data-elixier-efeu="" aria-hidden="true" style={efeuStil('left', b.efeuLinks)} />
    <div aria-hidden="true" style={efeuStil('right', b.efeuRechts)} />
    <div aria-hidden="true" style={{ position: 'absolute', left: -6, right: -6, top: 0, height: `calc(${STATUSLEISTE} * 0.7 + 12px)`, pointerEvents: 'none', backgroundImage: `url("${b.girlande}")`, backgroundSize: '420px auto', backgroundPosition: 'center bottom', backgroundRepeat: 'repeat-x' }} />
  </>
);
