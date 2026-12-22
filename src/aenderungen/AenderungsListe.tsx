import type { CSSProperties } from 'react';
import type { VersionsAenderungen } from '@/domain/aenderungen';
import { abstand, rubrikFarbe, textstufe } from '@/theme';

const versionStil = (kompakt: boolean): CSSProperties => ({
  margin: 0,
  ...textstufe(kompakt ? 'meta' : 'titel'),
  fontWeight: kompakt ? 400 : 700,
  lineHeight: 1.3,
  color: rubrikFarbe(kompakt ? 'tertiaer' : 'dunkelbraun'),
});

const listeStil: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: abstand('m'),
  margin: `${abstand('m')} 0 0`,
  // 20 px: Platz für die Aufzählungspunkte, sonst schneidet der scrollende Bereich sie links ab.
  padding: `0 0 0 calc(${abstand('l')} + ${abstand('xs')})`,
  listStyle: 'disc outside',
};

const punktStil: CSSProperties = { ...textstufe('text'), lineHeight: 1.45, overflowWrap: 'break-word', color: rubrikFarbe('dunkelbraun') };

const stichwortStil: CSSProperties = { fontWeight: 700, color: rubrikFarbe('primaer') };

const trennungStil: CSSProperties = { marginTop: abstand('l'), paddingTop: abstand('l'), borderTop: `1px solid ${rubrikFarbe('ghostframe')}` };

interface Props {
  /** Versionen in Anzeigereihenfolge (neueste zuerst). */
  versionen: readonly VersionsAenderungen[];
  /** Kleine Versionsüberschrift wie im Update-Fenster (Konzept); sonst fett wie im Fenster „Versionsinfo“. */
  kompakt?: boolean;
}

/** Änderungen je Version als Aufzählung, gemeinsam für Update-Fenster (REQ-165) und „Versionsinfo“ (REQ-166). */
export default function AenderungsListe({ versionen, kompakt = false }: Props) {
  return (
    <>
      {versionen.map((v, i) => (
        <section key={v.version} data-update-version={v.version} style={i > 0 ? trennungStil : undefined}>
          <h3 style={versionStil(kompakt)}>{`Version ${v.version}`}</h3>
          <ul style={listeStil}>
            {v.punkte.map((p) => (
              <li key={p.stichwort + p.text} data-update-punkt="" style={punktStil}>
                <strong data-update-stichwort="" style={stichwortStil}>{`${p.stichwort}:`}</strong> {p.text}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
