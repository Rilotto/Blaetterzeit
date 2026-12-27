import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import sternDunkel from '@/assets/bingo/stern-dunkel.png';
import sternHell from '@/assets/bingo/stern-hell.png';
import { bewegungReduziert } from '@/buchdetails/wenden';
import { useDesign, useDunkleOberflaeche } from '@/design/designwahl';
import { beendetDatumText } from '@/domain/ausgabe';
import { bingoFeier, geschafftSetzen, kartenDatum, reihen, type BingoFeier, type BingoGeschafft, type BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import { abstand, bingoFarbe, bingoKonfettiFarben, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';
import BingoBrett from './BingoBrett';
import { BingoSpeicherfehler } from './BingoMeldung';
import BingoGross, { SCHLIESSEN_MS } from './BingoGross';
import BingoStempel from './BingoStempel';
import { FEDER, spiel, WEICH } from './bewegung';
import { konfettiErstellen, type Konfetti } from './konfetti';
import type { Bingo } from './useBingo';

interface Props {
  /** Gestartete Karte. */
  karte: BingoKarte;
  bingo: Pick<Bingo, 'aendern' | 'bilder' | 'speicherfehler'>;
  buecher: readonly Buch[];
  frontcover: Readonly<Record<string, string>>;
  heute: Date;
  gitterRef?: RefObject<HTMLDivElement | null>;
}

/** Ein Feld wurde gerade geschafft; mit `feier`, wenn dadurch eine Reihe voll ist. */
interface Ereignis {
  index: number;
  feier: BingoFeier | undefined;
  /** Spätestes Datum der neuen Reihen, für den Stempel. */
  datum: string;
}

// Zeiten der Vorschau in ms. Alles wird beim Schaffen auf einmal mit Verzögerung angesetzt; danach zeichnet React bis
// zum nächsten Antippen nichts neu, und die Bewegungen laufen ohne den Hauptfaden.
const FEIER_AB = SCHLIESSEN_MS + 900;
const ABSTAND_REIHE = 105;
const ABSTAND_KARTE = 45;

/** Beginn des Stempels ab dem Schaffen. */
function stempelAb(feier: BingoFeier): number {
  const plaetze = Math.max(...feier.abfolge.values()) + 1;
  return FEIER_AB + plaetze * (feier.ganzeKarte ? ABSTAND_KARTE : ABSTAND_REIHE) + 260;
}

const flaecheStil: CSSProperties = { position: 'relative', isolation: 'isolate' };
const listeStil: CSSProperties = { marginTop: abstand('l') };
const listenTitelStil: CSSProperties = { margin: `0 0 ${abstand('xs')}`, ...ueberschrift('titel'), fontWeight: 700, color: bingoFarbe('titel') };
const eintragStil: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  columnGap: abstand('m'),
  padding: `${abstand('m')} 0`,
  borderBottom: `1px solid ${bingoFarbe('feldRahmen')}`,
  ...textstufe('text'),
  lineHeight: 1.4,
  color: bingoFarbe('feldText'),
};

/**
 * Gestartete Karte zum Spielen (REQ-183, REQ-184): Felder vergrößern und schaffen, „BINGO!“ feiern, Liste „Deine
 * Bingos“. Gemeinsam für Bingo-Seite, vergangene Jahre und Startseite in der Ansicht „Groß“.
 */
export default function BingoSpiel({ karte, bingo, buecher, frontcover, heute, gitterRef }: Props) {
  const eigenesGitter = useRef<HTMLDivElement>(null);
  const gitter = gitterRef ?? eigenesGitter;
  const flaeche = useRef<HTMLDivElement>(null);
  const stempel = useRef<HTMLDivElement>(null);
  const liste = useRef<HTMLElement>(null);
  const { farbdesign } = useDesign();
  const dunkel = useDunkleOberflaeche();
  const [offen, setOffen] = useState<{ index: number; quelle: HTMLElement } | null>(null);
  const [ereignis, setEreignis] = useState<Ereignis | null>(null);
  // Ließ sich das Feld nicht speichern, ist es wieder offen: Feier und Stempel entfallen.
  if (ereignis && !karte.felder[ereignis.index]?.geschafft) setEreignis(null);
  const antippen = useCallback((index: number, quelle: HTMLElement) => setOffen({ index, quelle }), []);

  const geschaffteReihen = reihen(karte);
  const ganzeKarte = kartenDatum(karte);
  const reihenstempel = ganzeKarte === undefined && ereignis?.feier ? ereignis.datum : undefined;

  const setzen = (index: number, angabe: BingoGeschafft | undefined) => {
    const neu = geschafftSetzen(karte, index, angabe);
    const feier = angabe ? bingoFeier(karte, neu) : undefined;
    // „Ändern“ und „Nicht geschafft“ bewegen nichts.
    const frisch = angabe !== undefined && karte.felder[index].geschafft === undefined;
    const alt = geschaffteReihen.map((r) => r.name);
    const datum = reihen(neu).filter((r) => !alt.includes(r.name)).at(-1)?.datum ?? '';
    setEreignis(frisch ? { index, feier, datum } : null);
    bingo.aendern(karte.jahr, (k) => geschafftSetzen(k, index, angabe));
  };

  // Bis der Stempel steht, nimmt die Karte kein Antippen an; sonst verschwände er, bevor er zu sehen war.
  const gesperrtBis = useRef(0);
  const konfetti = useRef<Konfetti | null>(null);
  useEffect(() => () => konfetti.current?.ende(), []);

  useLayoutEffect(() => {
    if (!ereignis || bewegungReduziert()) return;
    const felder = Array.from(gitter.current?.children ?? []);
    const neues = felder[ereignis.index];
    spiel(neues?.querySelector('[data-bingo-stern]'), [{ transform: 'scale(0) rotate(-70deg)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }], {
      duration: 850,
      delay: SCHLIESSEN_MS,
      easing: FEDER,
      fill: 'backwards',
    });
    neues?.querySelectorAll('[data-bingo-buchtitel], [data-bingo-feld-datum]').forEach((el, n) =>
      spiel(el, [{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: SCHLIESSEN_MS + 260 + n * 90, easing: WEICH, fill: 'backwards' }),
    );
    const { feier } = ereignis;
    if (!feier) return;

    const schritt = feier.ganzeKarte ? ABSTAND_KARTE : ABSTAND_REIHE;
    for (const [i, platz] of feier.abfolge) {
      const delay = FEIER_AB + platz * schritt;
      spiel(felder[i], [{ transform: 'none' }, { transform: 'translateY(-6px) scale(1.07)', offset: 0.38 }, { transform: 'none' }], { duration: 900, delay, easing: 'ease-in-out' });
      spiel(felder[i]?.querySelector('[data-bingo-stern]'), [{ transform: 'none' }, { transform: 'scale(1.32) rotate(18deg)', offset: 0.42 }, { transform: 'none' }], {
        duration: 1000,
        delay,
        easing: 'ease-in-out',
      });
      if (feier.neueRahmen.has(i)) {
        spiel(felder[i]?.querySelector('[data-bingo-ring]'), [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: delay + 120, easing: WEICH, fill: 'backwards' });
      }
    }
    const ab = stempelAb(feier);
    spiel(stempel.current?.querySelector('[data-bingo-stempel-wort]'), [{ transform: 'scale(.55)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], {
      duration: 950,
      delay: ab,
      easing: FEDER,
      fill: 'backwards',
    });
    spiel(stempel.current?.querySelector('[data-bingo-stempel-datum]'), [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
      duration: 700,
      delay: ab + 380,
      easing: WEICH,
      fill: 'backwards',
    });
    // Neue Einträge der Liste erscheinen erst mit dem Stempel.
    liste.current?.querySelectorAll('[data-neu]').forEach((el) => spiel(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: ab + 170, easing: WEICH, fill: 'backwards' }));

    konfetti.current?.ende();
    const k = konfettiErstellen(bingoKonfettiFarben(farbdesign), dunkel ? sternDunkel : sternHell);
    konfetti.current = k;
    gesperrtBis.current = performance.now() + ab + 400;
    const wurf = (anzahl: number, ms: number) => setTimeout(() => flaeche.current && k.werfen(anzahl, flaeche.current), ab + ms);
    const timer = feier.ganzeKarte ? [wurf(150, 170), wurf(90, 900), wurf(90, 1700)] : [wurf(75, 170)];
    return () => {
      timer.forEach(clearTimeout);
      gesperrtBis.current = 0;
    };
    // Nur beim Schaffen eines Feldes, nicht beim Wechsel der Palette.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [ereignis]);

  const verschwindet = useRef(false);
  /** Das erste Antippen der Karte nimmt nur den Stempel einer Reihe weg. */
  const vorAntippen = (e: MouseEvent) => {
    if (performance.now() < gesperrtBis.current) {
      e.stopPropagation();
      return;
    }
    if (reihenstempel === undefined || verschwindet.current) return;
    e.stopPropagation();
    const weg = () => {
      verschwindet.current = false;
      setEreignis((aktuell) => (aktuell === ereignis ? null : aktuell));
    };
    const lauf = spiel(stempel.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' });
    if (!lauf) return weg();
    verschwindet.current = true;
    lauf.finished.then(weg, weg);
  };

  const eintraege = [
    ...geschaffteReihen.map((r) => ({ name: r.name, datum: r.datum, neu: ereignis?.feier !== undefined && r.felder.includes(ereignis.index) })),
    ...(ganzeKarte ? [{ name: 'Ganze Karte', datum: ganzeKarte, neu: ereignis?.feier !== undefined }] : []),
  ];

  return (
    <>
      <div ref={flaeche} onClickCapture={vorAntippen} style={flaecheStil}>
        <BingoBrett karte={karte} bilder={bingo.bilder} gitterRef={gitter} onAntippen={antippen} />
        {ganzeKarte ? <BingoStempel ref={stempel} art="karte" datum={ganzeKarte} /> : reihenstempel ? <BingoStempel ref={stempel} art="reihe" datum={reihenstempel} /> : null}
      </div>
      <BingoSpeicherfehler bingo={bingo} />
      {eintraege.length > 0 ? (
        <section ref={liste} data-bingo-liste="" aria-label="Deine Bingos" style={listeStil}>
          <h2 {...ueberschriftAttr} data-neu={eintraege.every((e) => e.neu) ? '' : undefined} style={listenTitelStil}>
            Deine Bingos
          </h2>
          {eintraege.map((e) => (
            <div key={e.name} data-bingo-eintrag="" data-neu={e.neu ? '' : undefined} style={eintragStil}>
              <span>{e.name}</span>
              <span style={{ fontWeight: 700, color: bingoFarbe('aktionSchrift') }}>{`Bingo am ${beendetDatumText(e.datum)}`}</span>
            </div>
          ))}
        </section>
      ) : null}
      {offen ? (
        <BingoGross
          key={offen.index}
          karte={karte}
          index={offen.index}
          quelle={offen.quelle}
          bilder={bingo.bilder}
          buecher={buecher}
          frontcover={frontcover}
          heute={heute}
          onSetzen={(angabe) => setzen(offen.index, angabe)}
          onZu={() => setOffen(null)}
        />
      ) : null}
    </>
  );
}
