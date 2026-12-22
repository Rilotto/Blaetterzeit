/**
 * Sichtteil des Update-Tests: bedient die App im Emulator und macht Bildschirmfotos (aufgerufen von ablauf.sh).
 *
 * Gelesen wird über den DevTools-Anschluss der WebView (nur Debug-APK, `adb forward`), bedient mit echten Berührungen
 * (`adb shell input`). Keine zusätzlichen Pakete: WebSocket und fetch bringt Node 22 mit.
 *
 * Aufruf: node sicht.mjs <schritt>
 *  einstellung-setzen    Farbdesign in der Basisversion wählen (Einstellungen liegen im localStorage der WebView)
 *  einstellung-pruefen   Farbdesign ist nach einem Neustart gespeichert; merkt sich die zuletzt gesehene Version
 *  ablauf                nach dem Update: Update-Fenster, Liste, Buchdetails mit Cover, Rückseite nach dem Wischen
 * Umgebung: SICHT_PAKET, SICHT_BILDER (Ordner der Bildschirmfotos), SICHT_ARBEIT (Zwischenstände),
 *           SICHT_BASIS_VERSION, SICHT_NEU_VERSION (Versionen laut package.json)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { aenderungenSeit, versionVergleichen } from '../../src/domain/aenderungen.ts';

const { SICHT_PAKET, SICHT_BILDER, SICHT_ARBEIT, SICHT_BASIS_VERSION, SICHT_NEU_VERSION } = process.env;
const BUCH_ID = '7d3c2a1e-5b4f-4c6d-8e9f-0a1b2c3d4e5f'; // wie in updatetest.ts
const BUCHTITEL = 'Updatetest Fourth Wing';
const COVER = { breite: 320, hoehe: 480 }; // wie in updatetest.ts
const FARBDESIGN = 'salbei'; // nicht der Standard
const PRAEFIX = 'blaetterzeit.einstellung.'; // src/storage/WebEinstellungRepository.ts
const GESEHEN_DATEI = join(SICHT_ARBEIT, 'gesehene-version.json');
// Liegt vor, sobald das Update-Fenster geprüft ist: Bei einem zweiten Anlauf ist es schon geschlossen.
const FENSTER_MARKE = join(SICHT_ARBEIT, 'update-fenster-geprueft');

const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...argumente) => execFileSync('adb', argumente, { timeout: 30_000, maxBuffer: 64 * 1024 * 1024 });
const adbText = (...argumente) => adb(...argumente).toString().replaceAll('\r', '').trim();
const melde = (text) => console.log(`   ${text}`);

/** Wiederholt `pruefung`, bis sie einen wahren Wert liefert; danach Fehler mit dem letzten Grund. */
async function warteAuf(was, pruefung, sekunden = 60) {
  const ende = Date.now() + sekunden * 1000;
  let grund = '';
  for (;;) {
    try {
      const wert = await pruefung();
      if (wert) return wert;
      grund = '';
    } catch (fehler) {
      grund = ` (zuletzt: ${fehler.message})`;
    }
    if (Date.now() > ende) throw new Error(`Nach ${sekunden} s nicht erreicht: ${was}${grund}`);
    await warte(500);
  }
}

// ---------- DevTools ----------

