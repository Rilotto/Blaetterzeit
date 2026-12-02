import type { CSSProperties, ReactNode } from 'react';
import type { Lage } from '@/domain/regal';
import { bibliothekFarbe, bibliothekFesteFarbe, kartenSchatten, regalSchatten, seitenmusterFarbe, schrift, schriftgroesse } from '@/theme';
import Lineal from './Lineal';
import type { LinealAchse, MassFeld, StapelModus } from './logik';
import { Ceo, Linie } from './Symbole';

// Bearbeitungsleiste (REQ-138, REQ-141 bis REQ-143): „Sichern“ und „✕“, Pille „Buch | Stapel“ mit ↑ ↓, Reiter
// „Maße“ (Lineal), „Lage“, „Farbe“, „Foto“, „Mehr“ (Fixieren, Entfernen).

export type LeistenReiter = 'masse' | 'lage' | 'farbe' | 'foto' | 'mehr';

export const LAGE_TEXTE: readonly { lage: Lage; text: string; w: number; h: number }[] = [
  { lage: 'cover', text: 'Cover vorn', w: 14, h: 20 },
  { lage: 'ruecken', text: 'Rücken vorn', w: 6, h: 22 },
  { lage: 'schnitt', text: 'Schnitt vorn', w: 6, h: 22 },
  { lage: 'liegend', text: 'Liegend', w: 24, h: 6 },
];

export const PLATZHALTER_SPAETER = 'später';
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
}

export const panelStil: CSSProperties = {
  backgroundColor: bibliothekFarbe('leisteFlaeche'),
  color: bibliothekFarbe('leisteText'),
  borderRadius: 26,
  padding: 12,
  marginBottom: 8,
  boxShadow: kartenSchatten,
};

const knopf = (an: boolean): CSSProperties => ({
  border: 0,
  borderRadius: 14,
  padding: '8px 2px',
  background: an ? bibliothekFarbe('werkzeugAktiv') : 'transparent',
  color: bibliothekFarbe('leisteText'),
  font: 'inherit',
  fontSize: schriftgroesse('label'),
  cursor: 'pointer',
});

export const pille = (an: boolean): CSSProperties => ({
  border: `1px solid ${an ? bibliothekFarbe('pilleAktivFlaeche') : bibliothekFarbe('pilleRahmen')}`,
  background: an ? bibliothekFarbe('pilleAktivFlaeche') : 'transparent',
  color: an ? bibliothekFarbe('pilleAktivSchrift') : bibliothekFarbe('leisteText'),
  borderRadius: 18,
  padding: '7px 13px',
  fontFamily: 'inherit',
  fontSize: schriftgroesse('meta'),
  cursor: 'pointer',
});

const pfeil = (bedienbar: boolean): CSSProperties => ({
  width: 36,
  height: 36,
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  border: `1px solid ${bibliothekFarbe('pilleRahmen')}`,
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
    const eintrag: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, width: '100%', border: 0, background: 'transparent', textAlign: 'left', padding: '12px 6px', fontFamily: schrift, fontSize: schriftgroesse('text'), cursor: 'pointer' };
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
  } else {
    inhalt = (
      <div data-platzhalter={p.reiter} style={{ textAlign: 'center', color: bibliothekFarbe('leisteTextSchwach'), padding: '14px 0' }}>
        {PLATZHALTER_SPAETER}
      </div>
    );
  }
  const st = p.stapel;
  const stapelZeile = st ? (
    <div data-stapel-zeile="" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
      <div role="group" aria-label="Buch oder Stapel" style={{ display: 'flex', gap: 4 }}>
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
        <button
          type="button"
          data-auswahl-verwerfen=""
          aria-label="Verwerfen"
          onClick={p.onVerwerfen}
          style={{ width: 40, height: 40, borderRadius: '50%', border: 0, display: 'grid', placeItems: 'center', background: bibliothekFarbe('leisteFlaeche'), boxShadow: kartenSchatten, cursor: 'pointer' }}
        >
          <Ceo name="x" farbe={bibliothekFarbe('leisteText')} groesse={18} />
        </button>
        <span
          data-auswahl-titel-buch=""
          style={{ fontFamily: schrift, color: bibliothekFesteFarbe('kopfIcon'), textShadow: regalSchatten.text, fontSize: schriftgroesse('meta'), maxWidth: '50%', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
        >
          {p.titel}
        </span>
        <button
          type="button"
          data-auswahl-sichern=""
          disabled={!!p.sichernGesperrt}
          onClick={p.onSichern}
          style={{ border: 0, borderRadius: 22, padding: '10px 18px', fontFamily: schrift, fontSize: schriftgroesse('text'), fontWeight: 500, background: bibliothekFarbe('hauptFlaeche'), color: bibliothekFarbe('hauptSchrift'), cursor: p.sichernGesperrt ? 'default' : 'pointer', opacity: p.sichernGesperrt ? 0.45 : 1 }}
        >
          Sichern
        </button>
      </div>
      <div style={panelStil}>
        {stapelZeile}
        {inhalt}
        <div role="tablist" style={{ display: 'flex', justifyContent: 'space-around', marginTop: 8, borderTop: `1px solid ${bibliothekFarbe('trennlinie')}`, paddingTop: 6 }}>
          {REITER.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={p.reiter === r.id}
              data-leiste-reiter={r.id}
              onClick={() => p.onReiter(r.id)}
              style={{ ...knopf(p.reiter === r.id), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: schriftgroesse('label'), padding: '6px 8px', color: p.reiter === r.id ? bibliothekFarbe('leisteText') : bibliothekFarbe('leisteTextSchwach') }}
            >
              {r.icon}
              {r.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
