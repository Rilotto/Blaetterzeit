import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const app = vi.hoisted(() => ({ listener: new Set<() => void>() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: async (_name: string, f: () => void) => {
      app.listener.add(f);
      return { remove: async () => void app.listener.delete(f) };
    },
  },
}));
import { useZurueckTaste } from '@/plattform/zurueckTaste';

afterEach(cleanup);
const warte = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));
const taste = () => act(() => app.listener.forEach((f) => f()));

function Fenster({ name, protokoll, children }: { name: string; protokoll: string[]; children?: React.ReactNode }) {
  useZurueckTaste(() => void protokoll.push(name));
  return children;
}

it('Android: übereinanderliegende Fenster, die Taste gilt nur dem obersten; ohne Fenster kein Listener', async () => {
  const p: string[] = [];
  // Beide gleichzeitig eingehängt: Effekte laufen von innen nach außen, trotzdem ist „innen“ oben.
  const bild = (innen: boolean) => (
    <Fenster name="außen" protokoll={p}>
      {innen ? <Fenster name="innen" protokoll={p} /> : null}
    </Fenster>
  );
  const { rerender, unmount } = render(bild(true));
  await warte();
  expect(app.listener.size).toBe(1);
  taste();
  rerender(bild(false));
  taste();
  expect(p).toEqual(['innen', 'außen']);
  unmount();
  await warte();
  expect(app.listener.size).toBe(0);
});
