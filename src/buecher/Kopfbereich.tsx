import type { CSSProperties } from 'react';
import iconPlus from '@/assets/icons/icon-plus.png';
import iconRegler from '@/assets/icons/icon-regler.png';
import iconX from '@/assets/icons/icon-x.png';
import Icon from '@/components/Icon';
import { buecherFarbe, pillenhoehePx, navIconPx, abstand, stilRolle, ueberschrift, ueberschriftAttr } from '@/theme';
import { seitenRand } from './layout';
import PlusMenue from './PlusMenue';

// Kopfbereich der Seite „Bücher“ (REQ-005). Maße nach Referenzbild:
// Überschrift ≈ 28–32 dp, Schaltflächen ≈ 40 dp, Abstand ≈ 11 dp.
const SCHALTFLAECHE = pillenhoehePx;
// Icon-Größe wie in der Hauptnavigation, damit die Strichstärke gleich wirkt.
const ICON = navIconPx;

const kopfStil: CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: abstand('l'),
  padding: `${abstand('l')} ${seitenRand}px 0`,
};

const ueberschriftStil: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  margin: 0,
  ...ueberschrift('seite'),
  fontWeight: 700,
  lineHeight: 1.2,
  color: buecherFarbe('ueberschrift'),
};

const schaltflaechenStil: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  gap: abstand('m'),
};

const rundStil: CSSProperties = {
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: `${SCHALTFLAECHE}px`,
  height: `${SCHALTFLAECHE}px`,
  margin: 0,
  padding: 0,
  borderRadius: '50%',
  cursor: 'pointer',
  // Kein sichtbarer Antipp-Effekt (REQ-005: kein aktiver Zustand).
  WebkitTapHighlightColor: 'transparent',
};

const filterStil: CSSProperties = {
  ...rundStil,
  border: `2px solid ${buecherFarbe('filterschaltflaecheVordergrund')}`,
  backgroundColor: buecherFarbe('filterschaltflaecheHintergrund'),
};

const plusStil = (menueOffen: boolean): CSSProperties => ({
  ...rundStil,
  border: 'none',
  backgroundColor: buecherFarbe('plusschaltflaecheHintergrund'),
  // Bei geöffnetem Menü liegt das „ד über der Abdunklung (REQ-029, AK-8).
  ...(menueOffen ? { position: 'relative', zIndex: 12 } : {}),
});

// Menü direkt unter den Schaltflächen, rechtsbündig (Referenzbild): 16 px Kopfabstand + 40 px + 8 px.
const MENUE_OBEN = 16 + SCHALTFLAECHE + 8;

interface Props {
  /** Ob das Menü „Buch hinzufügen“ geöffnet ist (REQ-029). */
  menueOffen?: boolean;
  /** Plus-Schaltfläche bzw. „ד angetippt. */
  onPlus?: () => void;
  /** Option „Online suchen“ gewählt (REQ-116). */
  onOnlineSuche?: () => void;
  /** Option „Barcode scannen“ gewählt (REQ-061). */
  onBarcode?: () => void;
  /** Option „Von Hand eintragen“ gewählt. */
  onVonHand?: () => void;
  /** Tippen außerhalb des Menüs. */
  onMenueSchliessen?: () => void;
  /** Filter-/Einstellungen-Schaltfläche angetippt: Blatt „„Für dich“ anpassen“ (REQ-114, REQ-005 AK-10). */
  onFilter?: () => void;
}

/**
 * Überschrift „Deine Bücher“ mit Filter-/Einstellungen- und Plus-Schaltfläche (REQ-005).
 * Die Filter-/Einstellungen-Schaltfläche öffnet das Blatt „„Für dich“ anpassen“ (REQ-114), ohne aktiven
 * Zustand (REQ-005 AK-10); die Plus-Schaltfläche öffnet das
 * Menü „Buch hinzufügen“ und zeigt „ד, solange es offen ist (REQ-029).
 */
export default function Kopfbereich({ menueOffen = false, onPlus, onOnlineSuche, onBarcode, onVonHand, onMenueSchliessen, onFilter }: Props) {
  return (
    <header style={kopfStil}>
      <h1 {...ueberschriftAttr} {...stilRolle('seitentitel')} style={ueberschriftStil}>Deine Bücher</h1>
      <div style={schaltflaechenStil}>
        <button type="button" aria-label="Filter und Einstellungen" onClick={onFilter} style={filterStil}>
          <Icon
            datei="icon-regler.png"
            url={iconRegler}
            farbe={buecherFarbe('filterschaltflaecheVordergrund')}
            groesse={ICON}
          />
        </button>
        <button
          type="button"
          aria-label={menueOffen ? 'Menü schließen' : 'Buch hinzufügen'}
          onClick={onPlus}
          style={plusStil(menueOffen)}
        >
          {menueOffen ? (
            <Icon datei="icon-x.png" url={iconX} farbe={buecherFarbe('plusschaltflaecheVordergrund')} groesse={ICON} />
          ) : (
            <Icon datei="icon-plus.png" url={iconPlus} farbe={buecherFarbe('plusschaltflaecheVordergrund')} groesse={ICON} />
          )}
        </button>
      </div>
      {menueOffen ? (
        <PlusMenue
          oben={MENUE_OBEN}
          rechts={seitenRand}
          onOnline={() => onOnlineSuche?.()}
          onBarcode={() => onBarcode?.()}
          onVonHand={() => onVonHand?.()}
          onSchliessen={() => onMenueSchliessen?.()}
        />
      ) : null}
    </header>
  );
}
