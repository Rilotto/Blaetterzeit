import { Setzkasten, Wochenbrett } from '@/elixier/Tage';
import type { CSSProperties } from 'react';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { KALENDER_WOCHENTAGE, type Kalender, type MiniMonat } from '@/domain/statistik';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import { KerzeAus, KerzeBrennt } from '@/fensterplatz/Kerze';
import { abstand, fensterFesteFarben, statistikFarbe, szenenFarbe, stilRolle, textstufe } from '@/theme';

// Kalenderkarte Woche/Monat (REQ-088) und Jahreskalender (REQ-089). Maße nach REF-statistik-05/-07, kein AK.

const rasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: '6px',
};

const wochentagStil: CSSProperties = {
  textAlign: 'center',
  ...textstufe('label'),
  fontWeight: 700,
  color: statistikFarbe('wochentag'),
};

const tagStil = (spalte: number, erster: boolean, heute: boolean): CSSProperties => ({
  position: 'relative',
  boxSizing: 'border-box',
  ...(erster ? { gridColumnStart: spalte + 1 } : {}),
  aspectRatio: '2 / 3',
  borderRadius: '6px',
  overflow: 'hidden',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: statistikFarbe('tagFlaeche'),
  // Umrandung als outline (nicht border), damit sie keinen Platz braucht.
  ...(heute ? { outline: `2px solid ${statistikFarbe('heuteRahmen')}`, outlineOffset: '-2px' } : {}),
});

const tagZahlStil: CSSProperties = { ...textstufe('text'), color: statistikFarbe('tagZahl') };

const coverStil: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };

const platzhalterStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

// Stil „Fensterplatz“ (REQ-201): je Tag ein Bogenfenster, darin an Lesetagen das Cover mit brennender Kerze davor.
const fensterStil = (gelesen: boolean, heute: boolean): CSSProperties => ({
  position: 'relative',
  boxSizing: 'border-box',
  aspectRatio: '46 / 84',
  overflow: 'hidden',
  borderRadius: '999px 999px 0 0',
  border: `3px solid ${szenenFarbe('scheibenrahmen')}`,
  borderBottom: 'none',
  background: gelesen
    ? `radial-gradient(circle at 76% 58%, color-mix(in srgb, ${szenenFarbe('schein')} 72%, ${szenenFarbe('scheibeGelesen')}) 0 34%, color-mix(in srgb, ${szenenFarbe('schein')} 32%, ${szenenFarbe('scheibeGelesen')}) 35% 58%, ${szenenFarbe('scheibeGelesen')} 59%)`
    : `linear-gradient(${szenenFarbe('scheibenrahmen')}, ${szenenFarbe('scheibenrahmen')}) center / 2px 100% no-repeat, linear-gradient(${szenenFarbe('scheibenrahmen')}, ${szenenFarbe('scheibenrahmen')}) 0 40% / 100% 2px no-repeat, ${szenenFarbe('scheibeLeer')}`,
  // Heute: zweiter Rahmen außen um das Fenster (ohne Platzbedarf).
  ...(heute ? { outline: `2px solid ${statistikFarbe('heuteRahmen')}`, outlineOffset: '1px' } : {}),
});
const fensterCoverStil: CSSProperties = { position: 'absolute', left: '4%', bottom: 0, width: '70%', aspectRatio: '2 / 3', objectFit: 'cover', borderRadius: '2px 3px 0 0' };
const fensterKerzeStil: CSSProperties = { position: 'absolute', right: '1%', bottom: 0, width: '39%', aspectRatio: '17 / 49' };
const fensterKerzeAusStil: CSSProperties = { position: 'absolute', left: '39%', bottom: 0, width: '22%', aspectRatio: '10 / 18' };
const simsStil: CSSProperties = {
  margin: '0 -2px',
  padding: '3px 0',
  borderRadius: '2px',
  textAlign: 'center',
  whiteSpace: 'nowrap',
  ...textstufe('label'),
  textTransform: 'none',
  letterSpacing: 0,
  fontWeight: 600,
  lineHeight: 1.2,
  backgroundColor: szenenFarbe('holz'),
  color: fensterFesteFarben.bankschrift,
};

