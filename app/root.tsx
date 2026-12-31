import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from 'react-router'
import { useEffect, useRef } from 'react'
import { themeScript } from './components/ThemeToggle'
import { UpdateBanner } from './components/UpdateBanner'
import { langFromPath } from './core/i18n'
import { cleanTempFiles, tabId } from './core/storage'
import './app.css'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={langFromPath(useLocation().pathname)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const last = useRef(pathname)
  // la pagina cambia senza ricaricarsi: senza questo chi usa un lettore di schermo non se ne accorge
  useEffect(() => {
    if (last.current === pathname) return
    const first = last.current === '/' // arrivo dalla scelta della lingua: è ancora il primo caricamento
    last.current = pathname
    const title = document.querySelector('h1')
    if (first || !title) return
    title.tabIndex = -1
    title.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    document.documentElement.dataset.ready = '' // l'app risponde ai clic
    tabId()
    cleanTempFiles().catch(console.error) // risultati video delle visite precedenti
    // un file lasciato fuori dall'area di rilascio non deve aprirsi al posto del sito
    const stop = (e: Event) => e.preventDefault()
    addEventListener('dragover', stop)
    addEventListener('drop', stop)
    return () => { removeEventListener('dragover', stop); removeEventListener('drop', stop) }
  }, [])
  return <><Outlet /><UpdateBanner /></>
}
