import { coverHoehe } from '@/components/coverFlaeche';
import { useFensterplatz } from '@/design/designwahl';
import { abstand, abstandsraster } from '@/theme';
import Fensterbank from './Fensterbank';

/** Leere Fensterbank für Listen ohne Bücher (REQ-203). Nur im Stil „Fensterplatz“, reine Zierde. */
export default function LeeresFenster() {
  if (!useFensterplatz()) return null;
  return (
    <div data-leeres-fenster="" aria-hidden="true" style={{ marginTop: abstand('l') }}>
      <Fensterbank>
        <div style={{ height: abstandsraster.xs + coverHoehe + 12 }} />
      </Fensterbank>
    </div>
  );
}
