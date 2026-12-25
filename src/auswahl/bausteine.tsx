import type { CSSProperties, ReactNode } from 'react';
import iconLupe from '@/assets/icons/icon-lupe.png';
import iconX from '@/assets/icons/icon-x.png';
import { Linie } from '@/bibliothek/Symbole';
import { sichernStil } from '@/buchdetails/BlattUnten';
import Icon from '@/components/Icon';
import Symbolbild from '@/components/Symbolbild';
import { NAME_MAX, sortiertAZ, type Katalog, type KatalogAbschnitt } from '@/domain/katalog';
import { abstand, auswahlFarbe, buchfilterFarbe, stilRolle, textstufe } from '@/theme';

// Bausteine der Fenster für Genres, Tropes und Inhaltswarnungen (REQ-170 bis REQ-174), nach KONZEPT-018-3-*.png.

const knopfBasis: CSSProperties = {
  margin: 0,
  fontFamily: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

export const pillenStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: abstand('s'), marginTop: abstand('s') };

const pilleStil = (an: boolean, gesperrt: boolean, ausschluss = false): CSSProperties => ({
  ...knopfBasis,
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  gap: abstand('s'),
  maxWidth: '100%',
  minHeight: '34px',
  padding: `${abstand('xs')} 13px`,
  borderRadius: '17px',
  border: `1.5px solid ${auswahlFarbe(an ? 'pilleGewaehltFlaeche' : 'pilleRahmen')}`,
  backgroundColor: auswahlFarbe(an ? 'pilleGewaehltFlaeche' : 'pilleFlaeche'),
  color: auswahlFarbe(an ? 'pilleGewaehltSchrift' : 'pilleSchrift'),
  ...textstufe('text'),
  fontWeight: 600,
  lineHeight: 1.2,
  textAlign: 'left',
  ...(gesperrt ? { opacity: 0.45, cursor: 'default' } : {}),
  ...(an && ausschluss
    ? {
        border: `1.5px solid ${buchfilterFarbe('ausschluss')}`,
        backgroundColor: auswahlFarbe('pilleFlaeche'),
        color: buchfilterFarbe('ausschluss'),
        textDecoration: 'line-through',
      }
    : {}),
});

/** Umschaltbare Pille: gewählt vollfarbig, im Stil „Feuilleton“ wie ein aktiver Reiter (REQ-071 F4). */
export function Pille({
  an,
  gesperrt = false,
  ausschluss = false,
  attribute,
  onAntippen,
  children,
}: {
  an: boolean;
  /** Nicht wählbar, weil die Obergrenze erreicht ist. */
  gesperrt?: boolean;
  /** Gewählt heißt ausgeschlossen: durchgestrichen statt vollfarbig (Buchfilter, REQ-187). */
  ausschluss?: boolean;
  attribute: Record<`data-${string}`, string>;
  onAntippen: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      {...attribute}
      {...stilRolle('reiter')}
      aria-pressed={an}
      aria-disabled={gesperrt || undefined}
      onClick={gesperrt ? undefined : onAntippen}
      style={pilleStil(an, gesperrt, ausschluss)}
    >
      {children}
    </button>
  );
}

interface EintragPillenProps {
  namen: readonly string[];
  gewaehlt: ReadonlySet<string>;
  /** Weitere Einträge lassen sich nicht wählen (Obergrenze). */
  voll?: boolean;
  /** Gewählte Pillen mit Stern (Fenster „Favoriten auswählen“). */
  mitStern?: boolean;
  onAntippen: (name: string) => void;
}

export function EintragPillen({ namen, gewaehlt, voll = false, mitStern = false, onAntippen }: EintragPillenProps) {
  if (namen.length === 0) return null;
  return (
    <div style={pillenStil}>
      {namen.map((n) => {
        const an = gewaehlt.has(n);
        return (
          <Pille key={n} an={an} gesperrt={voll && !an} attribute={{ 'data-auswahl-pille': n }} onAntippen={() => onAntippen(n)}>
            {mitStern && an ? <Symbolbild name="stern" farbe="currentColor" groesse={16} /> : null}
            {n}
          </Pille>
        );
      })}
    </div>
  );
}

/** Einträge eines Abschnitts in der angezeigten Reihenfolge. */
export const angezeigt = (k: Katalog, a: KatalogAbschnitt): string[] => (k.az ? sortiertAZ(a.eintraege) : a.eintraege);

export const ueberschriftStil: CSSProperties = {
  margin: 0,
  ...textstufe('label'),
  fontWeight: 700,
  lineHeight: 1.3,
  color: auswahlFarbe('ueberschrift'),
};

export const kopfzeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: abstand('l'),
  minHeight: '28px',
};

/** Textknopf in „Primär“ („Auswählen“, „Bearbeiten“). */
export const textKnopfStil: CSSProperties = {
  ...knopfBasis,
  padding: 0,
  border: 'none',
  background: 'none',
  ...textstufe('text'),
  fontWeight: 600,
  color: auswahlFarbe('aktion'),
};

