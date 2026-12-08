import { useState, type CSSProperties } from 'react';
import { datumText } from '@/domain/ausgabe';
import { kalendertag } from '@/domain/buch';
import { tagAlsDatum } from '@/domain/fortschritt';
import { KALENDER_WOCHENTAGE, MONATE_LANG, wochentagMo } from '@/domain/statistik';
import {
  abstand,
  fortschrittFarbe,
  kalenderBreiteProzent,
  kalenderKreisPx,
  kalenderMaxBreitePx,
  kalenderPunktPx,
  textstufe,
} from '@/theme';

interface Props {
  /** Gewählter Tag „JJJJ-MM-TT“. */
  tag: string;
  /** Heute (lokale Gerätezeit). */
  heute: Date;
  /** Tage „JJJJ-MM-TT“ mit mindestens einer Sitzung dieses Buches (Punkt, REQ-149). */
  sitzungstage: ReadonlySet<string>;
  onTag: (tag: string) => void;
}

/** Anzeige rechts in der Zeile: „Heute“ bzw. „TT.MM.JJJJ“ (REQ-149, Auslegung). */
export function gelesenAmText(tag: string, heute: Date): string {
  if (tag === kalendertag(heute)) return 'Heute';
  const d = tagAlsDatum(tag);
  return d ? datumText(d) : tag;
}

const zeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '44px',
  margin: `${abstand('s')} 0 0`,
  padding: `0 ${abstand('xs')}`,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  color: fortschrittFarbe('gelesenAmBeschriftung'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const wertStil: CSSProperties = { fontWeight: 600, color: fortschrittFarbe('gelesenAmWert'), whiteSpace: 'nowrap' };

// Rechtsbündig unter der Zeile und schmaler als das Menü (CEO: „Lieber den Kalender etwas kleiner (immer rechtsbündig!)“).
const kalenderStil: CSSProperties = {
  boxSizing: 'border-box',
  width: `${kalenderBreiteProzent}%`,
  maxWidth: `${kalenderMaxBreitePx}px`,
  marginLeft: 'auto',
  marginRight: 0,
  marginTop: abstand('xs'),
  padding: abstand('s'),
  borderRadius: '16px',
  border: `1.5px solid ${fortschrittFarbe('kalenderRahmen')}`,
  backgroundColor: fortschrittFarbe('kalenderFlaeche'),
};

const kopfStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: abstand('xs'),
  ...textstufe('meta'),
  fontWeight: 600,
  color: fortschrittFarbe('kalenderTitel'),
};

const pfeilStil = (aktiv: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  width: `${kalenderKreisPx}px`,
  height: `${kalenderKreisPx}px`,
  margin: 0,
  padding: 0,
  border: 'none',
  borderRadius: '50%',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('titel'),
  lineHeight: 1,
  color: fortschrittFarbe(aktiv ? 'kalenderPfeil' : 'kalenderGesperrt'),
  cursor: aktiv ? 'pointer' : 'default',
});

const rasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(7, 1fr)',
  justifyItems: 'center',
  rowGap: '2px',
};

const wochentagStil: CSSProperties = { ...textstufe('label'), letterSpacing: 0, color: fortschrittFarbe('kalenderWochentag') };

const tagKnopfStil = (spalte: number, erster: boolean, gesperrt: boolean): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  cursor: gesperrt ? 'default' : 'pointer',
  WebkitTapHighlightColor: 'transparent',
  ...(erster ? { gridColumnStart: spalte + 1 } : {}),
});

// Alle Markierungen exakt kreisrund: feste, gleiche Breite und Höhe, Rand innerhalb (border-box).
const kreisStil = (heute: boolean, gewaehlt: boolean, gesperrt: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '0 0 auto',
  width: `${kalenderKreisPx}px`,
  height: `${kalenderKreisPx}px`,
  aspectRatio: '1 / 1',
  borderRadius: '50%',
  border: heute ? `1.5px solid ${fortschrittFarbe('kalenderHeute')}` : '1.5px solid transparent',
  backgroundColor: gewaehlt ? fortschrittFarbe('kalenderGewaehltFlaeche') : 'transparent',
  ...textstufe('meta'),
  lineHeight: 1,
  fontWeight: gewaehlt || heute ? 600 : 400,
  color: gewaehlt
    ? fortschrittFarbe('kalenderGewaehltSchrift')
    : gesperrt
      ? fortschrittFarbe('kalenderGesperrt')
      : fortschrittFarbe('kalenderTag'),
});

