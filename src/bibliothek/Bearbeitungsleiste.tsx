import type { CSSProperties, ReactNode } from 'react';
import iconLupe from '@/assets/icons/icon-lupe.png';
import Icon from '@/components/Icon';
import type { Lieblingsplaetze } from '@/domain/buchfarbe';
import type { Lage } from '@/domain/regal';
import { THALIA_TEXT } from '@/domain/thalia';
import { abstand, bibliothekFarbe, bibliothekFesteFarbe, seitenmusterFarbe, schrift, schriftgroesse, textstufe } from '@/theme';
import { SchliessenIcon, karteStil, navBeschriftungStil, navKnopfStil, pilleStil, primaerPilleStil, schliessenKnopfStil, sekundaerMarkeStil } from './bausteine';
import Farbwaehler from './Farbwaehler';
import Lineal from './Lineal';
import type { LinealAchse, MassFeld, StapelModus } from './logik';
import { Ceo, Linie } from './Symbole';

// Bearbeitungsleiste (REQ-138, REQ-141 bis REQ-143): „Sichern“ und „✕“, Pille „Buch | Stapel“ mit ↑ ↓, Reiter
// „Maße“ (Lineal), „Lage“, „Farbe“ (Buchfarbe, REQ-163), „Foto“ („Bei Thalia ansehen“, REQ-161), „Mehr“ (Fixieren,
// Entfernen). Seit 0.17.2 zeigt kein Reiter mehr den Platzhalter „später“.

export type LeistenReiter = 'masse' | 'lage' | 'farbe' | 'foto' | 'mehr';

export const LAGE_TEXTE: readonly { lage: Lage; text: string; w: number; h: number }[] = [
  { lage: 'cover', text: 'Cover vorn', w: 14, h: 20 },
  { lage: 'ruecken', text: 'Rücken vorn', w: 6, h: 22 },
  { lage: 'schnitt', text: 'Schnitt vorn', w: 6, h: 22 },
  { lage: 'liegend', text: 'Liegend', w: 24, h: 6 },
];

export const ENTFERNEN_TEXT = 'Aus der Bibliothek entfernen';
export const FIXIEREN_TEXT = 'An seinem Platz fixieren';
export const FIXIERUNG_LOESEN_TEXT = 'Fixierung lösen';

interface Props {
  titel: string;
  lage: Lage;
  reiter: LeistenReiter;
  onReiter: (r: LeistenReiter) => void;
  onLage: (l: Lage) => void;
  onEntfernen: () => void;
  onSichern: () => void;
  onVerwerfen: () => void;
  /** „Sichern“ nicht bedienbar (Maße passen nicht, REQ-142). */
  sichernGesperrt?: boolean;
  fixiert?: boolean;
  onFixieren?: () => void;
  /** Nur bei Büchern in einem Stapel (REQ-141). */
  stapel?: { modus: StapelModus; kannHoch: boolean; kannRunter: boolean } | null;
  onStapelModus?: (m: StapelModus) => void;
  onStapelHoch?: () => void;
  onStapelRunter?: () => void;
  lineal?: { achse: LinealAchse; feld: MassFeld; wertCm: number; passtNicht: boolean };
  onAchse?: (a: LinealAchse) => void;
  onMass?: (cm: number) => void;
  /** Reiter „Farbe“ (REQ-163): aktuelle Farbe des ausgewählten Buches, „Standard“ und Lieblingsplätze. */
  farbe?: { hex: string; standard: boolean; plaetze: Lieblingsplaetze };
  onFarbe?: (hex: string) => void;
  onFarbeStandard?: () => void;
  onPlatzTippen?: (i: number) => void;
  onPlatzHalten?: (i: number) => void;
  /** Reiter „Foto“: „Bei Thalia ansehen“ für das ausgewählte Buch (REQ-161). */
  onThalia?: () => void;
}

/** Leisten und Fenster des Editors als Karte wie auf der Startseite (REQ-154). */
export const panelStil: CSSProperties = {
  ...karteStil,
  marginBottom: abstand('s'),
};