/** Überschrift eines aufklappbaren Abschnitts: eingeklappt mit Anzahl, aufgeklappt ohne (REQ-170). */
export function AbschnittKnopf({ name, anzahl, offen, onUmschalten }: { name: string; anzahl: number; offen: boolean; onUmschalten: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={offen}
      onClick={onUmschalten}
      style={{
        ...knopfBasis,
        ...ueberschriftStil,
        display: 'flex',
        alignItems: 'center',
        gap: abstand('m'),
        minWidth: 0,
        minHeight: '40px',
        padding: 0,
        border: 'none',
        background: 'none',
        textAlign: 'left',
      }}
    >
      <span>{offen ? name : `${name} · ${anzahl}`}</span>
      <Linie name="chev" groesse={16} stil={{ strokeWidth: 2.2, ...(offen ? { transform: 'rotate(180deg)' } : {}) }} />
    </button>
  );
}

export const feldRahmenStil: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '46px',
  borderRadius: '23px',
  border: `1.5px solid ${auswahlFarbe('feldRahmen')}`,
  backgroundColor: auswahlFarbe('feldFlaeche'),
};

export const eingabeStil: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 'none',
  outline: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  color: auswahlFarbe('feldSchrift'),
  '--bz-platzhalterfarbe': auswahlFarbe('feldPlatzhalter'),
} as CSSProperties;

/** Ohne führende Leerzeichen und höchstens 40 Zeichen, damit daraus kein zu langer Name entsteht (REQ-171). */
export const eingabeBegrenzen = (text: string): string => [...text.trimStart()].slice(0, NAME_MAX).join('');

export function Suchfeld({ beschriftung, wert, onWert }: { beschriftung: string; wert: string; onWert: (w: string) => void }) {
  return (
    <div style={{ ...feldRahmenStil, display: 'flex', alignItems: 'center', gap: abstand('m'), padding: `0 ${abstand('l')}` }}>
      <Icon datei="icon-lupe.png" url={iconLupe} farbe={auswahlFarbe('feldIcon')} groesse={18} />
      <input
        type="text"
        data-bz-eingabe=""
        data-auswahl-suche=""
        autoComplete="off"
        enterKeyHint="done"
        aria-label={beschriftung}
        placeholder={beschriftung}
        value={wert}
        onChange={(e) => onWert(eingabeBegrenzen(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        style={{ ...eingabeStil, height: '43px' }}
      />
      {wert ? (
        <button type="button" aria-label="Suche leeren" onClick={() => onWert('')} style={{ ...knopfBasis, padding: abstand('xs'), border: 'none', background: 'none' }}>
          <Icon datei="icon-x.png" url={iconX} farbe={auswahlFarbe('feldIcon')} groesse={12} />
        </button>
      ) : null}
    </div>
  );
}

/** Breite Schaltfläche im Aussehen des Suchfelds („Nichts, wovor zu warnen ist“, REQ-174). */
export const breiteFlaecheStil = (an: boolean): CSSProperties => ({
  ...knopfBasis,
  ...feldRahmenStil,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('m'),
  padding: `${abstand('xs')} ${abstand('l')}`,
  ...textstufe('text'),
  fontWeight: 600,
  lineHeight: 1.3,
  color: auswahlFarbe(an ? 'pilleGewaehltSchrift' : 'pilleSchrift'),
  border: `1.5px solid ${auswahlFarbe(an ? 'pilleGewaehltFlaeche' : 'feldRahmen')}`,
  backgroundColor: auswahlFarbe(an ? 'pilleGewaehltFlaeche' : 'feldFlaeche'),
});

/** Gestrichelte Pille „+ Neuer Abschnitt“. */
export const neuPilleStil: CSSProperties = {
  ...pilleStil(false, false),
  border: `1.5px dashed ${auswahlFarbe('neuRahmen')}`,
  background: 'none',
  color: auswahlFarbe('neuSchrift'),
};

/** Fester Fuß eines Blattes: optional Zähler, darunter der Hauptknopf, blass und wirkungslos, solange er gesperrt ist. */
export function Fuss({ zaehler, knopf, gesperrt, onAntippen }: { zaehler?: string; knopf: string; gesperrt: boolean; onAntippen: () => void }) {
  return (
    <>
      {zaehler !== undefined ? (
        <p data-auswahl-zaehler="" aria-live="polite" style={{ margin: `${abstand('s')} 0 0`, ...textstufe('text'), lineHeight: 1.3, color: auswahlFarbe('zaehler') }}>
          {zaehler}
        </p>
      ) : null}
      <button
        type="button"
        disabled={gesperrt}
        onClick={onAntippen}
        style={{ ...sichernStil, height: '46px', margin: `${abstand('m')} 0 ${abstand('xs')}`, ...(gesperrt ? { opacity: 0.5, cursor: 'default' } : {}) }}
      >
        {knopf}
      </button>
    </>
  );
}