const punktStil = (sichtbar: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'block',
  flex: '0 0 auto',
  width: `${kalenderPunktPx}px`,
  height: `${kalenderPunktPx}px`,
  aspectRatio: '1 / 1',
  marginTop: '1px',
  borderRadius: '50%',
  backgroundColor: sichtbar ? fortschrittFarbe('kalenderPunkt') : 'transparent',
});

const monatSchluessel = (j: number, m: number): string => `${j}-${String(m + 1).padStart(2, '0')}`;

/**
 * Zeile „Gelesen am“ mit aufklappbarer Monatsansicht (REQ-149): ‹ › blättert, zukünftige Tage gesperrt, heute
 * umrandet, gewählter Tag gefüllt in „Primär“, Punkt an Tagen mit Sitzung. Antippen eines erlaubten Tages wählt ihn
 * und klappt zu; erneutes Antippen der Zeile klappt ebenfalls zu.
 */
export default function GelesenAm({ tag, heute, sitzungstage, onTag }: Props) {
  const [offen, setOffen] = useState(false);
  const gewaehlt = tagAlsDatum(tag) ?? heute;
  const [monat, setMonat] = useState({ j: gewaehlt.getFullYear(), m: gewaehlt.getMonth() });
  const heuteSchluessel = kalendertag(heute);
  const imAktuellenMonat = monat.j > heute.getFullYear() || (monat.j === heute.getFullYear() && monat.m >= heute.getMonth());

  const umschalten = () => {
    if (!offen) setMonat({ j: gewaehlt.getFullYear(), m: gewaehlt.getMonth() });
    setOffen(!offen);
  };
  const blaettern = (schritt: number) => {
    if (schritt > 0 && imAktuellenMonat) return;
    const d = new Date(monat.j, monat.m + schritt, 1, 12);
    setMonat({ j: d.getFullYear(), m: d.getMonth() });
  };

  const anzahl = new Date(monat.j, monat.m + 1, 0, 12).getDate();
  const versatz = wochentagMo(new Date(monat.j, monat.m, 1, 12));
  const tage = Array.from({ length: anzahl }, (_, i) => kalendertag(new Date(monat.j, monat.m, i + 1, 12)));

  return (
    <>
      <button type="button" data-gelesen-am="" aria-expanded={offen} onClick={umschalten} style={zeileStil}>
        <span>Gelesen am</span>
        <span data-gelesen-am-wert="" style={wertStil}>
          {gelesenAmText(tag, heute)}
        </span>
      </button>
      {offen ? (
        <div data-kalender="" data-kalender-monat={monatSchluessel(monat.j, monat.m)} style={kalenderStil}>
          <div style={kopfStil}>
            <button type="button" data-kalender-zurueck="" aria-label="Vorheriger Monat" onClick={() => blaettern(-1)} style={pfeilStil(true)}>
              ‹
            </button>
            <span data-kalender-titel="">{`${MONATE_LANG[monat.m]} ${monat.j}`}</span>
            <button
              type="button"
              data-kalender-vor=""
              aria-label="Nächster Monat"
              disabled={imAktuellenMonat}
              aria-disabled={imAktuellenMonat}
              onClick={() => blaettern(1)}
              style={pfeilStil(!imAktuellenMonat)}
            >
              ›
            </button>
          </div>
          <div role="grid" aria-label={`${MONATE_LANG[monat.m]} ${monat.j}`} style={rasterStil}>
            {KALENDER_WOCHENTAGE.map((w) => (
              <span key={w} data-kalender-wochentag="" style={wochentagStil}>
                {w}
              </span>
            ))}
            {tage.map((schluessel, i) => {
              const gesperrt = schluessel > heuteSchluessel;
              const istHeute = schluessel === heuteSchluessel;
              const istGewaehlt = schluessel === tag;
              const mitSitzung = sitzungstage.has(schluessel);
              return (
                <button
                  key={schluessel}
                  type="button"
                  data-kalender-tag={schluessel}
                  data-heute={istHeute ? 'true' : undefined}
                  data-gewaehlt={istGewaehlt ? 'true' : undefined}
                  data-sitzung={mitSitzung ? 'true' : undefined}
                  data-gesperrt={gesperrt ? 'true' : undefined}
                  disabled={gesperrt}
                  aria-disabled={gesperrt}
                  aria-pressed={istGewaehlt}
                  onClick={() => {
                    if (gesperrt) return;
                    onTag(schluessel);
                    setOffen(false);
                  }}
                  style={tagKnopfStil(versatz, i === 0, gesperrt)}
                >
                  <span data-kalender-kreis="" style={kreisStil(istHeute, istGewaehlt, gesperrt)}>
                    {i + 1}
                  </span>
                  <span data-kalender-punkt={mitSitzung ? 'true' : undefined} aria-hidden="true" style={punktStil(mitSitzung)} />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
}
