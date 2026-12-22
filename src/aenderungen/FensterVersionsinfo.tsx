import BlattUnten from '@/buchdetails/BlattUnten';
import { AENDERUNGEN, versionVergleichen } from '@/domain/aenderungen';
import AenderungsListe from './AenderungsListe';

/** Fenster „Versionsinfo“ (REQ-166): Änderungen aller Versionen mit Eintrag, neueste oben, im gewählten Farbdesign. */
export default function FensterVersionsinfo({ onSchliessen }: { onSchliessen: () => void }) {
  const versionen = [...AENDERUNGEN].sort((a, b) => versionVergleichen(b.version, a.version));
  return (
    <BlattUnten titel="Versionsinfo" onSchliessen={onSchliessen} nurInhaltScrollt>
      <AenderungsListe versionen={versionen} />
    </BlattUnten>
  );
}
