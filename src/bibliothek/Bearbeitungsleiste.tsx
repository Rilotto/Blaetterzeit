import type { CSSProperties, ReactNode } from 'react';
import type { Lage } from '@/domain/regal';
import { bibliothekFarbe, bibliothekFesteFarbe, kartenSchatten, regalSchatten, seitenmusterFarbe, schrift, schriftgroesse } from '@/theme';
import { Ceo, Linie } from './Symbole';

// Bearbeitungsleiste, Grundversion (REQ-138): „Sichern“ und „✕“, Reiter „Maße“, „Lage“, „Farbe“, „Foto“, „Mehr“.

export type LeistenReiter = 'masse' | 'lage' | 'farbe' | 'foto' | 'mehr';

export const LAGE_TEXTE: readonly { lage: Lage; text: string; w: number; h: number }[] = [
  { lage: 'cover', text: 'Cover vorn', w: 14, h: 20 },
  { lage: 'ruecken', text: 'Rücken vorn', w: 6, h: 22 },
  { lage: 'schnitt', text: 'Schnitt vorn', w: 6, h: 22 },
  { lage: 'liegend', text: 'Liegend', w: 24, h: 6 },
];

export const PLATZHALTER_TEIL_B = 'kommt in Teil B';
export const PLATZHALTER_SPAETER = 'später';
export const ENTFERNEN_TEXT = 'Aus der Bibliothek entfernen';

interface Props {
  titel: string;
  lage: Lage;
  reiter: LeistenReiter;
  onReiter: (r: LeistenReiter) => void;
  onLage: (l: Lage) => void;
  onEntfernen: () => void;
  onSichern: () => void;
  onVerwerfen: () => void;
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
    inhalt = (
      <button
        type="button"
        data-auswahl-entfernen=""
        onClick={p.onEntfernen}
        style={{ display: 'block', width: '100%', border: 0, background: 'transparent', textAlign: 'left', padding: '12px 6px', fontFamily: schrift, fontSize: schriftgroesse('text'), color: bibliothekFarbe('entfernen'), cursor: 'pointer' }}
      >
        {ENTFERNEN_TEXT}
      </button>
    );
  } else {
    inhalt = (
      <div data-platzhalter={p.reiter} style={{ textAlign: 'center', color: bibliothekFarbe('leisteTextSchwach'), padding: '14px 0' }}>
        {p.reiter === 'masse' ? PLATZHALTER_TEIL_B : PLATZHALTER_SPAETER}
      </div>
    );
  }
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
          onClick={p.onSichern}
          style={{ border: 0, borderRadius: 22, padding: '10px 18px', fontFamily: schrift, fontSize: schriftgroesse('text'), fontWeight: 500, background: bibliothekFarbe('hauptFlaeche'), color: bibliothekFarbe('hauptSchrift'), cursor: 'pointer' }}
        >
          Sichern
        </button>
      </div>
      <div style={panelStil}>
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
