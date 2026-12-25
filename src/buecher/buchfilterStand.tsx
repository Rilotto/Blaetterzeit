// Stand des Buchfilters (REQ-188): einer für alle Übersichten mit Trichter. Er liegt in der App über den Seiten, damit er
// den Wechsel des Reiters überlebt, und wird bewusst nicht gespeichert.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AUSWAHL_TEXTE } from '@/auswahl/texte';
import { LEERER_FILTER, type Buchfilter } from '@/domain/buchfilter';
import { katalogAusText, standardKatalog, type Katalog, type KatalogArt } from '@/domain/katalog';
import type { EinstellungRepository } from '@/storage';

type Filterzustand = [Buchfilter, (neu: Buchfilter) => void];
const Kontext = createContext<Filterzustand | null>(null);

export function BuchfilterAnbieter({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<Buchfilter>(LEERER_FILTER);
  const wert = useMemo<Filterzustand>(() => [filter, setFilter], [filter]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

export type Kataloge = Record<KatalogArt, Katalog>;

/** Was eine Übersicht zum Filtern braucht. */
export interface BuchfilterStand {
  filter: Buchfilter;
  onFilter: (neu: Buchfilter) => void;
  /** Listen der Genres, Tropes und Inhaltswarnungen für die Reihenfolge der Werte (REQ-170). */
  kataloge: Kataloge;
}

const ARTEN: readonly KatalogArt[] = ['genres', 'tropes', 'inhaltswarnungen'];
const katalogeAus = (texte: readonly (string | undefined)[]): Kataloge =>
  Object.fromEntries(ARTEN.map((art, i) => [art, katalogAusText(art, texte[i])])) as Kataloge;
const STANDARD_KATALOGE = Object.fromEntries(ARTEN.map((art) => [art, standardKatalog(art)])) as Kataloge;

/**
 * Buchfilter der App, ohne Anbieter (einzelne Seite in Tests) nur für diese Seite. `aktiv`: Die Übersicht ist zu sehen;
 * wird sie es wieder, z. B. nach den Buchdetails, werden die Listen neu gelesen.
 */
export function useBuchfilter(einstellungen: EinstellungRepository, aktiv: boolean): BuchfilterStand {
  const eigener = useState<Buchfilter>(LEERER_FILTER);
  const [filter, onFilter] = useContext(Kontext) ?? eigener;
  const [kataloge, setKataloge] = useState(STANDARD_KATALOGE);
  useEffect(() => {
    if (!aktiv) return;
    let laeuft = true;
    void Promise.all(ARTEN.map((art) => einstellungen.lesen(AUSWAHL_TEXTE[art].schluessel).catch(() => undefined))).then((texte) => {
      if (laeuft) setKataloge(katalogeAus(texte));
    });
    return () => {
      laeuft = false;
    };
  }, [einstellungen, aktiv]);
  return { filter, onFilter, kataloge };
}
