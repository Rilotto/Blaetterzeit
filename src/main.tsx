import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Wählbare Schriften (REQ-065, REQ-158), lokal aus den npm-Paketen gebündelt, kein Laden aus dem Internet
// (SIL OFL 1.1, Lizenzen: public/lizenzen/).
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource/great-vibes/latin.css'
import '@fontsource/great-vibes/latin-ext.css'
import '@fontsource-variable/work-sans/wght.css'
import '@fontsource-variable/work-sans/wght-italic.css'
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/eb-garamond/wght-italic.css'
import './index.css'
import App from './App.tsx'
import { farbVariablenAnwenden } from './theme'

// Farbvariablen auch an <html>, damit html/body den App-Hintergrund tragen (kein weißer Rand).
farbVariablenAnwenden(document.documentElement)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
