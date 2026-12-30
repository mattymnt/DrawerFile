import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from 'react-router'
import { useEffect } from 'react'
import { themeScript } from './components/ThemeToggle'
import { langFromPath } from './core/i18n'
import './app.css'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={langFromPath(useLocation().pathname)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:," />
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
  useEffect(() => {
    document.documentElement.dataset.ready = '' // l'app risponde ai clic
    // un file lasciato fuori dall'area di rilascio non deve aprirsi al posto del sito
    const stop = (e: Event) => e.preventDefault()
    addEventListener('dragover', stop)
    addEventListener('drop', stop)
    return () => { removeEventListener('dragover', stop); removeEventListener('drop', stop) }
  }, [])
  return <Outlet />
}
