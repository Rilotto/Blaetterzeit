import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { blattHinweisStil, sichernStil } from '@/buchdetails/BlattUnten';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import Symbolbild from '@/components/Symbolbild';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { rezensionFarbe, stilRolle } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, schliessenStil, titelStil } from './blattStil';

/** Hinweis, wenn der letzte Haken entfernt werden soll (REQ-114 AK-5, REQ-178 AK-5). */
export const MINDESTENS_EINER_HINWEIS = 'Mindestens ein Abschnitt muss sichtbar sein';
/** So lange bleibt der Hinweis sichtbar. */
export const HINWEIS_MS = 2500;

type Attribute = Record<string, string>;

interface Props {
  titel: string;
  attribute: { hintergrund: Attribute; blatt: Attribute; titel: Attribute; schliessen: Attribute; speichern: Attribute; hinweis: Attribute };
  /** Hinweis „Mindestens ein Abschnitt …“ sichtbar (siehe `useHakenEntwurf`). */
  hinweis: boolean;
  /** Ob der gespeicherte Stand schon geladen ist; vorher ist „Speichern“ ohne Wirkung. */
  geladen: boolean;
  onSpeichern: () => void;
  /** Schließen ohne Speichern (X, Zurück-Taste, Herunterziehen, Tippen außerhalb). */
  onSchliessen: () => void;
  children: ReactNode;
}

/** Rahmen der Blätter „„Für dich“ anpassen“ (REQ-114) und „Deine Startseite“ (REQ-178). */
export default function AnpassenBlatt({ titel, attribute, hinweis, geladen, onSpeichern, onSchliessen, children }: Props) {
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });
  const schliessen = () => {
    verlassen();
    onSchliessen();
  };
  const speichern = () => {
    // Vor dem Laden der gespeicherten Auswahl nichts überschreiben.
    if (!geladen) return;
    verlassen();
    onSpeichern();
  };

  const zugStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    zug.current = { start: e.clientY, strecke: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const zugBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    zug.current.strecke = Math.max(0, e.clientY - zug.current.start);
    setVersatz(zug.current.strecke);
  };
  const zugEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    const strecke = Math.max(zug.current.strecke, e.clientY - zug.current.start);
    zug.current = null;
    // Bloßes Antippen (Strecke unter der Schwelle) schließt nicht (REQ-114, AK-8).
    if (Number.isFinite(strecke) && strecke >= SCHREIBFENSTER_ZUG_SCHWELLE) {
      schliessen();
      return;
    }
    setVersatz(0);
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };

  return (
    <>
      <div {...attribute.hintergrund} onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label={titel} {...attribute.blatt} {...stilRolle('blatt')} style={fensterStil(versatz)}>
        <div
          data-ziehgriff=""
          onPointerDown={zugStart}
          onPointerMove={zugBewegen}
          onPointerUp={zugEnde}
          onPointerCancel={zugAbbrechen}
          style={griffBereichStil}
        >
          <span style={griffStil} />
        </div>
        <div style={kopfStil}>
          <h2 {...attribute.titel} style={titelStil}>
            {titel}
          </h2>
          <button type="button" aria-label="Schließen" {...attribute.schliessen} onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>
        {children}
        {hinweis ? (
          <p role="status" {...attribute.hinweis} style={hinweisStil}>
            {MINDESTENS_EINER_HINWEIS}
          </p>
        ) : null}
        <button type="button" {...attribute.speichern} aria-disabled={!geladen} onClick={speichern} style={sichernStil}>
          Speichern
        </button>
      </div>
    </>
  );
}

const hinweisStil: CSSProperties = { ...blattHinweisStil, textAlign: 'center' };

/**
 * Entwurf der Haken: Solange der Nutzer nichts geändert hat, gilt die (ggf. später geladene) gespeicherte Auswahl.
 * Der letzte Haken lässt sich nicht entfernen; stattdessen erscheint kurz der Hinweis.
 */
export function useHakenEntwurf(gespeichert: readonly string[]): { an: (id: string) => boolean; umschalten: (id: string) => void; hinweis: boolean } {
  const [geaendert, setGeaendert] = useState<ReadonlySet<string> | null>(null);
  const [hinweis, setHinweis] = useState(0);
  const entwurf = geaendert ?? new Set(gespeichert);
  useEffect(() => {
    if (hinweis === 0) return;
    const t = setTimeout(() => setHinweis(0), HINWEIS_MS);
    return () => clearTimeout(t);
  }, [hinweis]);
  const umschalten = (id: string) => {
    if (entwurf.has(id) && entwurf.size <= 1) {
      setHinweis((n) => n + 1);
      return;
    }
    const neu = new Set(entwurf);
    if (!neu.delete(id)) neu.add(id);
    setGeaendert(neu);
  };
  return { an: (id) => entwurf.has(id), umschalten, hinweis: hinweis > 0 };
}