/** Tage der Woche als Fenster (REQ-201, nur Startseite) mit Wochentag und Tag auf der Fensterbank. */
function FensterTage({ kalender, frontcover }: Pick<KalenderProps, 'kalender' | 'frontcover'>) {
  return (
    <div data-kalender-raster="" data-fenstertage="" style={{ ...rasterStil, rowGap: '12px' }}>
      {kalender.tage.map((t, i) => {
        const spalte = (kalender.versatz + i) % 7;
        const cover = t.buch ? frontcover[t.buch.id] : undefined;
        return (
          <div
            key={t.schluessel}
            data-kalender-tag={t.schluessel}
            data-tag={t.tag}
            data-spalte={spalte}
            data-heute={t.heute ? 'true' : 'false'}
            data-gelesen={t.gelesen ? 'true' : 'false'}
            {...(t.buch ? { 'data-buch-id': t.buch.id } : {})}
            style={{ minWidth: 0, ...(i === 0 ? { gridColumnStart: spalte + 1 } : {}) }}
          >
            <div data-fenster="" style={fensterStil(t.buch !== undefined, t.heute)}>
              {t.buch ? (
                <>
                  {cover ? (
                    <img data-kalender-cover={t.buch.id} src={cover} alt={t.buch.titel} style={fensterCoverStil} />
                  ) : (
                    <div data-kalender-cover-platzhalter={t.buch.id} style={{ ...fensterCoverStil, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CoverPlatzhalter breite={34} hoehe={51} buchfarbe={t.buch.buchfarbe} />
                    </div>
                  )}
                  <span style={fensterKerzeStil}>
                    <KerzeBrennt />
                  </span>
                </>
              ) : (
                <span style={fensterKerzeAusStil}>
                  <KerzeAus />
                </span>
              )}
            </div>
            <div data-kalender-tagzahl="" style={simsStil}>
              {`${KALENDER_WOCHENTAGE[spalte].charAt(0)}${KALENDER_WOCHENTAGE[spalte].slice(1).toLowerCase()} ${t.tag}`}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface KalenderProps {
  kalender: Kalender;
  art: 'woche' | 'monat';
  /** Frontcover je Buch-ID (REQ-020). */
  frontcover: Record<string, string>;
  /** Startseite „Diese Woche“: im Stil „Fensterplatz“ Fenster mit Kerzen, in „Elixier“ das Wochenbrett (REQ-205); in der Statistik immer Cover (REQ-201). */
  alsFenster?: boolean;
}

/**
 * Kalenderkarte für Woche und Monat (REQ-088): Wochentagszeile MO–SO, je Tag eine Kachel mit Tageszahl, an
 * Lesetagen das Cover des Buches mit der letzten Sitzung des Tages (ohne Cover: Platzhalter), heute umrandet.
 * Antippen bewirkt nichts.
 */
export function KalenderKarte({ kalender, art, frontcover, alsFenster = false }: KalenderProps) {
  const fensterplatz = useFensterplatz();
  const elixier = useElixier();
  if (elixier) return <div data-kalender={art}>{alsFenster ? <Wochenbrett kalender={kalender} frontcover={frontcover} /> : <Setzkasten kalender={kalender} frontcover={frontcover} art={art} />}</div>;
  if (fensterplatz && alsFenster) {
    return (
      <div data-kalender={art}>
        <FensterTage kalender={kalender} frontcover={frontcover} />
      </div>
    );
  }
  return (
    <div data-kalender={art}>
      <div data-kalender-wochentage="" style={{ ...rasterStil, marginBottom: abstand('s') }}>
        {KALENDER_WOCHENTAGE.map((w) => (
          <span key={w} data-kalender-wochentag={w} style={wochentagStil}>
            {w}
          </span>
        ))}
      </div>
      <div data-kalender-raster="" style={rasterStil}>
        {kalender.tage.map((t, i) => {
          const spalte = (kalender.versatz + i) % 7;
          const cover = t.buch ? frontcover[t.buch.id] : undefined;
          return (
            <div
              key={t.schluessel}
              data-kalender-tag={t.schluessel}
              data-tag={t.tag}
              data-spalte={spalte}
              data-heute={t.heute ? 'true' : 'false'}
              data-gelesen={t.gelesen ? 'true' : 'false'}
              {...(t.buch ? { 'data-buch-id': t.buch.id } : {})}
              {...stilRolle('karte')}
              style={tagStil(spalte, i === 0, t.heute)}
            >
              {t.buch ? (
                cover ? (
                  <img data-kalender-cover={t.buch.id} src={cover} alt={t.buch.titel} style={coverStil} />
                ) : (
                  <div data-kalender-cover-platzhalter={t.buch.id} style={platzhalterStil}>
                    <CoverPlatzhalter breite={44} hoehe={66} buchfarbe={t.buch.buchfarbe} />
                  </div>
                )
              ) : (
                <span data-kalender-tagzahl="" style={tagZahlStil}>
                  {t.tag}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const jahrRasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: `${abstand('l')} ${abstand('m')}`,
};

const kuerzelStil: CSSProperties = {
  textAlign: 'center',
  margin: `0 0 ${abstand('xs')}`,
  ...textstufe('meta'),
  color: statistikFarbe('monatKuerzel'),
};

const miniRasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: '2px',
};

const miniFeldStil = (spalte: number, erster: boolean, heute: boolean, gelesen: boolean): CSSProperties => ({
  position: 'relative',
  boxSizing: 'border-box',
  ...(erster ? { gridColumnStart: spalte + 1 } : {}),
  aspectRatio: '1 / 1',
  borderRadius: '2px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  // Lesetag: ganzes Feld in „Primär“ gefüllt, gleiche Form wie die übrigen Felder (REQ-089 AK-2).
  backgroundColor: statistikFarbe(gelesen ? 'lesetagFeld' : 'miniFeld'),
  ...(heute ? { outline: `1.5px solid ${statistikFarbe('heuteRahmen')}`, outlineOffset: '-1.5px' } : {}),
});

/**
 * Zwölf Mini-Kalender eines Jahres (REQ-089): Monatskürzel, 7 Spalten Mo–So ohne Wochentagszeile, der 1. in der
 * Spalte seines Wochentags; Lesetage als vollständig in „Primär“ gefülltes Feld, heute umrandet.
 */
export function Jahreskalender({ monate }: { monate: MiniMonat[] }) {
  return (
    <div data-jahreskalender="" style={jahrRasterStil}>
      {monate.map((m, mi) => (
        <div key={m.kuerzel} data-mini-monat={mi}>
          <p data-mini-monat-kuerzel="" style={kuerzelStil}>
            {m.kuerzel}
          </p>
          <div data-mini-raster="" style={miniRasterStil}>
            {m.tage.map((t, i) => {
              const spalte = (m.versatz + i) % 7;
              return (
                <div
                  key={t.schluessel}
                  data-mini-tag={t.schluessel}
                  data-spalte={spalte}
                  data-heute={t.heute ? 'true' : 'false'}
                  data-gelesen={t.gelesen ? 'true' : 'false'}
                  data-gefuellt={t.gelesen ? 'true' : 'false'}
                  style={miniFeldStil(spalte, i === 0, t.heute, t.gelesen)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
