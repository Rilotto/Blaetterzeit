import { useState, type CSSProperties } from 'react';
import { Linie } from '@/bibliothek/Symbole';
import BlattUnten, { blattHinweisStil } from '@/buchdetails/BlattUnten';
import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import { ALLGEMEIN_ID, abschnittVon, findeAbschnitt, findeEintrag, sortiertAZ, sucheEintraege, vergleichsform, type Katalog, type KatalogArt } from '@/domain/katalog';
import { abstand, auswahlFarbe, fortschrittFarbe, stilRolle, textstufe } from '@/theme';
import { AbschnittKnopf, Suchfeld, neuPilleStil } from './bausteine';
import EintragFenster, { type EintragAngaben } from './EintragFenster';
import { AUSWAHL_TEXTE, abschnittLoeschenText, eintragLoeschenText, verwendungText } from './texte';

interface Props {
  art: KatalogArt;
  katalog: Katalog;
  /** Gespeicherte Liste ohne die nur bei Büchern vorhandenen Einträge. */
  liste: Katalog;
  /** Anzahl der Bücher je Eintrag (Schlüssel: Vergleichsform). */
  anzahl: ReadonlyMap<string, number>;
  /** Die Rückgabe `false` bedeutet: nicht gespeichert, nichts geändert. */
  onEintragAendern: (alt: string, angaben: EintragAngaben) => Promise<boolean>;
  onEintragLoeschen: (name: string) => Promise<boolean>;
  onAbschnittNeu: (name: string) => Promise<boolean>;
  onAbschnittAendern: (id: string, name: string) => Promise<boolean>;
  onAbschnittLoeschen: (id: string) => Promise<boolean>;
  onSchliessen: () => void;
}

type Dialog =
  | { art: 'eintrag'; name: string }
  | { art: 'eintrag-loeschen'; name: string; fehler?: boolean }
  | { art: 'abschnitt'; id: string }
  | { art: 'abschnitt-loeschen'; id: string; fehler?: boolean }
  | { art: 'abschnitt-neu' };

const iconKnopfStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '44px',
  height: '44px',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  color: auswahlFarbe('aktion'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const zeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: abstand('s'),
  minHeight: '56px',
  borderBottom: `1px solid ${auswahlFarbe('trennlinie')}`,
};

/** Stift und Papierkorb am rechten Rand einer Zeile. */
function Werkzeuge({ name, onStift, onPapierkorb }: { name: string; onStift: () => void; onPapierkorb: () => void }) {
  return (
    <span style={{ display: 'flex', flex: '0 0 auto' }}>
      <button type="button" aria-label={`${name} umbenennen`} onClick={onStift} style={iconKnopfStil}>
        <Linie name="stift" groesse={20} stil={{ strokeWidth: 1.9 }} />
      </button>
      <button type="button" aria-label={`${name} löschen`} onClick={onPapierkorb} style={{ ...iconKnopfStil, justifyContent: 'flex-end' }}>
        <Linie name="muell" groesse={20} stil={{ strokeWidth: 1.9 }} />
      </button>
    </span>
  );
}

