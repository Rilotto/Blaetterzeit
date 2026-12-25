/**
 * Gezeichnete Bingo-Sticker (REQ-182) im Stil der Leisten-Icons, übernommen aus
 * docs/requirements/referenzen/bingo-vorschau/sticker.js. Raster 64 × 64, runde Linien; Farben setzt die Darstellung
 * (src/bingo/StickerBild.tsx): Linie Primär, Fläche Kartenfläche, Klasse „f“ = in Linienfarbe gefüllt.
 * Schlüssel = gespeicherte Kennung, Wert = [Name, SVG-Inhalt]. Kennungen nie ändern oder entfernen.
 */
export const STICKER = {
  buecher: [
    'Bücherstapel',
    '<rect x="9" y="45" width="46" height="11" rx="2.5"/><rect x="13" y="34" width="38" height="11" rx="2.5"/><rect x="8" y="23" width="42" height="11" rx="2.5"/><path d="M16 45v11M44 34v11M15 23v11M24 50.500h14M22 39.500h12M24 28.500h12"/><path d="M30 19c-7.199999999999999 -4.8 -6 -10.799999999999999 -2.88 -10.799999999999999q2.16 0 2.88 2.4q0.72 -2.4 2.88 -2.4c3.12 0 4.32 6 -2.88 10.799999999999999z"/>',
  ],
  tasse: [
    'Teetasse',
    '<path d="M46 31h3a7 7 0 0 1 0 14h-5"/><path d="M11 27h36v11a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z"/><path d="M8 58h34M47 58h2M22 20c-4-4 4-6 0-11M34 20c-4-4 4-6 0-11"/><path d="M29 44c-7.199999999999999 -4.8 -6 -10.799999999999999 -2.88 -10.799999999999999q2.16 0 2.88 2.4q0.72 -2.4 2.88 -2.4c3.12 0 4.32 6 -2.88 10.799999999999999z"/>',
  ],
  kerze: [
    'Kerze',
    '<path d="M32 29v-5"/><path d="M32 24c-8-5-4-12 0-18 4 6 8 13 0 18z"/><rect x="19" y="29" width="26" height="25" rx="3"/><path d="M19 37c5 0 4 7 8 7s4-5 8-5 4 4 10 3M11 56h36M52 56h1"/>',
  ],
  drache: [
    'Drache',
    '<path d="M22 38L7 21l1 14-4 4 6 4-1 8 13 1M42 38l15-17-1 14 4 4-6 4 1 8-13 1"/><path d="M23 35c-5 7-5 15-2 22h22c3-7 3-15-2-22z"/><path d="M20 14l-2-9 9 5M44 14l2-9-9 5"/><path d="M17 23c0-9 6-14 15-14s15 5 15 14-7 14-15 14-15-5-15-14z"/><path d="M27 45h10M26 51h12"/><circle cx="25" cy="21" r="2.2" class="f"/><circle cx="39" cy="21" r="2.2" class="f"/><circle cx="29.5" cy="29" r="1.3" class="f"/><circle cx="34.5" cy="29" r="1.3" class="f"/>',
  ],
  schwert: [
    'Schwert',
    '<path d="M48 7h9v9L31 42l-9-9z"/><path d="M51 13L31 33M16 30l18 18M24 40L13 51"/><circle cx="10.500" cy="53.500" r="3.500"/><path d="M18 10v8M14 14h8"/><circle cx="52" cy="44" r="1.9" class="f"/>',
  ],
  rose: [
    'Rose',
    '<path d="M32 36v22M32 54c-9 1-13-4-14-10 9-1 14 3 14 10zM32 49c7 0 11-4 12-9-8-1-12 3-12 9z"/><path d="M17 17c4 1 6-1 8-6 3 3 6 5 7 5s4-2 7-5c2 5 4 7 8 6 1 12-5 20-15 20S16 29 17 17z"/><path d="M32 16c-6 3-8 9-3 14M25 22c5 0 11 1 13 8"/>',
  ],
  krone: [
    'Krone',
    '<path d="M12 46L8 21l13 10 11-18 11 18 13-10-4 25z"/><path d="M13 54h31M49 54h2"/><path d="M32 42.5c-6.6000000000000005 -4.4 -5.5 -9.9 -2.64 -9.9q1.9800000000000002 0 2.64 2.2q0.66 -2.2 2.64 -2.2c2.8600000000000003 0 3.9600000000000004 5.5 -2.64 9.9z"/><circle cx="8" cy="17" r="2.6" class="f"/><circle cx="32" cy="9" r="2.6" class="f"/><circle cx="56" cy="17" r="2.6" class="f"/>',
  ],
  schluessel: [
    'Schlüssel',
    '<path d="M26 27l28 28M44 45l6-6M50 51l6-6"/><circle cx="19" cy="20" r="12"/><path d="M19 26.25c-7.5 -5 -6.25 -11.25 -3 -11.25q2.25 0 3 2.5q0.75 -2.5 3 -2.5c3.25 0 4.5 6.25 -3 11.25z"/>',
  ],
  mond: [
    'Mond',
    '<path d="M37 8a24 24 0 1 0 19 34A20 20 0 0 1 37 8z"/><path d="M20 26c-2 5-2 9 0 13"/><path d="M50 10v10M45 15h10"/><path d="M44 26v6M41 29h6"/><circle cx="57" cy="27" r="1.9" class="f"/>',
  ],
  geist: [
    'Lesegeist',
    '<path d="M12 55V28a20 20 0 0 1 40 0v27l-7-5-6.500 5-6.500-5-6.500 5-6.500-5z"/><circle cx="25" cy="24" r="2.4" class="f"/><circle cx="39" cy="24" r="2.4" class="f"/><path d="M29 29q3 2.500 6 0"/><path d="M17 35l15 3 15-3v10l-15 3-15-3zM32 38v10"/>',
  ],
  kopfhoerer: [
    'Kopfhörer',
    '<path fill="none" d="M13 38v-5a19 19 0 0 1 30-15M47 22a19 19 0 0 1 4 11v5"/><rect x="8" y="36" width="12" height="18" rx="5"/><rect x="44" y="36" width="12" height="18" rx="5"/><path d="M32 47.5c-9 -6 -7.5 -13.5 -3.5999999999999996 -13.5q2.7 0 3.5999999999999996 3q0.8999999999999999 -3 3.5999999999999996 -3c3.9000000000000004 0 5.4 7.5 -3.5999999999999996 13.5z"/>',
  ],
  katze: [
    'Lesekatze',
    '<path d="M44 45c9 1 13-6 9-13"/><path d="M20 47c-4-10-1-18 3-22l-1-13 8 6h6l8-6-1 13c4 4 6 13 2 22z"/><circle cx="28" cy="27" r="1.9" class="f"/><circle cx="38" cy="27" r="1.9" class="f"/><path d="M31 32l2 1.500 2-1.500M20 31l-5-1M46 31l5-1"/><rect x="9" y="47" width="46" height="10" rx="2.500"/><path d="M17 47v10M25 52h18"/>',
  ],
  trank: [
    'Zaubertrank',
    '<path d="M26 9v14L13 46a8 8 0 0 0 7 11h24a8 8 0 0 0 7-11L38 23V9z"/><path d="M23 9h18M18 40c5-4 9 3 14 0s9-3 14 0"/><circle cx="27" cy="48" r="1.9" class="f"/><circle cx="36" cy="50" r="2.4" class="f"/><circle cx="33" cy="31" r="1.9" class="f"/><path d="M51 13v8M47 17h8"/>',
  ],
  burg: [
    'Schloss',
    '<path d="M32 30V9l10 4.500-10 4.500"/><path d="M11 56V18h5v5h4v-5h5v12h14V18h5v5h4v-5h5v38z"/><path d="M26 56v-9a6 6 0 0 1 12 0v9M18 32v5M46 32v5"/>',
  ],
  flocke: [
    'Schneeflocke',
    '<path d="M32 7v50M10.300 19.500l43.400 25M53.700 19.500l-43.400 25M26 11l6 6 6-6M26 53l6-6 6 6M11 27.500l8-2-2-8M53 36.500l-8 2 2 8M53 27.500l-8-2 2-8M11 36.500l8 2-2 8"/>',
  ],
  welle: [
    'Welle',
    '<path d="M6 47c12 0 10-29 28-31 11-1 19 6 20 15-5-6-15-6-16 2-1 9 8 14 20 14z"/><path d="M6 55h38M50 55h6M23 35c2-5 5-9 11-10"/><circle cx="49" cy="12" r="1.9" class="f"/><circle cx="57" cy="19" r="1.9" class="f"/>',
  ],
  brief: [
    'Liebesbrief',
    '<rect x="7" y="15" width="50" height="36" rx="4"/><path d="M9 18l23 19 23-19M9 48l14-13M55 48L41 35"/><path d="M32 44.5c-9 -6 -7.5 -13.5 -3.5999999999999996 -13.5q2.7 0 3.5999999999999996 3q0.8999999999999999 -3 3.5999999999999996 -3c3.9000000000000004 0 5.4 7.5 -3.5999999999999996 13.5z"/>',
  ],
  brille: [
    'Lesebrille',
    '<path d="M7 31l4-10 4-2M57 31l-4-10-4-2M28 34q4-5 8 0"/><circle cx="17.500" cy="36" r="11"/><circle cx="46.500" cy="36" r="11"/><path d="M12 34q1-4 5-4.500M41 34q1-4 5-4.500"/>',
  ],
  lesezeichen: [
    'Lesezeichen',
    '<path d="M18 7h28v49l-14-10-14 10z"/><path d="M24 13h16"/><path d="M32 37.5c-10.2 -6.8 -8.5 -15.299999999999999 -4.08 -15.299999999999999q3.06 0 4.08 3.4q1.02 -3.4 4.08 -3.4c4.42 0 6.12 8.5 -4.08 15.299999999999999z"/>',
  ],
  flamme: [
    'Spicy',
    '<path d="M33 5c1 10 17 17 17 34a18 18 0 0 1-36 0c0-9 6-12 7-19 4 2 6 5 6 9 5-6 7-14 6-24z"/><path d="M32 57c-6 0-9-4-9-9 0-6 6-8 9-14 3 6 9 8 9 14 0 5-3 9-9 9z"/>',
  ],
  hut: [
    'Hexenhut',
    '<path d="M17 46l10-27c3-7 10-11 19-8-7 2-8 7-5 14l6 21z"/><path d="M6 50c0-4 10-6 26-6s26 2 26 6-10 6-26 6-26-2-26-6zM20 38c8 3 16 3 25 0"/><path d="M12 18v8M8 22h8"/><circle cx="53" cy="30" r="1.9" class="f"/>',
  ],
  zauberbuch: [
    'Zauberbuch',
    '<path d="M32 29c-7-5-15-6-24-4v28c9-2 17-1 24 4 7-5 15-6 24-4V25c-9-2-17-1-24 4zM32 29v28"/><path d="M14 33q7-1 12 2M14 41q7-1 12 2M50 33q-7-1-12 2M50 41q-7-1-12 2"/><path d="M32 9v10M27 14h10"/><circle cx="20" cy="14" r="1.9" class="f"/><circle cx="44" cy="12" r="1.9" class="f"/><circle cx="42" cy="20" r="1.9" class="f"/>',
  ],
  pilz: [
    'Pilz',
    '<path d="M25 34v14a7 7 0 0 0 14 0V34z"/><path d="M8 35C8 20 19 10 32 10s24 10 24 25z"/><circle cx="23" cy="24" r="3.500"/><circle cx="38" cy="20" r="3.500"/><circle cx="45" cy="29" r="2.500"/><path d="M10 57h34M49 57h3"/>',
  ],
  blume: [
    'Blume',
    '<path d="M32 38v19M32 55c-8 0-12-3-13-9 8-1 13 2 13 9zM32 50c7 0 10-3 11-8-7-1-11 2-11 8z"/><ellipse cx="32" cy="12" rx="6.500" ry="8" transform="rotate(0 32 23)"/><ellipse cx="32" cy="12" rx="6.500" ry="8" transform="rotate(72 32 23)"/><ellipse cx="32" cy="12" rx="6.500" ry="8" transform="rotate(144 32 23)"/><ellipse cx="32" cy="12" rx="6.500" ry="8" transform="rotate(216 32 23)"/><ellipse cx="32" cy="12" rx="6.500" ry="8" transform="rotate(288 32 23)"/><circle cx="32" cy="23" r="5"/>',
  ],
} as const satisfies Record<string, readonly [name: string, zeichnung: string]>;

export type StickerId = keyof typeof STICKER;

export const STICKER_IDS = Object.keys(STICKER) as StickerId[];

export const istStickerId = (wert: unknown): wert is StickerId => typeof wert === 'string' && Object.hasOwn(STICKER, wert);
