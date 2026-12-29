import Lederruecken from '@/elixier/Lederruecken';
import type { CSSProperties } from 'react';
import { hilfslinien, kachelWert, type Balken, type Kachel } from '@/domain/statistik';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import { Brett } from '@/regal/Regal';
import { abstand, elixierFarben, rubrikFarbe, rueckenFarbe, rueckenLicht, statistikFarbe, textstufe } from '@/theme';

// Balkendiagramm (REQ-083) mit gestapelten Seiten (REQ-084). Maße nach REF-statistik-01/-07, kein Akzeptanzkriterium.
const HOEHE = 150;
const GRUNDLINIE = 3;
const SKALA_BREITE = 28;

const rahmenStil: CSSProperties = { marginTop: abstand('l') };

const flaecheStil: CSSProperties = {
  position: 'relative',
  height: `${HOEHE}px`,
  marginRight: `${SKALA_BREITE}px`,
};

const linieStil = (anteil: number): CSSProperties => ({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: `${anteil * 100}%`,
  height: '1px',
  backgroundColor: statistikFarbe('hilfslinie'),
});

const skalaStil: CSSProperties = {
  position: 'absolute',
  left: '100%',
  width: `${SKALA_BREITE}px`,
  top: 0,
  transform: 'translateY(-50%)',
  textAlign: 'right',
  ...textstufe('label'),
  lineHeight: 1,
  color: statistikFarbe('skala'),
};

const balkenReiheStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'flex-end',
  gap: '3px',
};

const spalteStil: CSSProperties = {
  position: 'relative',
  flex: '1 1 0',
  minWidth: 0,
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  alignItems: 'center',
};

const saeuleStil = (anteil: number, schmal: boolean): CSSProperties => ({
  width: schmal ? '70%' : '62%',
  height: `${anteil * 100}%`,
  display: 'flex',
  flexDirection: 'column-reverse',
  borderRadius: '4px 4px 0 0',
  overflow: 'hidden',
});

const grundlinieStil: CSSProperties = {
  width: '70%',
  height: `${GRUNDLINIE}px`,
  borderRadius: '2px',
  backgroundColor: statistikFarbe('balkenLeer'),
};

const achseStil: CSSProperties = {
  display: 'flex',
  gap: '3px',
  marginTop: abstand('s'),
  marginRight: `${SKALA_BREITE}px`,
};

const achsenTextStil: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  overflow: 'visible',
  ...textstufe('label'),
  textTransform: 'none',
  letterSpacing: 0,
  lineHeight: 1,
  color: statistikFarbe('achse'),
};

