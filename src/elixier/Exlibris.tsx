import { elixierBilder as b, elixierFarben as f, schriftgroesse, szenenMaske, textstufe, ueberschriftAttr, ueberschriftSchrift, STATUSLEISTE } from '@/theme';
import { flaechig } from './bild';

/** Kopf des Profils im Stil „Elixier“ (REQ-208): der Name als Exlibris im Goldrahmen. */
export default function Exlibris({ name }: { name?: string }) {
  const maske = szenenMaske('10px', '34px');
  return (
    <header data-profil-exlibris="" style={{ position: 'relative', marginTop: `calc(-1 * ${STATUSLEISTE})`, aspectRatio: '412 / 330' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, ...flaechig(b.exlibris), maskImage: maske, WebkitMaskImage: maske }} />
      <h1 {...ueberschriftAttr} style={{ position: 'absolute', left: '30.500%', right: '30.500%', top: '40.600%', height: '27%', margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', textShadow: 'none', fontFamily: ueberschriftSchrift, fontWeight: 400, color: f.tinte }}>
        <span style={{ ...textstufe('text'), lineHeight: 1 }}>Ex Libris</span>
        <span data-exlibris-name="" data-tintenschrift="" style={{ fontSize: schriftgroesse('seite'), lineHeight: 1.12, maxWidth: '100%', overflowWrap: 'break-word' }}>
          {name || 'Blätterzeit'}
        </span>
      </h1>
    </header>
  );
}
