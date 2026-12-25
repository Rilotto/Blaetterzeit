import type { CSSProperties, ReactNode } from 'react';
import iconKamera from '@/assets/icons/icon-kamera.png';
import iconLupe from '@/assets/icons/icon-lupe.png';
import iconMehr from '@/assets/icons/icon-mehr.png';
import iconPlus from '@/assets/icons/icon-plus.png';
import iconX from '@/assets/icons/icon-x.png';
import iconZurueck from '@/assets/icons/icon-zurueck.png';
import Icon from '@/components/Icon';

// Icons des Reiters „Bibliothek“ nach B4-14: CEO-Icons aus src/assets/icons (lupe, plus, x, kamera, mehr, zurueck),
// alle übrigen als eigene SVG im Stil der CEO-Icons (dünne Linie, runde Enden). Pfade aus dem Prototyp (`SV`).
// Keine Icon-Bibliothek.

const PFADE: Record<string, ReactNode> = {
  wand: (
    <>
      <path d="M4 20 14.5 9.5" />
      <path d="m12.8 8 3.2 3.2" />
      <path d="M18 2.8l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
      <path d="M10 3.5v2M9 4.5h2" />
      <path d="M20 12.5v2M19 13.5h2" />
    </>
  ),
  hand: (
    <>
      <path d="M8 13V5.6a1.5 1.5 0 0 1 3 0V11" />
      <path d="M11 11V4.1a1.5 1.5 0 0 1 3 0V11" />
      <path d="M14 11V5.6a1.5 1.5 0 0 1 3 0V12" />
      <path d="M17 12V8.6a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.3a6 6 0 0 1-4.8-2.4L4.3 16a1.6 1.6 0 0 1 2.4-2.1L8 15.3" />
    </>
  ),
  funkeln: (
    <>
      <path d="M10 4.5l1.9 6.1 6.1 1.9-6.1 1.9-1.9 6.1-1.9-6.1L2 12.5l6.1-1.9z" />
      <path d="M18 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  blatt: (
    <>
      <path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z" />
      <path d="M5 19l8-8" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3z" />
      <circle cx="7.5" cy="11.5" r=".9" fill="currentColor" />
      <circle cx="10" cy="7.5" r=".9" fill="currentColor" />
      <circle cx="14.5" cy="7.5" r=".9" fill="currentColor" />
      <circle cx="17" cy="11" r=".9" fill="currentColor" />
    </>
  ),
  bretter: (
    <>
      <rect x="3" y="4" width="18" height="6.5" rx="2" />
      <rect x="3" y="13.5" width="18" height="6.5" rx="2" />
    </>
  ),
  lineal: (
    <>
      <rect x="2" y="8" width="20" height="8" rx="1.5" />
      <path d="M6 8v3M10 8v4.5M14 8v3M18 8v4.5" />
    </>
  ),
  lage: (
    <>
      <rect x="3" y="5" width="5" height="14" rx="1" />
      <rect x="9.5" y="5" width="5" height="14" rx="1" />
      <rect x="16" y="5" width="5" height="14" rx="1" />
    </>
  ),
  muell: (
    <>
      <path d="M4 7h16M9.5 7V4.5h5V7" />
      <path d="m6.5 7 .9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  haken: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  chev: <path d="M6 9.5l6 6 6-6" />,
  minus: <path d="M5 12h14" />,
  stift: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  pin: <path d="M9 3.5h6M10 3.5v6l-3 3.5h10l-3-3.5v-6M12 13v7.5" />,
  schloss: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  offen: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5" />
    </>
  ),
  hoch: <path d="M12 19V5M6 11l6-6 6 6" />,
  runter: <path d="M12 5v14M6 13l6 6 6-6" />,
  hoehe: <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />,
  breite: <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />,
  // „→|←“ Zusammenschieben (REQ-146), Pfad aus dem Prototyp.
  schieben: <path d="M2.5 12h7M6.5 9l3 3-3 3M21.5 12h-7M17.5 9l-3 3 3 3M12 5v14" />,
  // Buchfilter (REQ-187) und Speicherwarnung (REQ-189).
  trichter: <path d="M4 5h16l-6.2 7.4v4.8L10.2 20v-7.6z" />,
  buchAusruf: (
    <>
      <path d="M12 6.8C10 5 7 4.4 2.8 4.6v13.6c4.2-.2 7.2.4 9.2 2.2 2-1.8 5-2.4 9.2-2.2V4.6C17 4.4 14 5 12 6.8z" />
      <path d="M12 9.5v4.2M12 16.6v.1" />
    </>
  ),
};

export type LinienSymbol =
  | 'wand'
  | 'hand'
  | 'funkeln'
  | 'blatt'
  | 'palette'
  | 'bretter'
  | 'lineal'
  | 'lage'
  | 'muell'
  | 'haken'
  | 'chev'
  | 'minus'
  | 'stift'
  | 'pin'
  | 'schloss'
  | 'offen'
  | 'hoch'
  | 'runter'
  | 'hoehe'
  | 'breite'
  | 'schieben'
  | 'trichter'
  | 'buchAusruf';

/** Eigenes Linien-Icon (viewBox 24, Strich 1,6, runde Enden), Farbe über `currentColor`. */
export function Linie({ name, groesse = 22, stil }: { name: LinienSymbol; groesse?: number; stil?: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      data-linien-symbol={name}
      viewBox="0 0 24 24"
      width={groesse}
      height={groesse}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flex: '0 0 auto', ...stil }}
    >
      {PFADE[name]}
    </svg>
  );
}

const CEO = {
  lupe: ['icon-lupe.png', iconLupe],
  plus: ['icon-plus.png', iconPlus],
  x: ['icon-x.png', iconX],
  kamera: ['icon-kamera.png', iconKamera],
  mehr: ['icon-mehr.png', iconMehr],
  zurueck: ['icon-zurueck.png', iconZurueck],
} as const;
export type CeoSymbol = keyof typeof CEO;

/** CEO-Icon (PNG als Maske, Farbe aus der Farbrolle). */
export function Ceo({ name, farbe, groesse = 22 }: { name: CeoSymbol; farbe: string; groesse?: number }) {
  const [datei, url] = CEO[name];
  return <Icon datei={datei} url={url} farbe={farbe} groesse={groesse} />;
}
