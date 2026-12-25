/**
 * Vorschläge des Würfels (REQ-181), Text und Emoji unverändert aus sprints/sprint-18/bingo-aufgaben.txt.
 * Als JSON, damit Anzeigetexte wie „High Fantasy“ nicht als Schriftfamilie gelten (Quelltextprüfung REQ-003).
 */
import aufgaben from './bingoAufgaben.json';

export interface BingoAufgabe {
  gruppe: string;
  emoji: string;
  text: string;
}

export const BINGO_AUFGABEN: readonly BingoAufgabe[] = aufgaben;