/** Verbindet sich mit der Seite der App. Liefert `js(ausdruck)`, das den Ausdruck in der WebView auswertet. */
async function verbinden() {
  let port = '';
  const weiterleitungEntfernen = () => {
    const alt = port;
    port = '';
    try {
      if (alt) adb('forward', '--remove', `tcp:${alt}`);
    } catch {
      // Schon weg (z. B. App neu gestartet): nichts zu tun.
    }
  };
  const adresse = await warteAuf(
    'DevTools-Anschluss der WebView',
    async () => {
      weiterleitungEntfernen();
      const pid = adbText('shell', 'pidof', SICHT_PAKET).split(' ')[0];
      port = adbText('forward', 'tcp:0', `localabstract:webview_devtools_remote_${pid}`);
      const seiten = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) })).json();
      return seiten.find((s) => s.type === 'page' && s.webSocketDebuggerUrl)?.webSocketDebuggerUrl;
    },
    90,
  );
  const ws = new WebSocket(adresse);
  await new Promise((ok, fehler) => {
    ws.onopen = ok;
    ws.onerror = () => fehler(new Error('DevTools-Verbindung fehlgeschlagen'));
  });
  const offen = new Map();
  let nummer = 0;
  ws.onmessage = (e) => {
    const nachricht = JSON.parse(e.data);
    offen.get(nachricht.id)?.(nachricht);
    offen.delete(nachricht.id);
  };
  const js = (ausdruck) =>
    new Promise((ok, fehler) => {
      const id = ++nummer;
      const frist = setTimeout(() => {
        offen.delete(id);
        fehler(new Error('Die WebView antwortet nicht'));
      }, 10_000);
      offen.set(id, ({ error, result }) => {
        clearTimeout(frist);
        const ausnahme = result?.exceptionDetails;
        if (error || ausnahme) fehler(new Error(error?.message ?? ausnahme.exception?.description ?? ausnahme.text));
        else ok(result.result.value);
      });
      ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: ausdruck, returnByValue: true, awaitPromise: true } }));
    });
  const trennen = () => {
    ws.close();
    weiterleitungEntfernen();
  };
  await warteAuf('App ist geladen', () => js(`document.readyState === 'complete' && document.querySelector('[data-app-wurzel] main')?.childElementCount > 0`));
  return { js, trennen };
}

// ---------- Berührungen ----------

/**
 * Lage der WebView auf dem Bildschirm (px): Tippt einmal in die Mitte und vergleicht mit der Stelle, die die Seite
 * meldet. Ein Abfänger verschluckt diese Berührung, sie löst in der App nichts aus.
 */
async function kalibrieren(js) {
  const [breite, hoehe] = adbText('shell', 'wm', 'size').match(/(\d+)x(\d+)\s*$/).slice(1).map(Number);
  await js(`(() => {
    window.__sichtAus?.();
    const arten = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];
    const fang = (e) => {
      if (e.type === 'pointerdown') window.__sichtPunkt = [e.clientX, e.clientY];
      e.stopImmediatePropagation();
      e.preventDefault();
    };
    window.__sichtPunkt = null;
    for (const a of arten) window.addEventListener(a, fang, { capture: true, passive: false });
    window.__sichtAus = () => arten.forEach((a) => window.removeEventListener(a, fang, { capture: true }));
  })()`);
  try {
    const x = Math.round(breite / 2);
    const y = Math.round(hoehe / 2);
    const punkt = await warteAuf(
      'Berührung kommt in der App an',
      async () => {
        adb('shell', 'input', 'tap', String(x), String(y));
        await warte(500);
        return js('window.__sichtPunkt');
      },
      30,
    );
    const dichte = await js('window.devicePixelRatio');
    return (p) => ({ x: Math.round(p.x * dichte + x - punkt[0] * dichte), y: Math.round(p.y * dichte + y - punkt[1] * dichte) });
  } finally {
    await js('window.__sichtAus()');
  }
}

/** Rechteck des Elements (`suche` = JS-Ausdruck) im sichtbaren Bereich; Fehler, wenn etwas anderes darüberliegt. */
const rechteck = (js, suche) =>
  js(`(() => {
    const el = ${suche};
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    const oben = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!oben || !(el.contains(oben) || oben.contains(el))) throw new Error('Element ist verdeckt');
    return r.width > 0 && r.height > 0 ? { x: r.x, y: r.y, breite: r.width, hoehe: r.height } : null;
  })()`);

/** Führt die Geste aus, bis `ziel` erreicht ist (höchstens drei Anläufe, falls der Emulator eine Berührung verschluckt). */
async function bedienen(js, was, suche, geste, ziel) {
  for (let versuch = 1; ; versuch++) {
    try {
      const r = await warteAuf(`${was}: Element sichtbar`, () => rechteck(js, suche), 30);
      geste(r, await kalibrieren(js));
      return await warteAuf(was, ziel, 15);
    } catch (fehler) {
      if (await ziel().catch(() => false)) return true;
      if (versuch === 3) throw fehler;
      melde(`${was}: neuer Versuch (${fehler.message})`);
    }
  }
}

