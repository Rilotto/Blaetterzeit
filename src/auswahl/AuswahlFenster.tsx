import { useEffect, useMemo, useRef, useState } from 'react';
import { Ceo } from '@/bibliothek/Symbole';
import BlattUnten from '@/buchdetails/BlattUnten';
import type { Buch } from '@/domain/buch';
import {
  ALLGEMEIN_ID,
  OBERGRENZE,
  abschnittHinzufuegen,
  abschnittLoeschen,
  abschnittUmbenennen,
  abschnittVon,
  alleEintraege,
  buchEintragErsetzen,
  eintragHinzufuegen,
  eintragLoeschen,
  eintragUmbenennen,
  eintragVerschieben,
  findeAbschnitt,
  findeEintrag,
  haeufigGenutzt,
  katalogAlsText,
  katalogAusText,
  katalogMitBuechern,
  nameBereinigen,
  sortiertAZ,
  sucheEintraege,
  verwendung,
  type Katalog,
  type KatalogArt,
} from '@/domain/katalog';
import type { EinstellungRepository } from '@/storage';
import { abstand, auswahlFarbe, stilRolle, textstufe } from '@/theme';
import BearbeitenFenster from './BearbeitenFenster';
import EintragFenster, { type EintragAngaben } from './EintragFenster';
import FavoritenFenster from './FavoritenFenster';
import { AbschnittKnopf, EintragPillen, Fuss, Pille, Suchfeld, angezeigt, breiteFlaecheStil, kopfzeileStil, textKnopfStil, ueberschriftStil } from './bausteine';
import { AUSWAHL_TEXTE, KEINE_WARNUNGEN_KNOPF, zaehlerText } from './texte';

interface Props {
  art: KatalogArt;
  buch: Buch;
  einstellungen: EinstellungRepository;
  /** Alle Bücher im gespeicherten Stand, nach ausstehenden Änderungen. */
  buecherLaden: () => Promise<Buch[]>;
  /**
   * Ändert alle betroffenen Bücher einschließlich der geöffneten Buchdetails und speichert danach über `abschluss` die
   * Liste (REQ-173). Schlägt etwas fehl, bleibt alles beim Alten und das Ergebnis wird abgelehnt.
   */
  buecherAendern: (aendern: (b: Buch) => Buch, abschluss: () => Promise<void>) => Promise<void>;
  /** „Sichern“: Auswahl beim Buch speichern; `keineWarnungen` nur bei Inhaltswarnungen (REQ-174). */
  onSichern: (namen: string[], keineWarnungen: boolean) => void;
  onSchliessen: () => void;
}

const gleicheListe = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((n, i) => n === b[i]);

/** Schreibweise der Liste, wenn der Eintrag dort nur anders geschrieben ist. */
const inListenschreibweise = (k: Katalog, namen: readonly string[]): string[] => [...new Set(namen.map((n) => findeEintrag(k, n) ?? n))];

