import { useMemo, useState, type CSSProperties } from 'react';
import { neueBibliothekAusstatten } from '@/bibliothek/aussehen';
import { regalRepositoryFuer, standardEinstellungRepository } from '@/buecher/buchQuelle';
import BlattUnten from '@/buchdetails/BlattUnten';
import LeeresFenster from '@/fensterplatz/LeeresFenster';
import Himmelskopf from '@/fensterplatz/Himmelskopf';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import { bandText as bandAnzeige, type Buch } from '@/domain/buch';
import { anzahlJeListe, bandPruefen, listenArt, listenDerArt, neueListe, type Liste, type ListenArt, type Zugehoerigkeit } from '@/domain/listen';
import { anzahlText } from '@/domain/uebersicht';
import type { ListenRepository } from '@/storage';
import { listenFarbe, textstufe, kartenSchatten, bildschirmrandPx, abstand, stilRolle, ueberschrift, ueberschriftAttr } from '@/theme';
import { NeueListeEingabe } from './BlattZuListe';
import { BandFeld, Haekchen, PlusSchaltflaeche } from './gemeinsam';
import { ListenbildOderPlatzhalter } from './Listenbild';

interface Props {
  art: ListenArt;
  /** Buch im Kontext (aus den Buchdetails geöffnet): Häkchen und Feld „Band“ (REQ-097). Ohne Buch keine Häkchen. */
  buch?: Buch;
  listen: Liste[] | undefined;
  zug: Zugehoerigkeit[];
  /** Vorhandene Bücher (für die Anzahl); ohne Angabe zählen alle Zugehörigkeiten. */
  buecher?: Buch[];
  /** Listenbilder je Listen-ID (REQ-100); ohne Bild ein Platzhalter gleicher Größe. */
  listenbilder?: Record<string, string>;
  repository: ListenRepository;
  /** Bandnummer des Buches im Kontext speichern (REQ-112; undefined = keine). Ohne Angabe kein Feld „Band“. */
  onBandnummer?: (band: number | undefined) => Promise<void>;
  /** Nach jeder Änderung: Listen neu laden. */
  onGeaendert: () => Promise<void> | void;
  /** Name angetippt: geöffnete Liste (REQ-098). */
  onListeOeffnen: (liste: Liste) => void;
  /** Zurück-Pfeil; ohne Angabe keiner (z. B. als Ziel des Menüpunkts „Bibliothek“). */
  onZurueck?: () => void;
}

const kopfStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: abstand('m'),
  padding: `${abstand('l')} ${bildschirmrandPx}px 0`,
};

const ueberschriftStil: CSSProperties = {
  margin: 0,
  ...ueberschrift('seite'),
  fontWeight: 700,
  lineHeight: 1.2,
  color: listenFarbe('ueberschrift'),
};

const karteStil: CSSProperties = {
  boxSizing: 'border-box',
  margin: `${abstand('l')} ${bildschirmrandPx}px 0`,
  padding: `0 ${abstand('l')}`,
  borderRadius: '20px',
  boxShadow: kartenSchatten,
  backgroundColor: listenFarbe('karteFlaeche'),
  listStyle: 'none',
};

const zeileStil = (letzte: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  minHeight: '56px',
  padding: `${abstand('xs')} 0`,
  borderBottom: letzte ? 'none' : `1.5px solid ${listenFarbe('trennlinie')}`,
});

const nameKnopfStil: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  margin: 0,
  padding: `${abstand('s')} 0`,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/**
 * Listenübersicht einer Art (REQ-097): alle Listen A–Z mit Name und Anzahl der Bücher, „+“ für eine neue Liste;
 * mit Buch im Kontext zusätzlich Häkchen (sofort wirksam) und bei Sagas das Feld „Band“.
 */