const tippen = (js, was, suche, ziel) =>
  bedienen(js, was, suche, (r, aufBildschirm) => {
    const p = aufBildschirm({ x: r.x + r.breite / 2, y: r.y + r.hoehe / 2 });
    adb('shell', 'input', 'tap', String(p.x), String(p.y));
  }, ziel);

const nachLinksWischen = (js, was, suche, ziel) =>
  bedienen(js, was, suche, (r, aufBildschirm) => {
    const von = aufBildschirm({ x: r.x + r.breite * 0.85, y: r.y + r.hoehe / 2 });
    const bis = aufBildschirm({ x: r.x + r.breite * 0.15, y: r.y + r.hoehe / 2 });
    adb('shell', 'input', 'swipe', String(von.x), String(von.y), String(bis.x), String(bis.y), '300');
  }, ziel);

async function foto(name) {
  await warte(700); // letzte Übergänge und Bildaufbau abwarten; geprüft wird unabhängig davon über DevTools
  const png = adb('exec-out', 'screencap', '-p');
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error(`Bildschirmfoto ${name} ist kein PNG`);
  writeFileSync(join(SICHT_BILDER, `${name}.png`), png);
  melde(`Bildschirmfoto ${name}.png`);
}

// ---------- Schritte ----------

const einstellungLesen = (js, name) => js(`localStorage.getItem(${JSON.stringify(PRAEFIX + name)})`);

async function einstellungSetzen(js) {
  await js(`localStorage.setItem(${JSON.stringify(PRAEFIX + 'farbdesign')}, ${JSON.stringify(FARBDESIGN)})`);
}

async function einstellungPruefen(js) {
  const wert = await einstellungLesen(js, 'farbdesign');
  if (wert !== FARBDESIGN) throw new Error(`Farbdesign in der Basisversion nicht dauerhaft gespeichert: ${wert}`);
  const gesehen = await einstellungLesen(js, 'zuletztGeseheneVersion');
  writeFileSync(GESEHEN_DATEI, JSON.stringify(gesehen));
  melde(`Basisversion: Farbdesign ${wert}, zuletzt gesehene Version ${gesehen ?? '(keine)'}`);
}

/** Versionen, die das Update-Fenster zeigen muss (REQ-165); leer, wenn Basis und neue Version gleich sind. */
function erwarteteVersionen() {
  if (versionVergleichen(SICHT_NEU_VERSION, SICHT_BASIS_VERSION) <= 0) return [];
  // Ohne gemerkten Stand (Einstellungsschritt gescheitert): Versionen vor 0.18.1 kennen die Einstellung nicht.
  const gesehen = existsSync(GESEHEN_DATEI)
    ? JSON.parse(readFileSync(GESEHEN_DATEI, 'utf8'))
    : versionVergleichen(SICHT_BASIS_VERSION, '0.18.1') < 0
      ? null
      : SICHT_BASIS_VERSION;
  return aenderungenSeit(gesehen ?? undefined, SICHT_NEU_VERSION).map((v) => v.version);
}

const FENSTER = `document.querySelector('[data-update-fenster]')`;

async function updateFenster(js) {
  if (existsSync(FENSTER_MARKE)) {
    melde('Update-Fenster wurde schon im ersten Anlauf geprüft');
    if (!(await js(`Boolean(${FENSTER})`))) return;
  }
  const erwartet = erwarteteVersionen();
  if (erwartet.length === 0) {
    await warte(5000);
    if (await js(`Boolean(${FENSTER})`)) throw new Error('Update-Fenster erscheint, obwohl es seit der Basisversion keine neuen Einträge gibt');
    melde(`HINWEIS: kein Update-Fenster erwartet (Basis ${SICHT_BASIS_VERSION}, neu ${SICHT_NEU_VERSION}, keine neuen Einträge)`);
    await foto('1-start-ohne-update-fenster');
    return;
  }
  // rechteck() stellt sicher, dass das Fenster sichtbar ist und nichts darüberliegt.
  await warteAuf('Update-Fenster sichtbar', () => rechteck(js, FENSTER));
  await foto('1-start-mit-update-fenster');
  const gezeigt = await js(`[...${FENSTER}.querySelectorAll('[data-update-version]')].map((e) => e.dataset.updateVersion)`);
  if (gezeigt.join() !== erwartet.join()) throw new Error(`Update-Fenster zeigt [${gezeigt}], erwartet [${erwartet}]`);
  writeFileSync(FENSTER_MARKE, '');
  melde(`Update-Fenster sichtbar, Versionen ${gezeigt.join(', ')}`);
  await tippen(js, 'Update-Fenster schließen', `document.querySelector('[data-update-schliessen]')`, () => js(`!${FENSTER}`));
  await warteAuf('Version als gesehen gemerkt', async () => (await einstellungLesen(js, 'zuletztGeseheneVersion')) === SICHT_NEU_VERSION, 15);
}

