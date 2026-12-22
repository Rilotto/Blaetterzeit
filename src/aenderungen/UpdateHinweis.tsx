import { useEffect, useState } from 'react';
import { demoBuecher } from '@/buecher/demodaten';
import { ladeBuecher, standardProfilRepository } from '@/buecher/buchQuelle';
import { AENDERUNGEN, type VersionsAenderungen } from '@/domain/aenderungen';
import { APP_VERSION } from '@/plattform/version';
import type { EinstellungRepository } from '@/storage';
import UpdateFenster from './UpdateFenster';
import { GESEHENE_VERSION_SCHLUESSEL, updatePruefen, type Einstellungsstand } from './updatePruefen';

const nameLesen = async (): Promise<string | undefined> => {
  try {
    return await standardProfilRepository().nameLesen();
  } catch (fehler) {
    console.warn('Name nicht lesbar:', fehler);
    return undefined;
  }
};

/** Eigene Bücher oder ein Name im Profil; automatisch eingespielte Demodaten zählen nicht (REQ-165). */
async function nutzerdatenVorhanden(): Promise<boolean> {
  const demo = new Set(demoBuecher.map((b) => b.id));
  if ((await ladeBuecher()).some((b) => !demo.has(b.id))) return true;
  return (await nameLesen()) !== undefined;
}

interface Props {
  einstellungen: EinstellungRepository;
  /** Beim Start gelesener Stand, bevor die App selbst Einstellungen schreibt. */
  stand: Promise<Einstellungsstand>;
}

/**
 * Zeigt nach einem Update das Update-Fenster (REQ-165). Die Version gilt erst nach dem Schließen als gesehen. Lässt sich
 * der Stand nicht lesen, startet die App ohne Fenster, und es wird nichts gespeichert.
 */
export default function UpdateHinweis({ einstellungen, stand }: Props) {
  const [anzeige, setAnzeige] = useState<{ name?: string; versionen: VersionsAenderungen[] } | null>(null);

  const merken = () =>
    void einstellungen
      .speichern(GESEHENE_VERSION_SCHLUESSEL, APP_VERSION)
      .catch((f: unknown) => console.warn('Gesehene Version nicht gespeichert:', f));

  useEffect(() => {
    let aktiv = true;
    void (async () => {
      const { versionen, sofortMerken } = await updatePruefen(await stand, nutzerdatenVorhanden, APP_VERSION, AENDERUNGEN);
      if (sofortMerken) await einstellungen.speichern(GESEHENE_VERSION_SCHLUESSEL, APP_VERSION);
      if (versionen.length === 0) return;
      const name = await nameLesen();
      if (aktiv) setAnzeige({ name, versionen });
    })().catch((fehler: unknown) => console.warn('Update-Hinweis nicht verfügbar:', fehler));
    return () => {
      aktiv = false;
    };
  }, [einstellungen, stand]);

  if (!anzeige) return null;
  return (
    <UpdateFenster
      name={anzeige.name}
      versionen={anzeige.versionen}
      onSchliessen={() => {
        setAnzeige(null);
        merken();
      }}
    />
  );
}
