import { useState, type CSSProperties } from 'react';
import { Linie } from '@/bibliothek/Symbole';
import type { Buch } from '@/domain/buch';
import { buchtextNormal } from '@/domain/buchtext';
import { abstand, notizbuchFarbe, pillenhoehe, stilRolle, textstufe, ueberschriftAttr, zeilenabstand } from '@/theme';
import BlattUnten, { blattEingabeStil, sichernStil } from '../BlattUnten';
import { RAND } from '../masse';
import { gestricheltStil, karteDetails, ueberschriftStil } from './DetailsBereich';
import { abschnittKopfStil } from './rezension';

export type Buchtextfeld = 'worumGehtEs' | 'klappentext';
export type Buchtexte = Pick<Buch, Buchtextfeld>;

const ABSCHNITTE: Record<Buchtextfeld, { id: string; titel: string; leer: string }> = {
  worumGehtEs: { id: 'worum', titel: 'Worum geht es?', leer: '+ Text hinzufügen' },
  klappentext: { id: 'klappentext', titel: 'Klappentext', leer: '+ Klappentext hinzufügen' },
};

const kopfKnopfStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  minHeight: pillenhoehe,
  // Gleicher Abstand wie bei „Zitate“ trotz der höheren Tippfläche.
  margin: `calc(-1 * ${abstand('xs')}) 0`,
  padding: 0,
  border: 'none',
  background: 'none',
  font: 'inherit',
  letterSpacing: 'inherit',
  textTransform: 'inherit',
  textAlign: 'left',
  color: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const textStil: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  margin: 0,
  padding: `${abstand('l')} 0`,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 400,
  lineHeight: zeilenabstand,
  textAlign: 'left',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'break-word',
  color: notizbuchFarbe('buchtext'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const feldStil: CSSProperties = {
  ...blattEingabeStil,
  height: '46vh',
  minHeight: '112px',
  marginTop: abstand('m'),
  padding: abstand('m'),
  lineHeight: zeilenabstand,
  textAlign: 'left',
  resize: 'vertical',
};

function BlattBuchtext({ titel, start, onSichern, onSchliessen }: { titel: string; start: string; onSichern: (text: string) => void; onSchliessen: () => void }) {
  const [text, setText] = useState(start);
  return (
    <BlattUnten titel={titel} onSchliessen={onSchliessen} ziehbar>
      <textarea aria-label={titel} data-buchtext-feld="" value={text} onChange={(e) => setText(e.target.value)} style={feldStil} />
      <button type="button" data-blatt-sichern="buchtext" onClick={() => onSichern(text)} style={sichernStil}>
        Sichern
      </button>
    </BlattUnten>
  );
}

/**
 * Aufklappbarer Abschnitt „Worum geht es?“ bzw. „Klappentext“ im Notizbuch (REQ-176), beim Öffnen eingeklappt. Text als
 * Karte, ohne Text die gestrichelte Pille; beides öffnet das Blatt zum Ändern.
 */
export default function Buchtext({ feld, text, onSichern }: { feld: Buchtextfeld; text?: string; onSichern: (feld: Buchtextfeld, text: string | undefined) => void }) {
  const { id, titel, leer } = ABSCHNITTE[feld];
  const [offen, setOffen] = useState(false);
  const [blatt, setBlatt] = useState(false);
  return (
    <section aria-label={titel} data-notizbuch-abschnitt={id}>
      <div style={abschnittKopfStil}>
        <h2 data-abschnitt-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
          <button type="button" aria-expanded={offen} onClick={() => setOffen((o) => !o)} style={kopfKnopfStil}>
            {titel}
            <Linie name="chev" groesse={16} stil={{ strokeWidth: 2.2, ...(offen ? { transform: 'rotate(180deg)' } : {}) }} />
          </button>
        </h2>
      </div>
      {!offen ? null : text ? (
        <div {...stilRolle('karte')} style={{ ...karteDetails, margin: `0 ${RAND}px`, padding: `0 ${abstand('l')}` }}>
          <button type="button" data-buchtext={id} onClick={() => setBlatt(true)} style={textStil}>
            {text}
          </button>
        </div>
      ) : (
        <div style={{ margin: `0 ${RAND}px` }}>
          <button type="button" data-pille-gestrichelt="" data-buchtext-hinzufuegen={id} onClick={() => setBlatt(true)} style={gestricheltStil}>
            {leer}
          </button>
        </div>
      )}
      {blatt ? (
        <BlattBuchtext
          titel={titel}
          start={text ?? ''}
          onSichern={(t) => {
            setBlatt(false);
            onSichern(feld, buchtextNormal(t));
          }}
          onSchliessen={() => setBlatt(false)}
        />
      ) : null}
    </section>
  );
}