/** Ist das Bild (`suche` = JS-Ausdruck) geladen und hat die Maße des Testcovers? */
const testcoverGeladen = (js, suche) =>
  js(`(() => { const b = ${suche}; return Boolean(b?.complete) && b.naturalWidth === ${COVER.breite} && b.naturalHeight === ${COVER.hoehe}; })()`);

async function ablauf(js) {
  await updateFenster(js);

  const design = await js(`document.querySelector('[data-app-wurzel]').dataset.farbdesign`);
  if (existsSync(GESEHEN_DATEI)) {
    if (design !== FARBDESIGN) throw new Error(`Farbdesign nach dem Update: ${design}, erwartet ${FARBDESIGN}`);
    melde(`Einstellung erhalten: Farbdesign ${design}`);
  }

  const eintrag = `document.querySelector('[data-listenkarte="${BUCH_ID}"], [data-rastereintrag="${BUCH_ID}"], [data-bucheintrag="${BUCH_ID}"]')`;
  await tippen(
    js,
    'Testbuch in der Liste',
    `[...document.querySelectorAll('nav[aria-label="Hauptnavigation"] button')].find((k) => k.textContent.trim() === 'Bücher')`,
    () => js(`${eintrag}?.querySelector('[data-buchtitel]')?.textContent.trim() === ${JSON.stringify(BUCHTITEL)}`),
  );
  await warteAuf('Coverbild in der Liste geladen', () => testcoverGeladen(js, `${eintrag}?.querySelector('img')`), 30);
  await rechteck(js, eintrag);
  await foto('2-liste');

  await tippen(js, 'Buchdetails öffnen', eintrag, () =>
    js(`document.querySelector('[data-buchdetails-titel]')?.textContent.trim() === ${JSON.stringify(BUCHTITEL)}`),
  );
  await warteAuf('Coverbild in den Buchdetails geladen', () => testcoverGeladen(js, `document.querySelector('[data-wendeflaeche] [data-bereich="cover"] img')`), 30);
  for (const bereich of ['ruecken', 'schnitt']) {
    await warteAuf(`Bild „${bereich}“ geladen`, () => js(`document.querySelector('[data-bereich="${bereich}"] img')?.naturalWidth > 0`), 30);
  }
  const mitte = `document.querySelector('[data-wendeflaeche]')`;
  await warteAuf('Cover im sichtbaren Bereich', () => rechteck(js, mitte), 15);
  await foto('3-buchdetails-cover');

  await nachLinksWischen(js, 'Rückseite nach dem Wischen', mitte, () =>
    js(`!document.querySelector('[data-wendung]') && document.querySelector('[data-wendeflaeche] [data-bereich]')?.dataset.bereich === 'rueckseite'`),
  );
  await foto('4-buchdetails-rueckseite');
}

const schritt = { 'einstellung-setzen': einstellungSetzen, 'einstellung-pruefen': einstellungPruefen, ablauf }[process.argv[2]];
if (!schritt) throw new Error(`Unbekannter Schritt: ${process.argv[2]}`);
mkdirSync(SICHT_BILDER, { recursive: true });
try {
  const { js, trennen } = await verbinden();
  try {
    await schritt(js);
  } finally {
    trennen();
  }
  process.exit(0);
} catch (fehler) {
  console.error(`Sichtteil „${process.argv[2]}“ fehlgeschlagen: ${fehler.message}`);
  await foto(`fehler-${process.argv[2]}-${Date.now()}`).catch(() => undefined);
  process.exit(1);
}