/** Auswahlfenster für Genres, Tropes und Inhaltswarnungen (REQ-170 bis REQ-174). */
export default function AuswahlFenster({ art, buch, einstellungen, buecherLaden, buecherAendern, onSichern, onSchliessen }: Props) {
  const texte = AUSWAHL_TEXTE[art];
  const grenze = OBERGRENZE[art] ?? Infinity;
  /** Gespeicherte Liste ohne die nur bei Büchern vorhandenen Einträge; undefined, solange geladen wird. */
  const [liste, setListe] = useState<Katalog | undefined>(undefined);
  const [buecher, setBuecher] = useState<Buch[]>([]);
  const [auswahl, setAuswahl] = useState<string[]>(() => buch[art] ?? []);
  const [keine, setKeine] = useState(buch.keineWarnungen === true);
  const [offen, setOffen] = useState<ReadonlySet<string>>(new Set());
  const [suche, setSuche] = useState('');
  const [fenster, setFenster] = useState<'favoriten' | 'bearbeiten' | 'neu' | null>(null);
  const [zuletztNeu, setZuletztNeu] = useState<string | null>(null);
  const alleBereich = useRef<HTMLElement>(null);
  const beimOeffnen = useRef({ art, buch, einstellungen, buecherLaden });

  useEffect(() => {
    let aktiv = true;
    const { art: a, buch: b, einstellungen: e, buecherLaden: laden } = beimOeffnen.current;
    void Promise.all([
      e.lesen(AUSWAHL_TEXTE[a].schluessel).catch(() => undefined),
      laden().catch((fehler: unknown) => {
        console.warn('Bücher konnten nicht geladen werden:', fehler);
        return [b];
      }),
    ]).then(([text, alle]) => {
      if (!aktiv) return;
      const k = katalogAusText(a, text);
      const mitBuch = katalogMitBuechern(k, a, [...alle, b]);
      const gewaehlt = inListenschreibweise(mitBuch, b[a] ?? []);
      setListe(k);
      setBuecher(alle);
      setAuswahl(gewaehlt);
      setOffen(new Set(gewaehlt.map((n) => abschnittVon(mitBuch, n) ?? ALLGEMEIN_ID)));
    });
    return () => {
      aktiv = false;
    };
  }, []);

  // Neu angelegter Eintrag: in „Alle“ sichtbar machen.
  useEffect(() => {
    if (zuletztNeu === null) return;
    for (const p of alleBereich.current?.querySelectorAll('[data-auswahl-pille]') ?? []) {
      if (p.getAttribute('data-auswahl-pille') === zuletztNeu) p.scrollIntoView?.({ block: 'center' });
    }
  }, [zuletztNeu]);

  // Mit Einträgen, die nur bei Büchern stehen (AK-10).
  const katalog = useMemo(() => (liste ? katalogMitBuechern(liste, art, [...buecher, buch]) : undefined), [liste, art, buecher, buch]);
  const haeufig = useMemo(() => (katalog ? inListenschreibweise(katalog, haeufigGenutzt(art, buecher)) : []), [katalog, art, buecher]);
  const anzahl = useMemo(() => verwendung(art, buecher), [art, buecher]);

  const listeSpeichern = (k: Katalog) => einstellungen.speichern(texte.schluessel, katalogAlsText(k));
  const listeAendern = async (k: Katalog): Promise<boolean> => {
    try {
      await listeSpeichern(k);
    } catch (fehler: unknown) {
      console.warn('Liste konnte nicht gespeichert werden:', fehler);
      return false;
    }
    setListe(k);
    return true;
  };

  /** Umbenennen bzw. Entfernen (`neu` undefined) in Büchern, Liste und laufender Auswahl; schlägt es fehl, ändert sich nichts. */
  const ueberallErsetzen = async (alt: string, neu: string | undefined, k: Katalog): Promise<boolean> => {
    const aendern = (b: Buch) => buchEintragErsetzen(b, art, alt, neu);
    try {
      await buecherAendern(aendern, () => listeSpeichern(k));
    } catch (fehler: unknown) {
      console.warn('Eintrag konnte nicht geändert werden:', fehler);
      return false;
    }
    setListe(k);
    setBuecher((bs) => bs.map(aendern));
    setAuswahl((namen) => [...new Set(namen.flatMap((n) => (n !== alt ? [n] : neu === undefined ? [] : [neu])))]);
    return true;
  };

  /** Liste mit dem gewählten bzw. neu angelegten Abschnitt und dessen Kennung. */
  const abschnittFuer = (k: Katalog, { abschnittId, neuerAbschnitt }: EintragAngaben): { katalog: Katalog; id: string } =>
    neuerAbschnitt === undefined ? { katalog: k, id: abschnittId ?? ALLGEMEIN_ID } : abschnittHinzufuegen(k, neuerAbschnitt);

  const anlegen = async (angaben: EintragAngaben): Promise<boolean> => {
    if (!liste) return false;
    const { katalog: mitAbschnitt, id } = abschnittFuer(liste, angaben);
    if (!(await listeAendern(eintragHinzufuegen(mitAbschnitt, angaben.name, id)))) return false;
    if (auswahl.length < grenze) {
      setAuswahl((alt) => (alt.includes(angaben.name) ? alt : [...alt, angaben.name]));
      setKeine(false);
    }
    setOffen((alt) => new Set(alt).add(id));
    setSuche('');
    setFenster(null);
    setZuletztNeu(angaben.name);
    return true;
  };

  if (liste === undefined || katalog === undefined) {
    return (
      <BlattUnten titel={texte.titel} onSchliessen={onSchliessen} nurInhaltScrollt hoch attribute={{ 'data-auswahl-fenster': art }}>
        {null}
      </BlattUnten>
    );
  }

  const eintragAendern = async (alt: string, angaben: EintragAngaben): Promise<boolean> => {
    // Ein nur bei Büchern vorhandener Eintrag wird dabei in die Liste aufgenommen.
    const { katalog: mitAbschnitt, id } = abschnittFuer(eintragHinzufuegen(liste, alt), angaben);
    const verschoben = texte.mitAbschnitten ? eintragVerschieben(mitAbschnitt, alt, id) : mitAbschnitt;
    const k = eintragUmbenennen(verschoben, alt, angaben.name);
    return angaben.name === alt ? listeAendern(k) : ueberallErsetzen(alt, angaben.name, k);
  };

  // Sofort anzeigen, damit ein schneller zweiter Tipp vom neuen Stand ausgeht.
  const azUmschalten = () => {
    const k = { ...liste, az: !liste.az };
    setListe(k);
    void listeSpeichern(k).catch((fehler: unknown) => console.warn('Liste konnte nicht gespeichert werden:', fehler));
  };

  const antippen = (name: string) => {
    if (auswahl.includes(name)) {
      setAuswahl(auswahl.filter((n) => n !== name));
    } else if (auswahl.length < grenze) {
      setAuswahl([...auswahl, name]);
      setKeine(false);
    }
  };

  const pillen = { gewaehlt: new Set(auswahl), voll: auswahl.length >= grenze, onAntippen: antippen };
  const unveraendert = gleicheListe(auswahl, inListenschreibweise(katalog, buch[art] ?? [])) && keine === (buch.keineWarnungen === true);
  const neuerName = nameBereinigen(suche);

  return (
    <>
      <BlattUnten
        titel={texte.titel}
        onSchliessen={onSchliessen}
        nurInhaltScrollt
        hoch
        attribute={{ 'data-auswahl-fenster': art }}
        oben={<Suchfeld beschriftung={`${texte.einzahl} suchen oder hinzufügen`} wert={suche} onWert={setSuche} />}
        fuss={<Fuss zaehler={zaehlerText(art, auswahl.length)} knopf="Sichern" gesperrt={unveraendert} onAntippen={() => onSichern(auswahl, keine)} />}
      >
        {neuerName ? (
          <section data-auswahl-bereich="treffer">
            {findeEintrag(katalog, neuerName) === undefined ? (
              // Die ganze Zeile ist antippbar; ein Tipp auf „+“ erreicht sie ebenfalls.
              <div
                data-auswahl-hinzufuegen=""
                onClick={() => (texte.mitAbschnitten ? setFenster('neu') : void anlegen({ name: neuerName }))}
                style={{ ...breiteFlaecheStil(false), justifyContent: 'space-between', marginBottom: abstand('m') }}
              >
                <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{`„${neuerName}“ hinzufügen`}</span>
                <button type="button" aria-label={`„${neuerName}“ hinzufügen`} style={{ ...textKnopfStil, flex: '0 0 auto' }}>
                  <Ceo name="plus" farbe={auswahlFarbe('aktion')} groesse={16} />
                </button>
              </div>
            ) : null}
            <EintragPillen namen={sucheEintraege(katalog, suche)} {...pillen} />
          </section>
        ) : (
          <>
            {art === 'inhaltswarnungen' ? (
              <button
                type="button"
                data-keine-warnungen=""
                aria-pressed={keine}
                {...stilRolle('reiter')}
                onClick={() => {
                  if (!keine) setAuswahl([]);
                  setKeine(!keine);
                }}
                style={{ ...breiteFlaecheStil(keine), marginBottom: abstand('l') }}
              >
                {KEINE_WARNUNGEN_KNOPF}
              </button>
            ) : null}
            <section data-auswahl-bereich="favoriten">
              <div style={kopfzeileStil}>
                <h3 style={ueberschriftStil}>Favoriten</h3>
                <button type="button" onClick={() => setFenster('favoriten')} style={textKnopfStil}>
                  Auswählen
                </button>
              </div>
              <EintragPillen namen={katalog.favoriten} {...pillen} />
            </section>
            {haeufig.length > 0 ? (
              <section data-auswahl-bereich="haeufig" style={{ marginTop: abstand('l') }}>
                <div style={kopfzeileStil}>
                  <h3 style={ueberschriftStil}>Häufig genutzt</h3>
                </div>
                <EintragPillen namen={haeufig} {...pillen} />
              </section>
            ) : null}
            <section ref={alleBereich} data-auswahl-bereich="alle" style={{ marginTop: abstand('l') }}>
              <div style={kopfzeileStil}>
                <h3 style={ueberschriftStil}>Alle</h3>
                <span style={{ display: 'flex', alignItems: 'center', gap: abstand('l') }}>
                  <Pille an={katalog.az} attribute={{ 'data-auswahl-az': '' }} onAntippen={azUmschalten}>
                    <span style={textstufe('meta')}>A–Z</span>
                  </Pille>
                  <button type="button" onClick={() => setFenster('bearbeiten')} style={textKnopfStil}>
                    Bearbeiten
                  </button>
                </span>
              </div>
              {texte.mitAbschnitten ? (
                katalog.abschnitte
                  .filter((a) => a.eintraege.length > 0)
                  .map((a) => {
                    const auf = offen.has(a.id);
                    return (
                      <section key={a.id} data-auswahl-abschnitt={a.id} style={auf ? { paddingBottom: abstand('m') } : undefined}>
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
                        {auf ? <EintragPillen namen={angezeigt(katalog, a)} {...pillen} /> : null}
                      </section>
                    );
                  })
              ) : (
                <EintragPillen namen={katalog.az ? sortiertAZ(alleEintraege(katalog)) : alleEintraege(katalog)} {...pillen} />
              )}
            </section>
          </>
        )}
      </BlattUnten>
      {fenster === 'favoriten' ? (
        <FavoritenFenster
          art={art}
          katalog={katalog}
          onSichern={(favoriten) => {
            setFenster(null);
            // Nur bei Büchern vorhandene Favoriten in die Liste aufnehmen, sonst verschwänden sie mit dem Buch.
            void listeAendern({ ...favoriten.reduce((k, n) => eintragHinzufuegen(k, n), liste), favoriten });
          }}
          onSchliessen={() => setFenster(null)}
        />
      ) : null}
      {fenster === 'bearbeiten' ? (
        <BearbeitenFenster
          art={art}
          katalog={katalog}
          liste={liste}
          anzahl={anzahl}
          onEintragAendern={eintragAendern}
          onEintragLoeschen={(name) => ueberallErsetzen(name, undefined, eintragLoeschen(liste, name))}
          onAbschnittNeu={(name) => listeAendern(abschnittHinzufuegen(liste, name).katalog)}
          onAbschnittAendern={(id, name) => listeAendern(abschnittUmbenennen(liste, id, name))}
          onAbschnittLoeschen={(id) => listeAendern(abschnittLoeschen(liste, id))}
          onSchliessen={() => setFenster(null)}
        />
      ) : null}
      {fenster === 'neu' ? (
        <EintragFenster
          ebene={1}
          titel={texte.neu}
          knopf="Hinzufügen"
          startName={neuerName}
          abschnitte={katalog.abschnitte}
          startAbschnitt={ALLGEMEIN_ID}
          nameBelegt={(n) => findeEintrag(katalog, n) !== undefined}
          abschnittBelegt={(n) => findeAbschnitt(katalog, n) !== undefined}
          onFertig={anlegen}
          onSchliessen={() => setFenster(null)}
        />
      ) : null}
    </>
  );
}