/** Fenster „Genres/Tropes/Inhaltswarnungen bearbeiten“ (REQ-173): Änderungen gelten sofort. */
export default function BearbeitenFenster(p: Props) {
  const { art, katalog, liste, anzahl } = p;
  const [suche, setSuche] = useState('');
  const [offen, setOffen] = useState<ReadonlySet<string>>(new Set());
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const texte = AUSWAHL_TEXTE[art];
  const benutzt = (name: string) => anzahl.get(vergleichsform(name)) ?? 0;
  const schliessen = () => setDialog(null);
  /** Schließt das Fenster nur nach erfolgreichem Speichern. */
  const ausfuehren = async (lauf: Promise<boolean>): Promise<boolean> => {
    const ok = await lauf;
    if (ok) setDialog(null);
    return ok;
  };
  const loeschen = async (d: Extract<Dialog, { fehler?: boolean }>) => {
    if (laeuft) return;
    setLaeuft(true);
    const ok = await (d.art === 'eintrag-loeschen' ? p.onEintragLoeschen(d.name) : p.onAbschnittLoeschen(d.id));
    setLaeuft(false);
    setDialog(ok ? null : { ...d, fehler: true });
  };

  const zeilen = (namen: readonly string[]) => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {namen.map((n) => (
        <li key={n} data-bearbeiten-zeile={n} {...stilRolle('eintrag')} style={zeileStil}>
          <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>
            <span style={{ display: 'block', ...textstufe('titel'), fontWeight: 600, lineHeight: 1.25, color: auswahlFarbe('zeileName') }}>{n}</span>{' '}
            <span style={{ display: 'block', ...textstufe('meta'), lineHeight: 1.3, color: auswahlFarbe('zeileVerwendung') }}>{verwendungText(benutzt(n))}</span>
          </span>
          <Werkzeuge name={n} onStift={() => setDialog({ art: 'eintrag', name: n })} onPapierkorb={() => setDialog({ art: 'eintrag-loeschen', name: n })} />
        </li>
      ))}
    </ul>
  );

  const abschnitte = katalog.abschnitte.filter((a) => a.id !== ALLGEMEIN_ID || a.eintraege.length > 0 || art !== 'inhaltswarnungen');
  const abschnittZumDialog = dialog && 'id' in dialog ? katalog.abschnitte.find((a) => a.id === dialog.id) : undefined;
  const loeschDialog = dialog && (dialog.art === 'eintrag-loeschen' || dialog.art === 'abschnitt-loeschen') ? dialog : null;

  return (
    <>
      <BlattUnten
        titel={`${texte.titel} bearbeiten`}
        onSchliessen={p.onSchliessen}
        nurInhaltScrollt
        hoch
        ohneAbdunklung
        ebene={1}
        attribute={{ 'data-bearbeiten-fenster': '' }}
        oben={<Suchfeld beschriftung={`${texte.einzahl} suchen`} wert={suche} onWert={setSuche} />}
      >
        {suche.trim() ? (
          zeilen(sortiertAZ(sucheEintraege(katalog, suche)))
        ) : !texte.mitAbschnitten ? (
          zeilen(sortiertAZ(katalog.abschnitte.flatMap((a) => a.eintraege)))
        ) : (
          <>
            {abschnitte.map((a) => {
              const auf = offen.has(a.id);
              return (
                <section key={a.id} data-bearbeiten-abschnitt={a.id} style={auf ? { paddingBottom: abstand('m') } : undefined}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: abstand('s'), minHeight: '44px' }}>
                    <AbschnittKnopf
                      name={a.name}
                      anzahl={a.eintraege.length}
                      offen={auf}
                      onUmschalten={() =>
                        setOffen((alt) => {
                          const neu = new Set(alt);
                          if (!neu.delete(a.id)) neu.add(a.id);
                          return neu;
                        })
                      }
                    />
                    {a.id === ALLGEMEIN_ID ? null : (
                      <Werkzeuge name={a.name} onStift={() => setDialog({ art: 'abschnitt', id: a.id })} onPapierkorb={() => setDialog({ art: 'abschnitt-loeschen', id: a.id })} />
                    )}
                  </div>
                  {auf ? zeilen(sortiertAZ(a.eintraege)) : null}
                </section>
              );
            })}
            <button type="button" data-abschnitt-neu="" onClick={() => setDialog({ art: 'abschnitt-neu' })} style={{ ...neuPilleStil, margin: `${abstand('s')} 0 ${abstand('m')}` }}>
              + Neuer Abschnitt
            </button>
          </>
        )}
      </BlattUnten>
      {dialog?.art === 'eintrag' ? (
        <EintragFenster
          ebene={2}
          titel={`${texte.einzahl} ändern`}
          knopf="Sichern"
          startName={dialog.name}
          abschnitte={texte.mitAbschnitten ? katalog.abschnitte : undefined}
          startAbschnitt={abschnittVon(katalog, dialog.name)}
          // Nur die gespeicherte Liste zählt: Steht der neue Name bloß bei Büchern, stammt er z. B. aus einem durch
          // Beenden der App abgebrochenen Umbenennen, das so zu Ende geführt wird.
          nameBelegt={(n) => ![undefined, dialog.name].includes(findeEintrag(liste, n))}
          abschnittBelegt={(n) => findeAbschnitt(katalog, n) !== undefined}
          onFertig={(a) => ausfuehren(p.onEintragAendern(dialog.name, a))}
          onSchliessen={schliessen}
        />
      ) : null}
      {dialog?.art === 'abschnitt' && abschnittZumDialog ? (
        <EintragFenster
          ebene={2}
          titel="Abschnitt ändern"
          knopf="Sichern"
          startName={abschnittZumDialog.name}
          nameBelegt={(n) => ![undefined, abschnittZumDialog.id].includes(findeAbschnitt(katalog, n)?.id)}
          onFertig={({ name }) => ausfuehren(p.onAbschnittAendern(dialog.id, name))}
          onSchliessen={schliessen}
        />
      ) : null}
      {dialog?.art === 'abschnitt-neu' ? (
        <EintragFenster
          ebene={2}
          titel="Neuer Abschnitt"
          knopf="Hinzufügen"
          startName=""
          mitFokus
          nameBelegt={(n) => findeAbschnitt(katalog, n) !== undefined}
          onFertig={({ name }) => ausfuehren(p.onAbschnittNeu(name))}
          onSchliessen={schliessen}
        />
      ) : null}
      {loeschDialog ? (
        <Rueckfragefenster name={loeschDialog.art === 'eintrag-loeschen' ? `${texte.einzahl} löschen` : 'Abschnitt löschen'} kennung={loeschDialog.art} onSchliessen={schliessen}>
          <p style={{ ...rueckfrageTextStil, whiteSpace: 'pre-line' }}>
            {loeschDialog.art === 'eintrag-loeschen'
              ? eintragLoeschenText(art, loeschDialog.name, benutzt(loeschDialog.name))
              : abschnittLoeschenText(abschnittZumDialog?.name ?? '', (abschnittZumDialog?.eintraege.length ?? 0) > 0)}
          </p>
          {loeschDialog.fehler ? (
            <p role="alert" style={{ ...blattHinweisStil, textAlign: 'center', color: fortschrittFarbe('eingabeFehler') }}>
              Konnte nicht gelöscht werden
            </p>
          ) : null}
          <button type="button" onClick={() => void loeschen(loeschDialog)} style={hauptKnopfStil}>
            Löschen
          </button>
          <button type="button" onClick={schliessen} style={nebenKnopfStil}>
            Abbrechen
          </button>
        </Rueckfragefenster>
      ) : null}
    </>
  );
}
