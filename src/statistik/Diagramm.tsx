import type { CSSProperties } from 'react';
import { hilfslinien, kachelWert, type Balken, type Kachel } from '@/domain/statistik';
import { useFensterplatz } from '@/design/designwahl';
import { Gestirn, Himmelsbaender, Sterne, Wolke } from '@/fensterplatz/Himmel';
import { abstand, statistikFarbe, szenenFarbe, textstufe } from '@/theme';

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

// Stil „Fensterplatz“ (REQ-201): Balken als Häuser einer Stadt vor dem Himmel der Tageszeit.
/** Platz über dem höchsten Haus für Dach und Zahl. */
const STADT_OBEN = 74;
const stadtStil: CSSProperties = {
  position: 'relative',
  boxSizing: 'border-box',
  marginTop: abstand('m'),
  padding: `${STADT_OBEN}px 12px 0`,
  overflow: 'hidden',
  borderRadius: '96px 96px 0 0',
  border: `5px solid ${szenenFarbe('rahmenkante')}`,
  borderBottom: 'none',
  boxShadow: `inset 0 0 0 5px ${szenenFarbe('rahmen')}`,
};
const bankStil: CSSProperties = { height: '12px', boxSizing: 'border-box', borderTop: `3px solid ${szenenFarbe('holzkante')}`, backgroundColor: szenenFarbe('holz') };
const dachStil = (schmal: boolean): CSSProperties => ({
  flex: '0 0 auto',
  width: schmal ? '96%' : '84%',
  height: schmal ? '7px' : '15px',
  backgroundColor: szenenFarbe('dunkel'),
  clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
});
const hauszahlStil: CSSProperties = {
  flex: '0 0 auto',
  marginBottom: '2px',
  ...textstufe('meta'),
  fontWeight: 600,
  lineHeight: 1.2,
  color: szenenFarbe('hauszahl'),
};
/** Fensterreihen eines Hauses als Maske: je Stockwerk zwei Bogenfenster. */
const FENSTER_MASKE = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 19'><path d='M8 18v-6a4.500 4.500 0 0 1 9 0v6zM23 18v-6a4.500 4.500 0 0 1 9 0v6z'/></svg>")}")`;
const fensterreihenStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  opacity: 0.7,
  backgroundColor: szenenFarbe('dunkel'),
  maskImage: FENSTER_MASKE,
  maskSize: '100% auto',
  maskRepeat: 'repeat-y',
  WebkitMaskImage: FENSTER_MASKE,
  WebkitMaskSize: '100% auto',
  WebkitMaskRepeat: 'repeat-y',
};
const wieseStil: CSSProperties = { width: '80%', height: '8px', borderRadius: '50% 50% 0 0 / 100% 100% 0 0', backgroundColor: szenenFarbe('huegel3') };

interface Props {
  balken: Balken[];
  kachel: Kachel;
}

/**
 * Balkendiagramm des Zeitraums: Wert der gewählten Kachel je Abschnitt, Hilfslinien mit Skala rechts (REQ-083).
 * „Seiten“: gestapelt „in Sessions“ (Primär) unten und „aus beendeten Büchern“ (Gold) darüber, Legende darunter
 * (REQ-084). „Bücher“: einfarbig Primär. Wert 0 = leere Grundlinie.
 */
export default function Diagramm({ balken, kachel }: Props) {
  const zeit = useFensterplatz();
  const werte = balken.map((b) => kachelWert(b, kachel));
  const linien = hilfslinien(Math.max(0, ...werte));
  const oben = linien[linien.length - 1];
  const schmal = balken.length > 12;
  const farben = zeit
    ? { sessions: szenenFarbe('haus'), beendet: szenenFarbe('hausoben'), buecher: szenenFarbe('haus') }
    : { sessions: statistikFarbe('balkenSessions'), beendet: statistikFarbe('balkenBeendet'), buecher: statistikFarbe('balkenBuecher') };
  const flaeche: CSSProperties = zeit ? { ...flaecheStil, marginRight: 0 } : flaecheStil;
  const saeulen = (
      <div data-diagramm-flaeche="" style={flaeche}>
        {(zeit ? [] : linien)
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
                {zeit && wert > 0 ? (
                  <>
                    {schmal ? null : (
                      <span data-hauszahl="" style={hauszahlStil}>
                        {wert}
                      </span>
                    )}
                    <span data-dach="" style={dachStil(schmal)} />
                  </>
                ) : null}
                {wert > 0 ? (
                  <div data-saeule="" style={zeit ? { ...saeuleStil(wert / oben, schmal), position: 'relative', flex: '0 0 auto', minHeight: '10px', borderRadius: 0 } : saeuleStil(wert / oben, schmal)}>
                    {teile
                      .filter((t) => t.wert > 0)
                      .map((t) => (
                        <div
                          key={t.art}
                          data-balken-teil={t.art}
                          data-wert={t.wert}
                          style={{ flex: `0 0 ${(t.wert / wert) * 100}%`, backgroundColor: t.farbe }}
                        />
                      ))}
                    {zeit && !schmal ? <span style={fensterreihenStil} /> : null}
                  </div>
                ) : (
                  <div data-grundlinie="" style={zeit ? wieseStil : grundlinieStil} />
                )}
              </div>
            );
          })}
        </div>
      </div>
  );
  return (
    <div data-diagramm={kachel} style={rahmenStil}>
      {zeit ? (
        <div data-stadt={zeit}>
          <div style={{ padding: '0 6px' }}>
            <div style={stadtStil}>
              <svg aria-hidden="true" viewBox="0 0 340 230" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                <Himmelsbaender b={340} h={230} kanten={[74, 128, 176]} />
                <Sterne b={340} h={230} />
                <Wolke x={44} y={62} s={0.8} />
                <Wolke x={150} y={34} s={0.6} />
                <Gestirn x={zeit === 'morgen' ? 52 : 268} y={zeit === 'morgen' ? 178 : 48} r={17} zeit={zeit} />
              </svg>
              {saeulen}
            </div>
          </div>
          <div style={bankStil} />
        </div>
      ) : (
        saeulen
      )}
      <div data-achse="" style={zeit ? { ...achseStil, marginRight: 0, padding: '0 23px' } : achseStil}>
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
