import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { hauptKnopfStil } from '@/components/Rueckfragefenster';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { buchFormAttr, coverFlaecheStilFuer } from '@/components/coverFlaeche';
import { useDesign } from '@/design/designwahl';
import { beendetDatumText } from '@/domain/ausgabe';
import { datumsbereich, dekoBildId, spielbar, spielbarAbText, waehlbareBuecher, type BingoGeschafft, type BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abdunklung, abstand, bildschirmrand, bingoEmojiGrossGroesse, bingoFarbe, bingoStickerSchatten, farbdesignGruppe, kartenSchatten, stilRolle, textstufe } from '@/theme';
import { BingoStern } from './BingoFeld';
import { spiel, WEICH } from './bewegung';
import StickerBild from './StickerBild';
import { aktionStil } from './stile';

/** Dauer des Schließens; danach erscheint der Stern im Feld. */
export const SCHLIESSEN_MS = 320;
const COVER_BREITE = 78;
const COVER_HOEHE = 117;

interface Props {
  karte: BingoKarte;
  index: number;
  /** Feld auf der Karte, aus dem die Vergrößerung wächst. */
  quelle: HTMLElement;
  bilder: Readonly<Record<string, string>>;
  buecher: readonly Buch[];
  /** Frontcover je Buch-ID; Vorrang vor `buch.cover`. */
  frontcover: Readonly<Record<string, string>>;
  heute: Date;
  /** Buch und Datum bestätigt bzw. `undefined` = „Nicht geschafft“; danach schließt sich die Vergrößerung selbst. */
  onSetzen: (angabe: BingoGeschafft | undefined) => void;
  /** Vergrößerung ist geschlossen. */
  onZu: () => void;
}