const legendeStil: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${abstand('xs')} ${abstand('l')}`,
  marginTop: abstand('m'),
  ...textstufe('meta'),
  color: statistikFarbe('legende'),
};

const legendeEintragStil: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: abstand('xs') };

const punktStil = (farbe: string): CSSProperties => ({
  display: 'inline-block',
  width: '10px',
  height: '10px',
  borderRadius: '3px',
  backgroundColor: farbe,
});

// Stil „Fensterplatz“ (REQ-201): Jeder Abschnitt mit Wert ist ein stehender Buchrücken auf einem Walnussbrett.
const REGAL_HOEHE = 196;
/** Platz über dem höchsten Buch für die Zahl. */
const REGAL_OBEN = 28;
/** Kleinste Höhe, damit auch wenige Seiten als Buch erkennbar sind. */
const RUECKEN_MIN = 8;
const rueckenStil = (anteil: number, schmal: boolean): CSSProperties => ({
  position: 'relative',
  flex: '0 0 auto',
  width: schmal ? '100%' : '62%',
  maxWidth: '36px',
  height: `${anteil * (REGAL_HOEHE - REGAL_OBEN)}px`,
  minHeight: `${RUECKEN_MIN}px`,
  display: 'flex',
  flexDirection: 'column-reverse',
  borderRadius: schmal ? '3px 3px 0 0' : '5px 5px 0 0',
  overflow: 'hidden',
});
/** Zierlinien und Lichtkante des Buchrückens. */
const zierStil = (schmal: boolean): CSSProperties => {
  const linie = `color-mix(in srgb, ${rubrikFarbe('hintergrund')} 70%, transparent)`;
  const quer = `linear-gradient(${linie}, ${linie})`;
  return {
    position: 'absolute',
    inset: 0,
    background: schmal
      ? `${quer} 0 7px / 100% 1.5px no-repeat, ${quer} 0 calc(100% - 8px) / 100% 1.5px no-repeat, ${rueckenLicht}`
      : `${quer} 0 9px / 100% 2px no-repeat, ${quer} 0 14px / 100% 2px no-repeat, ${quer} 0 calc(100% - 13px) / 100% 2px no-repeat, ${rueckenLicht}`,
  };
};
const rueckenZahlStil: CSSProperties = { flex: '0 0 auto', marginBottom: '4px', ...textstufe('meta'), fontWeight: 600, lineHeight: 1.2, color: rubrikFarbe('dunkelbraun') };

interface Props {
  balken: Balken[];
  kachel: Kachel;
}

/**
 * Balkendiagramm des Zeitraums: Wert der gewählten Kachel je Abschnitt, Hilfslinien mit Skala rechts (REQ-083).
 * „Seiten“: gestapelt „in Sessions“ (Primär) unten und „aus beendeten Büchern“ (Gold) darüber, Legende darunter
 * (REQ-084). „Bücher“: einfarbig Primär. Wert 0 = leere Grundlinie.
 * Im Stil „Fensterplatz“ Buchrücken auf einem Brett statt Balken, ohne Hilfslinien; Wert 0 = leerer Platz (REQ-201).
 * Im Stil „Elixier“ Lederrücken: unten violett „in Sessions“, darüber petrol „aus beendeten Büchern“ (REQ-207).
 */
export default function Diagramm({ balken, kachel }: Props) {
  const elixier = useElixier();
  const alsRegal = useFensterplatz() !== null || elixier;
  const werte = balken.map((b) => kachelWert(b, kachel));
  const linien = hilfslinien(Math.max(0, ...werte));
  const oben = alsRegal ? Math.max(1, ...werte) : linien[linien.length - 1];
  const schmal = balken.length > 12;
  const farben = elixier
    ? { sessions: elixierFarben.sessions, beendet: elixierFarben.beendet, buecher: elixierFarben.sessions }
    : { sessions: statistikFarbe('balkenSessions'), beendet: statistikFarbe('balkenBeendet'), buecher: statistikFarbe('balkenBuecher') };
  return (
    <div data-diagramm={kachel} style={rahmenStil}>
      <div data-diagramm-flaeche="" style={alsRegal ? { ...flaecheStil, height: `${REGAL_HOEHE}px`, marginRight: 0 } : flaecheStil}>
        {(alsRegal ? [] : linien)
          .filter((w) => w > 0)
          .map((w) => (
            <div key={w} data-hilfslinie={w} style={linieStil(w / oben)}>
              <span data-skala={w} style={skalaStil}>
                {w}
              </span>
            </div>
          ))}
        <div style={balkenReiheStil}>
          {balken.map((b, i) => {
            const wert = werte[i];
            const teile =
              kachel === 'seiten'
                ? [
                    { art: 'sessions', wert: b.inSessions, farbe: farben.sessions },
                    { art: 'beendet', wert: b.ausBeendeten, farbe: farben.beendet },
                  ]
                : [{ art: 'buecher', wert: b.buecher, farbe: farben.buecher }];
            return (
              <div key={i} data-balken={i} data-wert={wert} data-beschriftung={b.beschriftung} style={spalteStil}>
                {alsRegal && wert > 0 && !schmal ? (
                  <span data-ruecken-zahl="" style={rueckenZahlStil}>
                    {wert}
                  </span>
                ) : null}
                {wert > 0 ? (
                  <div data-saeule="" {...(alsRegal ? { 'data-buchruecken': '' } : {})} style={alsRegal ? rueckenStil(wert / oben, schmal) : saeuleStil(wert / oben, schmal)}>
                    {teile
                      .filter((t) => t.wert > 0)
                      .map((t) => (
                        <div
                          key={t.art}
                          data-balken-teil={t.art}
                          data-wert={t.wert}
                          style={{ flex: `0 0 ${(t.wert / wert) * 100}%`, ...(elixier ? {} : { backgroundColor: alsRegal ? rueckenFarbe(t.farbe, i) : t.farbe }) }}
                        />
                      ))}
                    {elixier ? <Lederruecken anteilUnten={kachel === 'seiten' ? b.inSessions / wert : 1} schmal={schmal} /> : alsRegal ? <span aria-hidden="true" style={zierStil(schmal)} /> : null}
                  </div>
                ) : alsRegal ? null : (
                  <div data-grundlinie="" style={grundlinieStil} />
                )}
              </div>
            );
          })}
        </div>
      </div>
      {alsRegal ? (
        <div data-diagramm-brett="">
          <Brett hoehe={12} />
        </div>
      ) : null}
      <div data-achse="" style={alsRegal ? { ...achseStil, marginRight: 0 } : achseStil}>
        {balken.map((b, i) => (
          <span key={i} data-achse-text={i} style={achsenTextStil}>
            {b.beschriftung}
          </span>
        ))}
      </div>
      {kachel === 'seiten' ? (
        <div data-legende="" style={legendeStil}>
          <span data-legende-eintrag="sessions" style={legendeEintragStil}>
            <span data-legende-farbe="sessions" style={punktStil(farben.sessions)} />
            in Sessions
          </span>
          <span data-legende-eintrag="beendet" style={legendeEintragStil}>
            <span data-legende-farbe="beendet" style={punktStil(farben.beendet)} />
            aus beendeten Büchern
          </span>
        </div>
      ) : null}
    </div>
  );
}