/** Auswahl-Kachel (Lage): aktiv in der Sekundär-Fläche wie das aktive Werkzeug (REQ-154). */
const knopf = (an: boolean): CSSProperties => ({
  border: 0,
  borderRadius: 14,
  padding: `${abstand('s')} 2px`,
  background: an ? bibliothekFarbe('werkzeugAktiv') : 'transparent',
  color: bibliothekFarbe('leisteText'),
  font: 'inherit',
  ...textstufe('meta'),
  lineHeight: 1.2,
  cursor: 'pointer',
});

/** Pillen wie die Filterpillen der Seite „Bücher“ (REQ-154, AK-5). */
export const pille = pilleStil;

const pfeil = (bedienbar: boolean): CSSProperties => ({
  width: 36,
  height: 36,
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  border: `1.5px solid ${bibliothekFarbe('pilleRahmen')}`,
  background: bibliothekFarbe('knopfFlaeche'),
  color: bibliothekFarbe('knopfSchrift'),
  opacity: bedienbar ? 1 : 0.35,
  cursor: bedienbar ? 'pointer' : 'default',
  padding: 0,
});

const REITER: readonly { id: LeistenReiter; text: string; icon: ReactNode }[] = [
  { id: 'masse', text: 'Maße', icon: <Linie name="lineal" groesse={20} /> },
  { id: 'lage', text: 'Lage', icon: <Linie name="lage" groesse={20} /> },
  { id: 'farbe', text: 'Farbe', icon: <Linie name="palette" groesse={20} /> },
  { id: 'foto', text: 'Foto', icon: <Ceo name="kamera" farbe="currentColor" groesse={20} /> },
  { id: 'mehr', text: 'Mehr', icon: <Ceo name="mehr" farbe="currentColor" groesse={20} /> },
];