export default function Listenuebersicht({ art, buch, listen, zug, buecher, listenbilder, repository, onBandnummer, onGeaendert, onListeOeffnen, onZurueck }: Props) {
  const texte = listenArt(art);
  const [neuOffen, setNeuOffen] = useState(false);
  // Eingabe im Feld „Band“; undefined = Bandnummer des Buches anzeigen (REQ-112).
  const [bandEingabe, setBandEingabe] = useState<string | undefined>(undefined);
  const [fehler, setFehler] = useState(false);
  const alle = listen === undefined ? undefined : listenDerArt(listen, art);
  const anzahl = useMemo(() => anzahlJeListe(zug, buecher ? new Set(buecher.map((b) => b.id)) : undefined), [zug, buecher]);
  const eigene = buch ? zug.filter((z) => z.buchId === buch.id) : [];

  const bandText = bandEingabe ?? (buch?.bandnummer !== undefined ? bandAnzeige(buch.bandnummer) : '');
  const mitBandFeld = Boolean(buch && onBandnummer && art === 'saga' && alle?.some((l) => eigene.some((z) => z.listeId === l.id)));

  const speichern = async (aktion: () => Promise<void>) => {
    try {
      await aktion();
    } catch (e) {
      console.warn('Liste konnte nicht gespeichert werden:', e);
    }
    await onGeaendert();
  };

  // Die Bandnummer gehört zum Buch (REQ-112): Häkchen setzen oder entfernen ändert sie nicht.
  const zuordnen = (listeId: string) => repository.zuordnen({ listeId, buchId: buch!.id });

  const umschalten = (l: Liste) => {
    if (!buch) return;
    const drin = eigene.some((z) => z.listeId === l.id);
    void speichern(async () => {
      if (!drin) return zuordnen(l.id);
      await repository.herausnehmen(l.id, buch.id);
      // Aus der Bibliothek genommen: auch aus dem Regal (REQ-132).
      await regalRepositoryFuer(repository).buchEntfernen(l.id, buch.id);
    });
  };

  /** Feld „Band“: gültige Eingaben werden sofort als Bandnummer des Buches übernommen (REQ-097, REQ-112). */
  const bandAendern = (wert: string) => {
    if (!buch || !onBandnummer) return;
    setBandEingabe(wert);
    // „3,“ ist eine angefangene Eingabe von „3,5“ (REQ-150): weder Fehler noch Speichern.
    if (/^\s*\d+[.,]\s*$/.test(wert)) {
      setFehler(false);
      return;
    }
    const p = bandPruefen(wert);
    setFehler(!p.ok);
    if (!p.ok) return;
    void speichern(() => onBandnummer(p.band));
  };

  const anlegen = (name: string) => {
    const l = neueListe(art, name);
    setNeuOffen(false);
    void speichern(async () => {
      await repository.listeSpeichern(l);
      // Neue Bibliothek: Regal mit dem Standard-Aussehen aus dem Profil (REQ-148).
      if (art === 'bibliothek') await neueBibliothekAusstatten(l.id, regalRepositoryFuer(repository), standardEinstellungRepository());
      // Aus den Buchdetails angelegt: sofort angehakt (REQ-097, AK-5).
      if (buch) await zuordnen(l.id);
    });
  };

  return (
    <section aria-label={texte.mehrzahl} data-listenuebersicht={art} data-mit-buch={buch ? 'true' : 'false'} style={{ paddingBottom: abstand('xl') }}>
      <Himmelskopf>
      {onZurueck ? <Kopfzeile onZurueck={onZurueck} /> : null}
      <header style={kopfStil}>
        <h1 {...ueberschriftAttr} {...stilRolle('seitentitel')} style={ueberschriftStil}>
          {texte.mehrzahl}
        </h1>
        <PlusSchaltflaeche beschriftung={texte.neu} onClick={() => setNeuOffen(true)} />
      </header>
      </Himmelskopf>
      {alle && alle.length > 0 ? (
        <ul {...stilRolle('karte')} style={karteStil}>
          {alle.map((l, i) => {
            const an = eigene.some((z) => z.listeId === l.id);
            return (
              <li key={l.id} data-liste-zeile={l.id} {...stilRolle('eintrag')} style={zeileStil(i === alle.length - 1)}>
                {buch ? <Haekchen listeId={l.id} name={l.name} an={an} onUmschalten={() => umschalten(l)} /> : null}
                <ListenbildOderPlatzhalter listeId={l.id} bild={listenbilder?.[l.id]} />
                <button type="button" data-liste-oeffnen={l.id} onClick={() => onListeOeffnen(l)} style={nameKnopfStil}>
                  <span data-liste-name="" style={{ ...textstufe('text'), fontWeight: 600, color: listenFarbe('name') }}>
                    {l.name}
                  </span>
                  <span style={{ ...textstufe('meta'), color: listenFarbe('anzahl') }}>{' · '}</span>
                  <span data-liste-anzahl="" style={{ ...textstufe('meta'), color: listenFarbe('anzahl') }}>
                    {anzahlText(anzahl.get(l.id) ?? 0)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : alle ? (
        <LeeresFenster />
      ) : null}
      {mitBandFeld ? (
        <div style={{ padding: `0 ${bildschirmrandPx}px` }}>
          <BandFeld wert={bandText} fehler={fehler} onWert={bandAendern} />
        </div>
      ) : null}
      {neuOffen ? (
        <BlattUnten titel={texte.neu} onSchliessen={() => setNeuOffen(false)}>
          <NeueListeEingabe platzhalter={texte.neu} onAnlegen={anlegen} />
        </BlattUnten>
      ) : null}
    </section>
  );
}
