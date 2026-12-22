import { beforeEach, describe, expect, it } from 'vitest';
import type { Bildvorlage, ImageStore } from '@/storage/ImageStore';

export interface ImageStoreUmgebung {
  store: ImageStore;
  /** Simuliert einen Neustart: neue Instanz auf demselben dauerhaften Speicher (falls vorhanden). */
  neustart?: () => Promise<ImageStore>;
}

const BUCH_A = '6a1c2d0e-1b2c-4d3e-8f40-0a1b2c3d4e5f';
const BUCH_B = '7b2d3e1f-2c3d-4e4f-9a51-1b2c3d4e5f60';
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP8=';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG2 = 'data:image/png;base64,AAAA';
const MIT_ECKEN: Bildvorlage = {
  bild: PNG,
  ecken: [
    { x: 0.1, y: 0.05 },
    { x: 0.9, y: 0.123456789 },
    { x: 1, y: 1 },
    { x: 0, y: 0.95 },
  ],
};

/**
 * Vertragstest für JEDE ImageStore-Implementierung (ADR-0002, REQ-019).
 */
export function runImageStoreContract(name: string, erzeugen: () => Promise<ImageStoreUmgebung> | ImageStoreUmgebung) {
  describe(`ImageStore-Vertrag: ${name}`, () => {
    let u: ImageStoreUmgebung;
    let store: ImageStore;
    beforeEach(async () => {
      u = await erzeugen();
      store = u.store;
    });

    it('liefert undefined, wenn kein Bild hinterlegt ist', async () => {
      expect(await store.get(BUCH_A, 'cover')).toBeUndefined();
    });

    it('speichert und liest ein Bild unverändert', async () => {
      await store.put(BUCH_A, 'cover', JPEG);
      expect(await store.get(BUCH_A, 'cover')).toBe(JPEG);
    });

    it('trennt Bereiche und Bücher', async () => {
      await store.put(BUCH_A, 'ruecken', JPEG);
      await store.put(BUCH_B, 'schnitt', PNG);
      expect(await store.get(BUCH_A, 'ruecken')).toBe(JPEG);
      expect(await store.get(BUCH_A, 'schnitt')).toBeUndefined();
      expect(await store.get(BUCH_A, 'cover')).toBeUndefined();
      expect(await store.get(BUCH_B, 'schnitt')).toBe(PNG);
      expect(await store.get(BUCH_B, 'ruecken')).toBeUndefined();
    });

    it('ersetzt ein vorhandenes Bild', async () => {
      await store.put(BUCH_A, 'cover', JPEG);
      await store.put(BUCH_A, 'cover', PNG2);
      expect(await store.get(BUCH_A, 'cover')).toBe(PNG2);
    });

    it('entfernt nur das Bild des Bereichs', async () => {
      await store.put(BUCH_A, 'cover', JPEG);
      await store.put(BUCH_A, 'schnitt', PNG);
      await store.remove(BUCH_A, 'cover');
      expect(await store.get(BUCH_A, 'cover')).toBeUndefined();
      expect(await store.get(BUCH_A, 'schnitt')).toBe(PNG);
    });

    it('Entfernen ohne Bild ist kein Fehler', async () => {
      await expect(store.remove(BUCH_A, 'ruecken')).resolves.toBeUndefined();
    });

    it('speichert die Rückseite getrennt vom Cover (REQ-168)', async () => {
      await store.put(BUCH_A, 'cover', JPEG);
      await store.put(BUCH_A, 'rueckseite', PNG);
      expect(await store.get(BUCH_A, 'cover')).toBe(JPEG);
      expect(await store.get(BUCH_A, 'rueckseite')).toBe(PNG);
      await store.remove(BUCH_A, 'rueckseite');
      expect(await store.get(BUCH_A, 'rueckseite')).toBeUndefined();
      expect(await store.get(BUCH_A, 'cover')).toBe(JPEG);
    });

    it('Vorlage (REQ-169): mit und ohne Eckpunkte unverändert, je Bereich getrennt', async () => {
      expect(await store.getVorlage(BUCH_A, 'cover')).toBeUndefined();
      await store.put(BUCH_A, 'cover', JPEG, MIT_ECKEN);
      await store.put(BUCH_A, 'ruecken', PNG2, { bild: JPEG });
      await store.put(BUCH_A, 'schnitt', PNG2);
      expect(await store.get(BUCH_A, 'cover')).toBe(JPEG);
      expect(await store.getVorlage(BUCH_A, 'cover')).toEqual(MIT_ECKEN);
      expect(await store.getVorlage(BUCH_A, 'ruecken')).toEqual({ bild: JPEG });
      expect(await store.getVorlage(BUCH_A, 'schnitt')).toBeUndefined();
      expect(await store.getVorlage(BUCH_B, 'cover')).toBeUndefined();
    });

    it('put: „behalten“ lässt die Vorlage stehen, eine neue ersetzt sie, ohne Angabe entfällt sie', async () => {
      await store.put(BUCH_A, 'cover', JPEG, MIT_ECKEN);
      await store.put(BUCH_A, 'cover', PNG2, 'behalten');
      expect(await store.get(BUCH_A, 'cover')).toBe(PNG2);
      expect(await store.getVorlage(BUCH_A, 'cover')).toEqual(MIT_ECKEN);
      await store.put(BUCH_A, 'cover', PNG, { bild: PNG2 });
      expect(await store.getVorlage(BUCH_A, 'cover')).toEqual({ bild: PNG2 });
      await store.put(BUCH_A, 'cover', JPEG);
      expect(await store.get(BUCH_A, 'cover')).toBe(JPEG);
      expect(await store.getVorlage(BUCH_A, 'cover')).toBeUndefined();
      await store.put(BUCH_A, 'cover', PNG, 'behalten');
      expect(await store.getVorlage(BUCH_A, 'cover')).toBeUndefined();
    });

    it('remove entfernt Bild und Vorlage nur dieses Bereichs', async () => {
      await store.put(BUCH_A, 'cover', JPEG, MIT_ECKEN);
      await store.put(BUCH_A, 'rueckseite', JPEG, MIT_ECKEN);
      await store.remove(BUCH_A, 'cover');
      expect(await store.getVorlage(BUCH_A, 'cover')).toBeUndefined();
      expect(await store.getVorlage(BUCH_A, 'rueckseite')).toEqual(MIT_ECKEN);
    });

    it('Vorlagen überstehen einen Neustart (falls dauerhaft)', async () => {
      if (!u.neustart) return;
      await store.put(BUCH_A, 'cover', JPEG, MIT_ECKEN);
      await store.put(BUCH_A, 'schnitt', JPEG, MIT_ECKEN);
      await store.remove(BUCH_A, 'schnitt');
      const neu = await u.neustart();
      expect(await neu.getVorlage(BUCH_A, 'cover')).toEqual(MIT_ECKEN);
      expect(await neu.getVorlage(BUCH_A, 'schnitt')).toBeUndefined();
    });

    it('nach einem Neustart: Bilder, Ersetzungen und Entfernungen bleiben erhalten (falls dauerhaft)', async () => {
      if (!u.neustart) return;
      await store.put(BUCH_A, 'cover', JPEG);
      await store.put(BUCH_A, 'cover', PNG2);
      await store.put(BUCH_B, 'ruecken', PNG);
      await store.put(BUCH_B, 'schnitt', JPEG);
      await store.remove(BUCH_B, 'schnitt');
      const neu = await u.neustart();
      expect(await neu.get(BUCH_A, 'cover')).toBe(PNG2);
      expect(await neu.get(BUCH_B, 'ruecken')).toBe(PNG);
      expect(await neu.get(BUCH_B, 'schnitt')).toBeUndefined();
      expect(await neu.get(BUCH_A, 'ruecken')).toBeUndefined();
    });
  });
}
