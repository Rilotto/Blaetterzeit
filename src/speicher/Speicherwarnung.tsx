import { useEffect, useState, type CSSProperties } from 'react';
import { Linie } from '@/bibliothek/Symbole';
import { sichernStil } from '@/buchdetails/BlattUnten';
import { symbolFlaecheStil } from '@/buecher/BuchfilterAnzeige';
import { abstand, bildschirmrand, kartenSchatten, speicherwarnungFarbe, stilRolle, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';

// Speicherwarnung (REQ-189), nach KONZEPT-018-7-ergebnis-warnung.png, Ansicht 6.

const flaecheStil: CSSProperties = {
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  display: 'flex',
  // Einzige Ausnahme von der Silbentrennung (REQ-111).
  hyphens: 'none',
  WebkitHyphens: 'none',
};

const inhaltStil: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: '460px',
  // Mittig; auf kleinen Bildschirmen scrollt der Inhalt, ohne oben abgeschnitten zu werden.
  margin: 'auto',
  padding: `${abstand('xl')} ${bildschirmrand}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
};

const ueberschriftStil: CSSProperties = {
  margin: `${abstand('xl')} 0 0`,
  ...ueberschrift('seite'),
  fontWeight: 700,
  lineHeight: 1.25,
  textWrap: 'balance',
  color: speicherwarnungFarbe('ueberschrift'),
};

const textStil: CSSProperties = {
  margin: `${abstand('l')} 0 0`,
  ...textstufe('text'),
  textWrap: 'balance',
  color: speicherwarnungFarbe('text'),
};

const karteStil: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  marginTop: abstand('xl'),
  padding: abstand('l'),
  borderRadius: '18px',
  boxShadow: kartenSchatten,
  backgroundColor: speicherwarnungFarbe('karteFlaeche'),
  ...textstufe('text'),
  textAlign: 'left',
  color: speicherwarnungFarbe('text'),
};

/** Ab dieser Dauer des Öffnens erscheint der Hinweis. */
const HINWEIS_NACH_MS = 2000;

/** Solange der Speicher öffnet: zunächst nur der Hintergrund, bei langem Öffnen (z. B. Migration) ein Hinweis. */
export function Speicherhinweis() {
  const [sichtbar, setSichtbar] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSichtbar(true), HINWEIS_NACH_MS);
    return () => clearTimeout(t);
  }, []);
  if (!sichtbar) return null;
  return (
    <main data-sicherer-bereich="" style={flaecheStil}>
      <div style={inhaltStil}>
        <p data-speicher-laedt="" role="status" style={{ ...textStil, margin: 0 }}>
          Einen Moment, deine Bücher werden vorbereitet …
        </p>
      </div>
    </main>
  );
}

/** Bildschirmfüllende Warnung statt der App, solange sich die Datenbank nicht öffnen lässt. */
export default function Speicherwarnung({ laeuft, onErneut }: { laeuft: boolean; onErneut: () => void }) {
  return (
    <main data-speicherwarnung="" data-sicherer-bereich="" style={flaecheStil}>
      <div style={inhaltStil}>
        <div style={{ ...symbolFlaecheStil(88), backgroundColor: speicherwarnungFarbe('symbolFlaeche'), color: speicherwarnungFarbe('symbol') }}>
          <Linie name="buchAusruf" groesse={44} />
        </div>
        <div role="alert">
          <h1 {...ueberschriftAttr} {...stilRolle('seitentitel')} style={ueberschriftStil}>
            Deine Bücher konnten nicht geladen werden
          </h1>
          <p style={textStil}>An deinen gespeicherten Daten wurde nichts geändert.</p>
        </div>
        <button
          type="button"
          data-speicher-erneut=""
          disabled={laeuft}
          onClick={onErneut}
          style={{ ...sichernStil, height: '46px', margin: `${abstand('xl')} 0 0`, ...(laeuft ? { opacity: 0.5, cursor: 'default' } : {}) }}
        >
          Erneut versuchen
        </button>
        <div {...stilRolle('karte')} style={karteStil}>
          <strong style={{ display: 'block', color: speicherwarnungFarbe('karteTitel') }}>Hilft das nicht?</strong>
          {' Starte dein Handy neu und öffne die App noch einmal. '}
          <strong>Bitte die App nicht deinstallieren</strong>, sonst gehen deine Daten verloren.
        </div>
      </div>
    </main>
  );
}
