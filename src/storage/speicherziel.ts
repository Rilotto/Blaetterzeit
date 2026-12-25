export interface RueckfallOptionen {
  /** Meldung eines Fehlers beim Einrichten (z. B. ins Protokoll). */
  beiFehler?: (fehler: unknown) => void;
  /**
   * Android-App (REQ-189): kein Ausweichen auf den Arbeitsspeicher. Zugriffe scheitern dann sichtbar, und der nächste
   * Zugriff richtet den Speicher neu ein.
   */
  nurDauerhaft?: boolean;
}

/**
 * Richtet einen dauerhaften Speicher sofort ein und liefert den Zugriff darauf. Schlägt das im Web fehl, dient bis zum
 * nächsten Neuladen der Arbeitsspeicher (REQ-034, AK-7).
 */
export function speicherziel<T>(einrichten: () => Promise<T>, arbeitsspeicher: () => T, optionen: RueckfallOptionen = {}): () => Promise<T> {
  let ziel: Promise<T> | undefined;
  const holen = (): Promise<T> => {
    if (ziel) return ziel;
    const neu = (async () => {
      try {
        return await einrichten();
      } catch (fehler) {
        optionen.beiFehler?.(fehler);
        if (optionen.nurDauerhaft) throw fehler;
        return arbeitsspeicher();
      }
    })();
    ziel = neu;
    // Einen gescheiterten Versuch nicht festhalten.
    neu.catch(() => {
      if (ziel === neu) ziel = undefined;
    });
    return neu;
  };
  void holen();
  return holen;
}
