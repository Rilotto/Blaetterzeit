// Bücher und Bilder für die Ansichten – ausschließlich über die Repository-Schnittstellen (ADR-0002, REQ-008, REQ-019, REQ-034).
// Die Bücher liegen dauerhaft im Repository. Demodaten werden nur eingespielt, wenn der Speicher leer ist,
// und gar nicht, wenn der Build-Schalter VITE_DEMODATEN=aus gesetzt ist (Sprint 04, Teil A).
import type { Buch } from '@/domain/buch';
import {
  createAnsichtRepository,
  createBingoRepository,
  createBookRepository,
  createEinstellungRepository,
  createFigurenRepository,
  createImageStore,
  createListenRepository,
  createProfilRepository,
  createZitatRepository,
  createRegalRepository,
  InMemoryFigurenRepository,
  InMemoryRegalRepository,
  type RegalRepository,
  type ProfilRepository,
  type ZitatRepository,
  type AnsichtRepository,
  type EinstellungRepository,
  type ListenRepository,
  type BingoRepository,
  type FigurenRepository,
  type BookRepository,
  type ImageStore,
} from '@/storage';
import { demoBuecher } from './demodaten';

let repository: BookRepository | undefined;
let befuellt: Promise<void> | undefined;
let bildspeicher: ImageStore | undefined;
let ansichtSpeicher: AnsichtRepository | undefined;
let listenSpeicher: ListenRepository | undefined;
let zitatSpeicher: ZitatRepository | undefined;
let profilSpeicher: ProfilRepository | undefined;
let bingoSpeicher: BingoRepository | undefined;
let figurenSpeicher: FigurenRepository | undefined;
let regalSpeicher: RegalRepository | undefined;
let einstellungSpeicher: EinstellungRepository | undefined;
const regalKopplung = new WeakMap<ListenRepository, RegalRepository>();
const figurenKopplung = new WeakMap<ListenRepository, FigurenRepository>();

/** Ob Demodaten eingespielt werden (Build-Schalter `VITE_DEMODATEN=aus` schaltet sie ab). */
export function demodatenAktiv(wert: string | undefined = import.meta.env.VITE_DEMODATEN): boolean {
  return wert?.trim().toLowerCase() !== 'aus';
}

/** Spielt die Demodaten ein, sofern aktiv und der Speicher leer ist. */
export async function demodatenEinspielen(repo: BookRepository, aktiv: boolean = demodatenAktiv()): Promise<void> {
  if (!aktiv || demoBuecher.length === 0) return;
  if ((await repo.list()).length > 0) return;
  for (const buch of demoBuecher) await repo.save(buch);
}

/** Buch-Repository der App (eine Instanz für alle Ansichten), ggf. mit Demodaten befüllt. */
export async function standardRepository(): Promise<BookRepository> {
  if (!repository || !befuellt) {
    const repo = createBookRepository();
    repository = repo;
    befuellt = demodatenEinspielen(repo).catch((fehler: unknown) => {
      console.warn('Demodaten konnten nicht eingespielt werden:', fehler);
    });
  }
  const repo = repository;
  await befuellt;
  return repo;
}

export async function ladeBuecher(): Promise<Buch[]> {
  return (await standardRepository()).list();
}

/** Ein Buch anhand seiner ID (UUID). */
export async function ladeBuch(id: string): Promise<Buch | undefined> {
  return (await standardRepository()).get(id);
}

/** Bildspeicher der App (eine Instanz für alle Ansichten). */
export function standardBildspeicher(): ImageStore {
  bildspeicher ??= createImageStore();
  return bildspeicher;
}

/** Speicher der gemerkten Ansicht je Liste (REQ-037), eine Instanz für alle Ansichten. */
export function standardAnsichtRepository(): AnsichtRepository {
  ansichtSpeicher ??= createAnsichtRepository();
  return ansichtSpeicher;
}

/** Listenspeicher der App (Sagas, Sammlungen, Bibliotheken; REQ-095), eine Instanz für alle Ansichten. */
export function standardListenRepository(): ListenRepository {
  listenSpeicher ??= createListenRepository();
  return listenSpeicher;
}

/** Zitatspeicher der App (REQ-105, REQ-106), eine Instanz für alle Ansichten. */
export function standardZitatRepository(): ZitatRepository {
  zitatSpeicher ??= createZitatRepository();
  return zitatSpeicher;
}

/** Speicher für Name und Jahresziel (REQ-107, REQ-104), eine Instanz für alle Ansichten. */
export function standardProfilRepository(): ProfilRepository {
  profilSpeicher ??= createProfilRepository();
  return profilSpeicher;
}

/** Bingospeicher der App (REQ-181), eine Instanz für alle Ansichten. */
export function standardBingoRepository(): BingoRepository {
  bingoSpeicher ??= createBingoRepository();
  return bingoSpeicher;
}

/** Einstellungsspeicher (z. B. Standard-Aussehen neuer Bibliotheken, REQ-148), eine Instanz für alle Ansichten. */
export function standardEinstellungRepository(): EinstellungRepository {
  einstellungSpeicher ??= createEinstellungRepository();
  return einstellungSpeicher;
}

/** Regalspeicher der App (Ausstellungsregale der Bibliotheken, REQ-131/REQ-132), eine Instanz für alle Ansichten. */
export function standardRegalRepository(): RegalRepository {
  regalSpeicher ??= createRegalRepository();
  return regalSpeicher;
}

/**
 * Liste und Regal sind eine Einheit (REQ-132): Zu jedem Listenspeicher gehört genau ein Regalspeicher. Zum
 * Listenspeicher der App gehört der Regalspeicher der App; ein in Tests ersetzter Listenspeicher bekommt einen
 * eigenen im Arbeitsspeicher, sofern nicht vorher mit `regalKoppeln` ein bestimmter zugeordnet wurde.
 */
export function regalRepositoryFuer(listen?: ListenRepository): RegalRepository {
  if (!listen) return standardRegalRepository();
  let r = regalKopplung.get(listen);
  if (!r) {
    r = listen === listenSpeicher ? standardRegalRepository() : new InMemoryRegalRepository();
    regalKopplung.set(listen, r);
  }
  return r;
}

/** Ordnet einem Listenspeicher seinen Regalspeicher zu (z. B. in Tests beide ersetzt). */
export function regalKoppeln(listen: ListenRepository, regal: RegalRepository): void {
  regalKopplung.set(listen, regal);
}

/** Speicher der Figuren und Orte (REQ-190), eine Instanz für alle Ansichten. */
export function standardFigurenRepository(): FigurenRepository {
  figurenSpeicher ??= createFigurenRepository();
  return figurenSpeicher;
}

/** Figurenspeicher zu einem Listenspeicher (Karten folgen den Sagas, REQ-190); in Tests wie bei `regalRepositoryFuer`. */
export function figurenRepositoryFuer(listen: ListenRepository): FigurenRepository {
  let f = figurenKopplung.get(listen);
  if (!f) {
    f = listen === listenSpeicher ? standardFigurenRepository() : new InMemoryFigurenRepository();
    figurenKopplung.set(listen, f);
  }
  return f;
}

/** Ordnet einem Listenspeicher seinen Figurenspeicher zu (z. B. in Tests beide ersetzt). */
export function figurenKoppeln(listen: ListenRepository, figuren: FigurenRepository): void {
  figurenKopplung.set(listen, figuren);
}