const hintergrundStil: CSSProperties = { position: 'fixed', inset: 0, zIndex: 60, backgroundColor: abdunklung };
// Mittig über `margin: auto`, damit `transform` allein der Bewegung gehört.
const grossStil: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 61,
  boxSizing: 'border-box',
  width: `min(330px, calc(100% - 2 * ${bildschirmrand}))`,
  height: 'fit-content',
  maxHeight: 'calc(100% - 96px)',
  margin: 'auto',
  overflowY: 'auto',
  padding: abstand('xl'),
  borderRadius: '26px',
  textAlign: 'center',
  boxShadow: kartenSchatten,
  backgroundColor: bingoFarbe('grossFlaeche'),
  color: bingoFarbe('feldText'),
  willChange: 'transform, opacity',
};
const obenStil: CSSProperties = {
  display: 'block',
  width: '100%',
  margin: 0,
  padding: `${abstand('s')} 0 ${abstand('l')}`,
  border: 'none',
  background: 'none',
  color: 'inherit',
  fontFamily: 'inherit',
  ...textstufe('text'),
  lineHeight: 1.4,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
const aufgabeStil: CSSProperties = { display: 'block', ...textstufe('abschnitt'), fontWeight: 700, lineHeight: 1.25, overflowWrap: 'break-word' };
const mittig: CSSProperties = { display: 'block', margin: `0 auto ${abstand('m')}` };
const titelStil: CSSProperties = { display: 'block', fontWeight: 700, overflowWrap: 'break-word' };
const beschriftungStil: CSSProperties = { margin: `0 0 ${abstand('s')}`, textAlign: 'left', ...textstufe('meta'), fontWeight: 700, color: bingoFarbe('hinweis') };
const leerStil: CSSProperties = { margin: `${abstand('s')} 0`, ...textstufe('text'), color: bingoFarbe('hinweis') };
// Innenabstand rundum, damit Rahmen der Auswahl und Buchschatten nicht abgeschnitten werden.
const reiheStil: CSSProperties = {
  display: 'flex',
  gap: abstand('m'),
  overflowX: 'auto',
  margin: `0 calc(-1 * ${abstand('xl')})`,
  padding: `${abstand('xs')} ${abstand('xl')} ${abstand('m')}`,
  scrollPadding: `0 ${abstand('xl')}`,
  scrollSnapType: 'x proximity',
  scrollbarWidth: 'none',
};
const buchStil: CSSProperties = {
  flex: '0 0 auto',
  alignSelf: 'flex-start',
  width: `${COVER_BREITE}px`,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  textAlign: 'left',
  fontFamily: 'inherit',
  ...textstufe('meta'),
  lineHeight: 1.25,
  color: bingoFarbe('hinweis'),
  scrollSnapAlign: 'start',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
const coverStil = coverFlaecheStilFuer(COVER_BREITE, COVER_HOEHE);
const huelleStil = (gewaehlt: boolean): CSSProperties => ({
  display: 'block',
  width: `${COVER_BREITE}px`,
  height: `${COVER_HOEHE}px`,
  marginBottom: abstand('s'),
  borderRadius: coverStil.borderRadius,
  outline: gewaehlt ? `3px solid ${bingoFarbe('stickerGewaehlt')}` : 'none',
  outlineOffset: '1px',
});
const buchtitelStil: CSSProperties = { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', fontWeight: 600, color: bingoFarbe('feldText') };
const wannStil: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: abstand('s'),
  minHeight: '44px',
  marginTop: abstand('xs'),
  borderTop: `1px solid ${bingoFarbe('feldRahmen')}`,
  ...textstufe('text'),
};
const datumStil = (dunkel: boolean): CSSProperties => ({
  minWidth: 0,
  minHeight: '44px',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 700,
  textAlign: 'right',
  color: bingoFarbe('aktionSchrift'),
  // Symbol und Auswahl des Systems passend zur Palette.
  colorScheme: dunkel ? 'dark' : 'light',
});
const knoepfeStil: CSSProperties = { display: 'grid', gap: abstand('s') };

/** Vergrößertes Bingofeld (REQ-183): offen mit Buch und Datum, geschafft mit Stern, „Ändern“ und „Nicht geschafft“. */
export default function BingoGross({ karte, index, quelle, bilder, buecher, frontcover, heute, onSetzen, onZu }: Props) {
  // Beim Schließen zeigt das Fenster weiter den alten Stand, während sich die Karte dahinter schon ändert.
  const [feld] = useState(karte.felder[index]);
  const alt = feld.geschafft;
  const [aendern, setAendern] = useState(false);
  const [wahl, setWahl] = useState<string | undefined>(alt?.buchId);
  // `undefined`, solange das Datum dem gewählten Buch folgt.
  const [eingabe, setEingabe] = useState<string | undefined>(undefined);
  const dunkel = farbdesignGruppe(useDesign().farbdesign) === 'dunkel';

  const auswahl = useMemo(() => {
    const liste = waehlbareBuecher(karte, buecher, index);
    // Das bisherige Buch bleibt wählbar, auch wenn es gelöscht oder nicht mehr gelesen ist.
    if (alt && !liste.some((b) => b.id === alt.buchId)) return [buecher.find((b) => b.id === alt.buchId) ?? { id: alt.buchId, titel: alt.titel, status: 'gelesen' as const }, ...liste];
    return liste;
  }, [karte, buecher, index, alt]);
  const buch: Buch | undefined = auswahl.find((b) => b.id === wahl) ?? auswahl[0];
  const { von, bis } = datumsbereich(karte, heute);
  const datumVon = (b: Buch): string => (b.id === alt?.buchId ? alt.datum : (b.beendetAm ?? ''));
  const vorbelegt = buch ? datumVon(buch) : '';
  const datum = eingabe ?? (vorbelegt > bis ? bis : vorbelegt);
  const gueltig = buch !== undefined && datum !== '' && datum >= von && datum <= bis;

  const hintergrund = useRef<HTMLDivElement>(null);
  const gross = useRef<HTMLDivElement>(null);
  const reihe = useRef<HTMLDivElement>(null);

  /** Lage des Feldes auf der Karte, ausgedrückt als Verschiebung und Skalierung des Fensters. */
  const vomFeld = (): string => {
    const [a, b] = [quelle.getBoundingClientRect(), gross.current!.getBoundingClientRect()];
    if (!a.width || !b.width || !b.height) return 'scale(.5)';
    return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  };

  useLayoutEffect(() => {
    const laeufe = [
      spiel(gross.current, [{ transform: vomFeld(), opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: WEICH }),
      spiel(hintergrund.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 320 }),
    ];
    return () => laeufe.forEach((l) => l?.cancel());
    // Nur beim Öffnen.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zuLaeuft = useRef(false);
  const zu = () => {
    if (zuLaeuft.current) return;
    zuLaeuft.current = true;
    spiel(hintergrund.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    const lauf = spiel(gross.current, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: vomFeld(), opacity: 0 }], {
      duration: SCHLIESSEN_MS,
      easing: 'cubic-bezier(.5,0,.3,1)',
      fill: 'forwards',
    });
    if (lauf) lauf.finished.then(onZu, () => undefined);
    else onZu();
  };

  // Android-Zurück: beim „Ändern“ erst zurück zur Feldansicht, sonst schließen.
  const verlassen = useZurueckTaste(() => {
    if (aendern && !zuLaeuft.current) {
      setAendern(false);
      setWahl(alt?.buchId);
      setEingabe(undefined);
      return true;
    }
    zu();
    return false;
  });
  const verlassenRef = useRef(verlassen);
  verlassenRef.current = verlassen;
  useEffect(() => () => verlassenRef.current(), []);
  const schliessen = () => {
    verlassen();
    zu();
  };
  const setzen = (angabe: BingoGeschafft | undefined) => {
    if (zuLaeuft.current) return;
    onSetzen(angabe);
    schliessen();
  };

  // Beim „Ändern“ steht das bisherige Buch im sichtbaren Bereich der Reihe.
  useLayoutEffect(() => {
    const gewaehlt = reihe.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (aendern && gewaehlt && reihe.current) reihe.current.scrollLeft = gewaehlt.offsetLeft - (reihe.current.clientWidth - gewaehlt.offsetWidth) / 2;
  }, [aendern]);

  const deko = feld.deko;
  const bild = bilder[dekoBildId(deko) ?? ''];
  const gestaltung =
    deko?.art === 'emoji' ? (
      <span style={{ ...mittig, marginBottom: abstand('l'), fontSize: bingoEmojiGrossGroesse, lineHeight: 1, whiteSpace: 'nowrap' }}>{deko.wert}</span>
    ) : deko?.art === 'sticker' ? (
      <StickerBild id={deko.wert} groesse="92px" stil={mittig} />
    ) : bild ? (
      <img
        src={bild}
        alt=""
        draggable={false}
        style={{ ...mittig, width: '150px', height: '150px', ...(deko?.art === 'bild' ? { objectFit: 'cover', borderRadius: '16px' } : { objectFit: 'contain', filter: bingoStickerSchatten }) }}
      />
    ) : null;
  const aufgabe = <span style={aufgabeStil}>{feld.text}</span>;

  const inhalt = () => {
    if (alt && !aendern) {
      return (
        <>
          <button type="button" data-bingo-gross-zu="" onClick={schliessen} style={obenStil}>
            {aufgabe}
            <BingoStern groesse="120px" stil={{ margin: `${abstand('l')} auto` }} />
            <span style={titelStil}>{alt.titel}</span>
            <span style={{ display: 'block' }}>{beendetDatumText(alt.datum)}</span>
          </button>
          <div style={knoepfeStil}>
            <button type="button" data-bingo-aendern="" onClick={() => setAendern(true)} style={aktionStil()}>
              Ändern
            </button>
            <button type="button" data-bingo-nicht-geschafft="" onClick={() => setzen(undefined)} style={aktionStil()}>
              Nicht geschafft
            </button>
          </div>
        </>
      );
    }
    const oben = (
      <button type="button" data-bingo-gross-zu="" onClick={schliessen} style={obenStil}>
        {gestaltung}
        {aufgabe}
      </button>
    );
    if (!spielbar(karte, heute)) {
      return (
        <>
          {oben}
          <p data-bingo-spielbar-ab="" style={leerStil}>
            {spielbarAbText(karte.jahr)}
          </p>
        </>
      );
    }
    return (
      <>
        {oben}
        <p style={beschriftungStil}>Welches Buch?</p>
        {buch ? (
          <>
            <div ref={reihe} role="group" aria-label="Welches Buch?" style={reiheStil}>
              {auswahl.map((b) => {
                const cover = frontcover[b.id] ?? b.cover;
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-bingo-buch={b.id}
                    aria-pressed={b === buch}
                    onClick={() => {
                      setWahl(b.id);
                      setEingabe(undefined);
                    }}
                    style={buchStil}
                  >
                    <span style={huelleStil(b === buch)}>
                      {cover ? (
                        <img src={cover} alt="" loading="lazy" decoding="async" draggable={false} {...buchFormAttr(COVER_BREITE)} style={{ ...coverStil, display: 'block', objectFit: 'cover' }} />
                      ) : (
                        <CoverPlatzhalter breite={COVER_BREITE} hoehe={COVER_HOEHE} buchfarbe={b.buchfarbe} />
                      )}
                    </span>
                    <span style={buchtitelStil}>{b.titel}</span>
                    <span style={{ display: 'block' }}>{beendetDatumText(datumVon(b))}</span>
                  </button>
                );
              })}
            </div>
            <label style={wannStil}>
              <span>Geschafft am</span>
              <input data-bingo-datum="" type="date" min={von} max={bis} value={datum} onChange={(e) => setEingabe(e.target.value)} style={datumStil(dunkel)} />
            </label>
          </>
        ) : (
          <p data-bingo-kein-buch="" style={leerStil}>
            Du hast noch kein passendes Buch beendet
          </p>
        )}
        <button
          type="button"
          data-bingo-geschafft=""
          disabled={!gueltig}
          onClick={() => {
            // Bei unverändertem Buch bleibt der gespeicherte Titel, auch wenn das Buch inzwischen anders heißt.
            if (buch && gueltig) setzen({ buchId: buch.id, titel: buch.id === alt?.buchId ? alt.titel : buch.titel, datum });
          }}
          style={{ ...hauptKnopfStil, ...(gueltig ? {} : { opacity: 0.45, cursor: 'default' }) }}
        >
          Geschafft
        </button>
      </>
    );
  };

  return (
    <>
      <div ref={hintergrund} data-bingo-gross-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div ref={gross} role="dialog" aria-modal="true" aria-label={feld.text} data-bingo-gross={index} {...stilRolle('blatt')} style={grossStil}>
        {inhalt()}
      </div>
    </>
  );
}
