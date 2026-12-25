// Konfetti zum „BINGO!“ (REQ-184) nach docs/requirements/referenzen/bingo-vorschau: eigene Fläche über der App, gezeichnet
// auf Canvas. Alle Bewegungen hängen von der verstrichenen Zeit ab, nicht von der Bildfrequenz.

interface Teil {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drehung: number;
  drehtempo: number;
  farbe: string;
  groesse: number;
  stern: boolean;
  alter: number;
  dauer: number;
  phase: number;
  flattern: number;
}

export interface Konfetti {
  /** Wirft `anzahl` Teile aus der Mitte des Elements. */
  werfen: (anzahl: number, von: Element) => void;
  /** Bricht ab und entfernt die Fläche. */
  ende: () => void;
}

const STERN_PX = 64;

/** Bereitet Konfetti in den Farben und mit dem Stern der Palette vor. */
export function konfettiErstellen(farben: readonly string[], sternUrl: string): Konfetti {
  let teile: Teil[] = [];
  let flaeche: HTMLCanvasElement | undefined;
  let lauf = 0;
  // Stern einmal klein zeichnen; das große Bild je Teil zu verkleinern, wäre zu langsam.
  let stern: HTMLCanvasElement | undefined;
  const bild = new Image();
  bild.onload = () => {
    const klein = document.createElement('canvas');
    klein.width = klein.height = STERN_PX;
    klein.getContext('2d')?.drawImage(bild, 0, 0, STERN_PX, STERN_PX);
    stern = klein;
  };
  bild.src = sternUrl;

  const ende = () => {
    cancelAnimationFrame(lauf);
    lauf = 0;
    teile = [];
    flaeche?.remove();
    flaeche = undefined;
  };

  const zeichnen = (c: CanvasRenderingContext2D, dt: number) => {
    c.clearRect(0, 0, innerWidth, innerHeight);
    const bremse = Math.exp(-2.1 * dt);
    teile = teile.filter((p) => p.alter < p.dauer && p.y < innerHeight + 40);
    for (const p of teile) {
      p.alter += dt;
      p.vx *= bremse;
      p.vy = p.vy * bremse + 430 * dt;
      p.x += (p.vx + Math.sin(p.phase + p.alter * p.flattern) * 26) * dt;
      p.y += p.vy * dt;
      p.drehung += p.drehtempo * dt;
      c.globalAlpha = Math.max(0, Math.min(1, p.alter * 9, (p.dauer - p.alter) * 1.1));
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.drehung * (p.stern ? 0.4 : 1));
      const g = p.groesse;
      if (p.stern && stern) c.drawImage(stern, -g * 1.6, -g * 1.6, g * 3.2, g * 3.2);
      else {
        c.scale(1, Math.cos(p.phase + p.alter * p.flattern));
        c.fillStyle = p.farbe;
        c.beginPath();
        c.roundRect?.(-g / 2, -g / 3, g, g / 1.5, 1.5);
        c.fill();
      }
      c.restore();
    }
  };

  const werfen = (anzahl: number, von: Element) => {
    const r = von.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    for (let i = 0; i < anzahl; i++) {
      const winkel = Math.random() * 2 * Math.PI;
      const tempo = 160 + Math.random() * 560;
      teile.push({
        x: x + Math.cos(winkel) * 30,
        y: y + Math.sin(winkel) * 30,
        vx: Math.cos(winkel) * tempo,
        vy: Math.sin(winkel) * tempo - 260,
        drehung: Math.random() * 6,
        drehtempo: (Math.random() - 0.5) * 5,
        farbe: farben[i % farben.length],
        groesse: 6 + Math.random() * 6,
        stern: i % 4 === 0,
        alter: 0,
        dauer: 2.6 + Math.random() * 1.4,
        phase: Math.random() * 6,
        flattern: 3 + Math.random() * 4,
      });
    }
    if (flaeche) return;
    flaeche = document.createElement('canvas');
    const c = flaeche.getContext('2d');
    if (!c) return ende();
    flaeche.setAttribute('aria-hidden', 'true');
    flaeche.dataset.bingoKonfetti = '';
    Object.assign(flaeche.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '70' });
    const dichte = Math.min(2, window.devicePixelRatio || 1);
    flaeche.width = innerWidth * dichte;
    flaeche.height = innerHeight * dichte;
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    document.body.append(flaeche);
    let zuletzt = performance.now();
    const bildSchritt = (jetzt: number) => {
      // Nach einem Hänger nicht springen.
      const dt = Math.max(0, Math.min(0.034, (jetzt - zuletzt) / 1000));
      zuletzt = jetzt;
      zeichnen(c, dt);
      if (teile.length > 0) lauf = requestAnimationFrame(bildSchritt);
      else ende();
    };
    lauf = requestAnimationFrame(bildSchritt);
  };

  return { werfen, ende };
}
