/**
 * Reihenfolgen, die der Nutzer per Griff ändert (REQ-155, REQ-178, REQ-180). Reine Logik ohne UI und Speicher.
 */

/**
 * Einträge in der gespeicherten Reihenfolge: unbekannte und doppelte IDs fallen weg, Einträge ohne gespeicherten
 * Platz (z. B. neu ergänzte) kommen in Listenreihenfolge ans Ende.
 */
export function nachReihenfolge<T extends { id: string }>(liste: readonly T[], reihenfolge: readonly string[]): T[] {
  const nachId = new Map(liste.map((a) => [a.id, a]));
  const ergebnis = new Set<T>();
  for (const id of reihenfolge) {
    const a = nachId.get(id);
    if (a) ergebnis.add(a);
  }
  for (const a of liste) ergebnis.add(a);
  return [...ergebnis];
}

/** Verschiebt das Element an `von` an die Stelle `nach` (beide Indizes in der Ausgangsliste). */
export function verschieben<T>(liste: readonly T[], von: number, nach: number): T[] {
  const neu = [...liste];
  if (von < 0 || von >= neu.length || nach < 0 || nach >= neu.length) return neu;
  const [element] = neu.splice(von, 1);
  neu.splice(nach, 0, element);
  return neu;
}

/** Zielplatz der gezogenen Zeile: sie überholt eine Nachbarzeile, sobald sie deren halben Platz überstrichen hat. */
export function zielIndex(raster: readonly number[], von: number, versatz: number): number {
  let ziel = von;
  let strecke = 0;
  if (versatz > 0) {
    for (let i = von + 1; i < raster.length && versatz > strecke + raster[i] / 2; i++) {
      ziel = i;
      strecke += raster[i];
    }
  } else if (versatz < 0) {
    for (let i = von - 1; i >= 0 && -versatz > strecke + raster[i] / 2; i--) {
      ziel = i;
      strecke += raster[i];
    }
  }
  return ziel;
}
