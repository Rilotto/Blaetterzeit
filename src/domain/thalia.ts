/**
 * „Bei Thalia ansehen“ (REQ-161): Suchbegriff und Adresse der Thalia-Suche. Reine Logik ohne UI.
 * An Thalia geht ausschließlich der Suchbegriff (REQ-161, AK-6).
 */
import { autorText, type Autorname } from './autor';

/** Adresse der Thalia-Suche; der Suchbegriff wird URL-kodiert angehängt. Zentral, auf Zuruf änderbar (Auslegung). */
export const THALIA_SUCHE_URL = 'https://www.thalia.de/suche?sq=';

/** Beschriftung des Eintrags (Auswahlmenü der Buchdetails, Reiter „Foto“ der Bearbeitungsleiste). */
export const THALIA_TEXT = 'Bei Thalia ansehen';

/**
 * Suchbegriff (REQ-161, Regel wie REQ-118): ISBN ohne Bindestriche und Leerzeichen, sonst Titel und Autor
 * („Vorname Nachname“) durch ein Leerzeichen getrennt, ohne Autor nur der Titel.
 */
export function thaliaSuchbegriff(buch: { isbn?: string; titel?: string } & Autorname): string {
  const isbn = (buch.isbn ?? '').replace(/[\s-]/g, '');
  if (isbn) return isbn;
  return [buch.titel, autorText(buch)]
    .map((w) => w?.trim() ?? '')
    .filter((w) => w !== '')
    .join(' ');
}

/** Vollständige Adresse der Thalia-Suche für ein Buch. */
export const thaliaAdresse = (buch: { isbn?: string; titel?: string } & Autorname): string =>
  THALIA_SUCHE_URL + encodeURIComponent(thaliaSuchbegriff(buch));
