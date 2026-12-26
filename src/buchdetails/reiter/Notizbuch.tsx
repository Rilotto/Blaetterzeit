import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import iconPlus from '@/assets/icons/icon-plus.png';
import Icon from '@/components/Icon';
import { anlegeZeitpunkt, seitenText, zitatAnzeige, zitatMitWerten, zitatPruefen, zitateSortiert, type Zitat, type ZitatEingabe } from '@/domain/zitat';
import { figurVorschlaege, type Figur } from '@/domain/figuren';
import type { Figurensteuerung } from '@/figuren/useFiguren';
import type { ZitatRepository } from '@/storage';
import { Ausschnitt, HOCH } from '@/figuren/bausteine';
import { abstand, fortschrittFarbe, notizbuchFarbe, pillenhoehePx, stilRolle, textstufe, ueberschriftAttr } from '@/theme';
import BlattUnten, { blattEingabeStil, sichernStil } from '../BlattUnten';
import { fehlerRahmen, feldBeschriftungStil, loeschenStil } from '../blattFelder';
import { RAND } from '../masse';
import Buchtext, { type Buchtexte, type Buchtextfeld } from './Buchtext';
import { gestricheltStil, karteDetails, ueberschriftStil } from './DetailsBereich';
import { abschnittKopfStil } from './rezension';

interface Props {
  buchId: string;
  repository: ZitatRepository;
  /** Aktuelle Zeit (Reihenfolge des Anlegens); in Tests ersetzbar. */
  jetzt: () => Date;
  /** Nach jeder Änderung (z. B. damit die Startseite das Zitat des Tages neu wählt). */
  onGeaendert?: () => void;
  /** Bereits geladene Zitate dieses Buches (Anzeige sofort, danach wird neu gelesen). */
  vorab?: Zitat[];
  /** Texte „Worum geht es?“ und „Klappentext“ des Buches (REQ-176). */
  texte?: Buchtexte;
  /** Text gesichert; `undefined` entfernt ihn. Ohne Angabe fehlen beide Abschnitte. */
  onBuchtext?: (feld: Buchtextfeld, text: string | undefined) => void;
  /** Figuren zum Verknüpfen (REQ-197); ohne Angabe bleibt „Wer sagt es?“ freier Text. */
  figuren?: Figurensteuerung;
}

/** Geprüfte Werte des Blatts „Zitat“ samt Verknüpfung (REQ-197). */
type Zitatwerte = Parameters<typeof zitatMitWerten>[1];

type Blatt = null | { art: 'neu' } | { art: 'aendern'; zitat: Zitat } | { art: 'rueckfrage'; zitat: Zitat };

/** Platzhalter der Felder im Blatt „Zitat“ (REQ-105, CEO 2026-11-24). */
export const ZITAT_PLATZHALTER = { text: 'Was soll bleiben?', sprecher: 'Xaden', seite: '214' } as const;

