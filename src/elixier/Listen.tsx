import type { CSSProperties } from 'react';
import type { Buch } from '@/domain/buch';
import { sagaStand, titelbildDerSaga } from '@/domain/sagaStand';
import type { Liste, Zugehoerigkeit } from '@/domain/listen';
import { elixierBilder as b, stilRolle, textstufe } from '@/theme';
import { horizontalScrollStil } from '@/buecher/layout';
import { flaechig } from './bild';
import { gravurStil } from './Messingschild';

interface Props {
  titel: string;
  listen: readonly Liste[];
  zug: readonly Zugehoerigkeit[];
  buecher: readonly Buch[];
  frontcover: Record<string, string>;
  listenbilder: Record<string, string>;
  onAntippen: (l: Liste) => void;
}

const reiheStil: CSSProperties = { ...horizontalScrollStil, position: 'relative', margin: 0, listStyle: 'none' };
const nameStil: CSSProperties = { ...gravurStil, ...textstufe('meta'), fontWeight: 400, lineHeight: 1.05, whiteSpace: 'normal', overflowWrap: 'break-word', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' };
const GLOCKEN = [b.glocke1, b.glocke2, b.glocke3] as const;

/**
 * Sagas unter Glasglocken (REQ-206): im Rahmen das Bild der Saga, sonst das Cover ihres ersten Bandes; ohne beides nur die
 * Pflanze. Das Schild nennt Name und gelesene Bände.
 */
export function Glocken({ titel, listen, zug, buecher, frontcover, listenbilder, onAntippen }: Props) {
  return (
    <div data-glocken="" style={{ position: 'relative' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: '164px', height: '66px', ...flaechig(b.brett1) }} />
      <ul aria-label={titel} style={reiheStil}>
        {listen.map((l, i) => {
          const bild = listenbilder[l.id] ?? titelbildDerSaga(l.id, zug, buecher, frontcover);
          const stand = sagaStand(l.id, zug, buecher);
          return (
            <li key={l.id} data-listeneintrag={l.id} onClick={() => onAntippen(l)} style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', width: '126px', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
              <div style={{ position: 'relative', flex: '0 0 auto', height: '184px', width: '132px', marginLeft: '-3px', ...flaechig(GLOCKEN[i % 3]) }}>
                {bild ? <img data-listenbild={l.id} src={bild} alt="" {...stilRolle('cover')} style={{ position: 'absolute', left: '34.400%', width: '31.200%', top: '43.600%', height: '34.200%', objectFit: 'cover', borderRadius: '1px' }} /> : null}
              </div>
              <div style={{ position: 'relative', flex: '1 0 auto', boxSizing: 'border-box', width: '122px', minHeight: '46px', margin: '4px auto 0', padding: '10px 14px 13px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', ...flaechig(b.schildBreit) }}>
                <span data-listentitel="" data-kapitaelchen="" style={nameStil}>{l.name}</span>
                {stand.gesamt > 0 ? <span data-saga-stand="" style={{ ...gravurStil, ...textstufe('meta'), lineHeight: 1.05 }}>{`${stand.gelesen} von ${stand.gesamt}`}</span> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Sammlungen als Schubladen eines Apothekerschranks (REQ-206); das Schild nennt Name und Anzahl der Bücher. */
export function Schubladen({ titel, listen, zug, buecher, onAntippen }: Props) {
  return (
    <ul data-schubladen="" aria-label={titel} style={reiheStil}>
      {listen.map((l) => {
        const { gesamt } = sagaStand(l.id, zug, buecher);
        return (
          <li key={l.id} data-listeneintrag={l.id} onClick={() => onAntippen(l)} style={{ position: 'relative', flex: '0 0 auto', width: '206px', height: '101px', cursor: 'pointer', WebkitTapHighlightColor: 'transparent', ...flaechig(b.schublade) }}>
            <span style={{ position: 'absolute', left: '21%', right: '21%', top: '17%', height: '33%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', textAlign: 'center' }}>
              <span data-listentitel="" data-kapitaelchen="" style={nameStil}>{l.name}</span>
              {gesamt > 0 ? <span data-anzahl="" style={{ ...gravurStil, ...textstufe('text'), lineHeight: 1 }}>{gesamt}</span> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