export default function Bearbeitungsleiste(p: Props) {
  let inhalt: ReactNode;
  if (p.reiter === 'lage') {
    inhalt = (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
        {LAGE_TEXTE.map((l) => (
          <button key={l.lage} type="button" data-lage={l.lage} aria-pressed={p.lage === l.lage} onClick={() => p.onLage(l.lage)} style={knopf(p.lage === l.lage)}>
            <i
              aria-hidden="true"
              style={{
                display: 'block',
                margin: '0 auto 4px',
                width: l.w,
                height: l.h,
                background: l.lage === 'schnitt' ? `repeating-linear-gradient(90deg, ${seitenmusterFarbe('flaeche')} 0 1px, ${seitenmusterFarbe('linie')} 1px 2px)` : bibliothekFarbe('leisteTextSchwach'),
              }}
            />
            {l.text}
          </button>
        ))}
      </div>
    );
  } else if (p.reiter === 'mehr') {
    const eintrag: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, width: '100%', border: 0, background: 'transparent', textAlign: 'left', padding: `${abstand('m')} ${abstand('xs')}`, fontFamily: 'inherit', ...textstufe('text'), cursor: 'pointer' };
    inhalt = (
      <div role="menu">
        <button
          type="button"
          role="menuitem"
          data-fixieren=""
          aria-pressed={!!p.fixiert}
          onClick={p.onFixieren}
          style={{ ...eintrag, borderBottom: `1px solid ${bibliothekFarbe('trennlinie')}`, color: bibliothekFarbe('leisteText') }}
        >
          {p.fixiert ? FIXIERUNG_LOESEN_TEXT : FIXIEREN_TEXT} <Linie name="pin" groesse={18} />
        </button>
        <button type="button" role="menuitem" data-auswahl-entfernen="" onClick={p.onEntfernen} style={{ ...eintrag, color: bibliothekFarbe('entfernen') }}>
          {ENTFERNEN_TEXT}
        </button>
      </div>
    );
  } else if (p.reiter === 'masse' && p.lineal && p.onAchse && p.onMass) {
    inhalt = <Lineal {...p.lineal} onAchse={p.onAchse} onWert={p.onMass} />;
  } else if (p.reiter === 'farbe' && p.farbe) {
    inhalt = (
      <Farbwaehler
        farbe={p.farbe.hex}
        standard={p.farbe.standard}
        plaetze={p.farbe.plaetze}
        onFarbe={(hex) => p.onFarbe?.(hex)}
        onStandard={() => p.onFarbeStandard?.()}
        onPlatzTippen={(i) => p.onPlatzTippen?.(i)}
        onPlatzHalten={(i) => p.onPlatzHalten?.(i)}
      />
    );
  } else if (p.reiter === 'foto') {
    inhalt = (
      <div>
        <button
          type="button"
          data-thalia=""
          onClick={p.onThalia}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%', minHeight: 44, border: 0, background: 'transparent', textAlign: 'left', padding: `${abstand('m')} ${abstand('xs')}`, fontFamily: 'inherit', ...textstufe('text'), color: bibliothekFarbe('leisteText'), cursor: 'pointer' }}
        >
          <span>{THALIA_TEXT}</span>
          <Icon datei="icon-lupe.png" url={iconLupe} farbe={bibliothekFarbe('leisteText')} groesse={20} />
        </button>
      </div>
    );
  } else {
    inhalt = null;
  }
  const st = p.stapel;
  const stapelZeile = st ? (
    <div data-stapel-zeile="" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: abstand('s'), marginBottom: abstand('s') }}>
      <div role="group" aria-label="Buch oder Stapel" style={{ display: 'flex', gap: abstand('xs') }}>
        <button type="button" data-stapel-modus="buch" aria-pressed={st.modus === 'buch'} onClick={() => p.onStapelModus?.('buch')} style={pille(st.modus === 'buch')}>
          Buch
        </button>
        <button type="button" data-stapel-modus="stapel" aria-pressed={st.modus === 'stapel'} onClick={() => p.onStapelModus?.('stapel')} style={pille(st.modus === 'stapel')}>
          Stapel
        </button>
      </div>
      {st.modus === 'buch' ? (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" data-stapel-hoch="" aria-label="Im Stapel nach oben" disabled={!st.kannHoch} onClick={p.onStapelHoch} style={pfeil(st.kannHoch)}>
            <Linie name="hoch" groesse={18} />
          </button>
          <button type="button" data-stapel-runter="" aria-label="Im Stapel nach unten" disabled={!st.kannRunter} onClick={p.onStapelRunter} style={pfeil(st.kannRunter)}>
            <Linie name="runter" groesse={18} />
          </button>
        </div>
      ) : null}
    </div>
  ) : null;
  return (
    <div data-bearbeitungsleiste="">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: abstand('s'), gap: abstand('s') }}>
        <button type="button" data-auswahl-verwerfen="" aria-label="Verwerfen" onClick={p.onVerwerfen} style={schliessenKnopfStil}>
          <SchliessenIcon />
        </button>
        <span
          data-auswahl-titel-buch=""
          style={{ fontFamily: schrift, color: bibliothekFesteFarbe('wandTitel'), fontSize: schriftgroesse('meta'), maxWidth: '50%', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
        >
          {p.titel}
        </span>
        <button
          type="button"
          data-auswahl-sichern=""
          disabled={!!p.sichernGesperrt}
          onClick={p.onSichern}
          style={primaerPilleStil(!p.sichernGesperrt)}
        >
          Sichern
        </button>
      </div>
      <div style={panelStil}>
        {stapelZeile}
        {inhalt}
        <div role="tablist" style={{ display: 'grid', gridTemplateColumns: `repeat(${REITER.length}, minmax(0, 1fr))`, marginTop: abstand('s'), borderTop: `1px solid ${bibliothekFarbe('trennlinie')}`, paddingTop: abstand('xs') }}>
          {REITER.map((r) => {
            const an = p.reiter === r.id;
            return (
              <button key={r.id} type="button" role="tab" aria-selected={an} data-leiste-reiter={r.id} onClick={() => p.onReiter(r.id)} style={navKnopfStil}>
                <span data-sekundaer-pille={an ? 'aktiv' : 'inaktiv'} style={sekundaerMarkeStil(an)}>
                  {r.icon}
                </span>
                <span style={navBeschriftungStil(an)}>{r.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