const plusStil: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: `${pillenhoehePx}px`,
  height: `${pillenhoehePx}px`,
  margin: 0,
  padding: 0,
  border: 'none',
  borderRadius: '50%',
  backgroundColor: notizbuchFarbe('plusFlaeche'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const listeStil: CSSProperties = { ...karteDetails, margin: `0 ${RAND}px`, padding: `0 ${abstand('l')}`, listStyle: 'none' };

const eintragStil = (letzter: boolean): CSSProperties => ({
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  margin: 0,
  padding: `${abstand('m')} 0`,
  border: 'none',
  borderBottom: letzter ? 'none' : `1.5px solid ${notizbuchFarbe('trennlinie')}`,
  background: 'none',
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
});

const zitatTextStil: CSSProperties = {
  margin: 0,
  ...textstufe('text'),
  fontStyle: 'italic',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'break-word',
  color: notizbuchFarbe('zitatText'),
};

const quelleStil: CSSProperties = { display: 'flex', gap: abstand('s'), marginTop: abstand('xs'), ...textstufe('meta') };

const abbrechenStil: CSSProperties = {
  ...sichernStil,
  marginTop: abstand('s'),
  backgroundColor: fortschrittFarbe('schliessenFlaeche'),
  color: fortschrittFarbe('blattUeberschrift'),
  boxShadow: 'none',
};

/** Verknüpfter Name: öffnet die Karte der Figur (REQ-197). */
const sprecherKnopfStil: CSSProperties = {
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('meta'),
  fontWeight: 600,
  textAlign: 'left',
  overflowWrap: 'break-word',
  color: notizbuchFarbe('verknuepfung'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const vorschlagStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '44px',
  margin: 0,
  padding: `${abstand('s')} 0`,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  textAlign: 'left',
  overflowWrap: 'break-word',
  color: notizbuchFarbe('zitatText'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Sprecher und Seite unter dem Zitat, soweit vorhanden (REQ-105). */
export function ZitatQuelle({ zitat, buchtitel, onSprecher }: { zitat: Zitat; buchtitel?: string; onSprecher?: () => void }) {
  if (!buchtitel && zitat.sprecher === undefined && zitat.seite === undefined) return null;
  return (
    <span data-zitat-quelle="" style={quelleStil}>
      {buchtitel ? (
        <span data-zitat-buch="" style={{ color: notizbuchFarbe('sprecher'), fontWeight: 600 }}>
          {buchtitel}
        </span>
      ) : null}
      {zitat.sprecher !== undefined && onSprecher ? (
        <button type="button" data-zitat-sprecher="" onClick={onSprecher} style={sprecherKnopfStil}>
          {zitat.sprecher}
        </button>
      ) : zitat.sprecher !== undefined ? (
        <span data-zitat-sprecher="" style={{ color: notizbuchFarbe('sprecher') }}>
          {zitat.sprecher}
        </span>
      ) : null}
      {zitat.seite !== undefined ? (
        <span data-zitat-seite="" style={{ color: notizbuchFarbe('seite') }}>
          {seitenText(zitat.seite)}
        </span>
      ) : null}
    </span>
  );
}

/** Blatt „Zitat“ (REQ-105): Zitat (mehrzeilig, Pflicht), „Wer sagt es?“, Seite, „Sichern“, beim Ändern „Zitat löschen“. */
function BlattZitat({
  start,
  figuren,
  onSichern,
  onLoeschen,
  onSchliessen,
}: {
  start?: Zitat;
  figuren?: Figurensteuerung;
  onSichern: (werte: Zitatwerte) => void;
  onLoeschen?: () => void;
  onSchliessen: () => void;
}) {
  const [eingabe, setEingabe] = useState<ZitatEingabe>({
    text: start?.text ?? '',
    sprecher: start?.sprecher ?? '',
    seite: start?.seite !== undefined ? String(start.seite) : '',
  });
  const [fehler, setFehler] = useState({ text: false, seite: false });
  // „Wer sagt es?“ (REQ-197): Vorschläge nur, solange getippt und noch nichts gewählt wurde.
  const [wahl, setWahl] = useState<{ figurId?: string; nurText?: true } | null>({});
  const vorschlaege: Figur[] = wahl === null && figuren ? figurVorschlaege(eingabe.sprecher, figuren.figuren) : [];
  const sprecherWaehlen = (sprecher: string, w: { figurId?: string; nurText?: true }) => {
    setEingabe((e) => ({ ...e, sprecher }));
    setWahl(w);
  };
  const aendern = (feld: keyof ZitatEingabe, wert: string) => {
    setEingabe((e) => ({ ...e, [feld]: wert }));
    if (feld !== 'sprecher') setFehler((f) => ({ ...f, [feld]: false }));
  };
  const sichern = () => {
    const p = zitatPruefen(eingabe);
    if (!p.ok) {
      setFehler(p.fehler);
      return;
    }
    onSichern({ ...p.werte, ...wahl });
  };
  return (
    <BlattUnten titel="Zitat" onSchliessen={onSchliessen}>
      <label style={feldBeschriftungStil}>
        Zitat
        <textarea
          aria-label="Zitat"
          data-zitat-feld="text"
          data-fehler={fehler.text ? 'true' : undefined}
          aria-invalid={fehler.text ? true : undefined}
          placeholder={ZITAT_PLATZHALTER.text}
          value={eingabe.text}
          rows={4}
          onChange={(e) => aendern('text', e.target.value)}
          style={{
            ...blattEingabeStil,
            height: 'auto',
            minHeight: '112px',
            marginTop: abstand('xs'),
            padding: abstand('m'),
            textAlign: 'left',
            resize: 'vertical',
            ...fehlerRahmen(fehler.text),
          }}
        />
      </label>
      <label style={feldBeschriftungStil}>
        Wer sagt es?
        <input
          type="text"
          aria-label="Wer sagt es?"
          data-zitat-feld="sprecher"
          autoComplete="off"
          placeholder={ZITAT_PLATZHALTER.sprecher}
          value={eingabe.sprecher}
          onChange={(e) => {
            aendern('sprecher', e.target.value);
            setWahl(null);
          }}
          style={{ ...blattEingabeStil, marginTop: abstand('xs') }}
        />
      </label>
      {vorschlaege.length > 0 && figuren ? (
        <div {...stilRolle('karte')} style={{ ...karteDetails, margin: `${abstand('s')} 0 0`, padding: `${abstand('xs')} ${abstand('l')}` }}>
          {vorschlaege.map((f) => (
            <button
              key={f.id}
              type="button"
              data-figur-vorschlag={f.id}
              onClick={() => sprecherWaehlen(f.name, { figurId: f.id })}
              style={{ ...vorschlagStil, borderBottom: `1.5px solid ${notizbuchFarbe('trennlinie')}` }}
            >
              <span style={{ flex: '0 0 30px' }}>
                <Ausschnitt bild={f.bilder[0]} name={f.name} laden={figuren.ausschnitt} verhaeltnis={HOCH} radius={7} buchstabe="meta" />
              </span>
              <span style={{ minWidth: 0 }}>{f.name}</span>
            </button>
          ))}
          <button type="button" data-nur-text="" onClick={() => sprecherWaehlen(eingabe.sprecher, { nurText: true })} style={{ ...vorschlagStil, color: notizbuchFarbe('sprecher') }}>
            Nur „{eingabe.sprecher.trim()}“ als Text eintragen
          </button>
        </div>
      ) : null}
      <label style={feldBeschriftungStil}>
        Seite
        <input
          type="text"
          inputMode="numeric"
          aria-label="Seite"
          data-zitat-feld="seite"
          autoComplete="off"
          data-fehler={fehler.seite ? 'true' : undefined}
          aria-invalid={fehler.seite ? true : undefined}
          placeholder={ZITAT_PLATZHALTER.seite}
          value={eingabe.seite}
          onChange={(e) => aendern('seite', e.target.value)}
          style={{ ...blattEingabeStil, marginTop: abstand('xs'), ...fehlerRahmen(fehler.seite) }}
        />
      </label>
      <button type="button" data-blatt-sichern="zitat" onClick={sichern} style={sichernStil}>
        Sichern
      </button>
      {onLoeschen ? (
        <button type="button" data-zitat-loeschen="" onClick={onLoeschen} style={loeschenStil}>
          Zitat löschen
        </button>
      ) : null}
    </BlattUnten>
  );
}

/**
 * Reiter „Notizbuch“: Abschnitt „Zitate“ (REQ-105), darunter „Worum geht es?“ und „Klappentext“ (REQ-176). Ohne Zitate die gestrichelte Pille „+ Zitat hinzufügen“, sonst
 * die Zitate nach Seite (ohne Seite am Ende) und ein „+“. Antippen eines Zitats öffnet das Blatt zum Ändern bzw. Löschen.
 * Speicherzugriff nur über das ZitatRepository (ADR-0002).
 */
export default function Notizbuch({ buchId, repository, jetzt, onGeaendert, vorab, texte, onBuchtext, figuren }: Props) {
  const [zitate, setZitate] = useState<Zitat[] | undefined>(vorab);
  const [blatt, setBlatt] = useState<Blatt>(null);

  const laden = useCallback(async () => {
    try {
      return await repository.vonBuch(buchId);
    } catch (fehler) {
      console.warn('Zitate konnten nicht geladen werden:', fehler);
      return [];
    }
  }, [repository, buchId]);

  useEffect(() => {
    let aktiv = true;
    void laden().then((z) => {
      if (aktiv) setZitate(z);
    });
    return () => {
      aktiv = false;
    };
    // Eine gesicherte oder gelöschte Figur ändert auch Zitate (REQ-197).
  }, [laden, figuren?.version]);

  const nachAenderung = async () => {
    setZitate(await laden());
    void figuren?.neuLaden();
    onGeaendert?.();
  };

  const sichern = async (werte: Zitatwerte) => {
    const aktuell = blatt;
    if (aktuell === null || aktuell.art === 'rueckfrage') return;
    const basis =
      aktuell.art === 'aendern'
        ? aktuell.zitat
        : { id: crypto.randomUUID(), buchId, angelegtAm: anlegeZeitpunkt(zitate ?? [], jetzt()) };
    setBlatt(null);
    try {
      await repository.speichern(zitatMitWerten(basis, werte));
    } catch (fehler) {
      console.warn('Zitat konnte nicht gespeichert werden:', fehler);
    }
    await nachAenderung();
  };

  const loeschen = async (zitat: Zitat) => {
    setBlatt(null);
    try {
      await repository.entfernen(zitat.id);
    } catch (fehler) {
      console.warn('Zitat konnte nicht gelöscht werden:', fehler);
    }
    await nachAenderung();
  };

  const liste = zitateSortiert(zitate ?? []);
  return (
    <>
    <section aria-label="Zitate" data-notizbuch-abschnitt="zitate">
      <div style={abschnittKopfStil}>
        <h2 data-abschnitt-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
          Zitate
        </h2>
        {liste.length > 0 ? (
          <button type="button" aria-label="Weiteres Zitat hinzufügen" data-zitat-plus="" onClick={() => setBlatt({ art: 'neu' })} style={plusStil}>
            <Icon datei="icon-plus.png" url={iconPlus} farbe={notizbuchFarbe('plusIcon')} groesse={20} />
          </button>
        ) : null}
      </div>
      {zitate === undefined ? null : liste.length === 0 ? (
        <div style={{ margin: `0 ${RAND}px` }}>
          <button type="button" data-pille-gestrichelt="" data-zitat-hinzufuegen="" onClick={() => setBlatt({ art: 'neu' })} style={gestricheltStil}>
            + Zitat hinzufügen
          </button>
        </div>
      ) : (
        <ul data-zitate="" {...stilRolle('karte')} style={listeStil}>
          {liste.map((z, i) => {
            const letzter = i === liste.length - 1;
            const { figurId } = z;
            const aendern = () => setBlatt({ art: 'aendern', zitat: z });
            const text = (
              <span data-zitat-text="" style={{ ...zitatTextStil, display: 'block' }}>
                {zitatAnzeige(z.text)}
              </span>
            );
            // Verknüpft und in diesem Band schon bekannt: Der Name öffnet die Karte, alles andere das Zitat (REQ-197).
            return figuren && figurId !== undefined && figuren.figuren.some((f) => f.id === figurId) ? (
              <li key={z.id} data-zitat={z.id} {...stilRolle('eintrag')} style={{ ...eintragStil(letzter), cursor: 'default' }}>
                <button type="button" onClick={aendern} style={{ ...eintragStil(true), padding: 0 }}>
                  {text}
                </button>
                <ZitatQuelle zitat={z} onSprecher={() => figuren.oeffnen({ art: 'figur', id: figurId })} />
              </li>
            ) : (
              <li key={z.id} data-zitat={z.id}>
                <button type="button" onClick={aendern} {...stilRolle('eintrag')} style={eintragStil(letzter)}>
                  {text}
                  <ZitatQuelle zitat={z} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {blatt?.art === 'neu' ? <BlattZitat figuren={figuren} onSichern={(w) => void sichern(w)} onSchliessen={() => setBlatt(null)} /> : null}
      {blatt?.art === 'aendern' ? (
        <BlattZitat
          start={blatt.zitat}
          figuren={figuren}
          onSichern={(w) => void sichern(w)}
          onLoeschen={() => setBlatt({ art: 'rueckfrage', zitat: blatt.zitat })}
          onSchliessen={() => setBlatt(null)}
        />
      ) : null}
      {blatt?.art === 'rueckfrage' ? (
        <BlattUnten titel="Zitat löschen?" onSchliessen={() => setBlatt(null)}>
          <p data-rueckfrage="" style={{ margin: `${abstand('s')} 0 0`, ...textstufe('text'), textAlign: 'center', color: fortschrittFarbe('blattUeberschrift') }}>
            Dieses Zitat wirklich löschen?
          </p>
          <button type="button" data-loeschen-bestaetigen="" onClick={() => void loeschen(blatt.zitat)} style={sichernStil}>
            Löschen
          </button>
          <button type="button" data-loeschen-abbrechen="" onClick={() => setBlatt(null)} style={abbrechenStil}>
            Abbrechen
          </button>
        </BlattUnten>
      ) : null}
    </section>
    {onBuchtext ? (
      <>
        <Buchtext feld="worumGehtEs" text={texte?.worumGehtEs} onSichern={onBuchtext} />
        <Buchtext feld="klappentext" text={texte?.klappentext} onSichern={onBuchtext} />
      </>
    ) : null}
    </>
  );
}
