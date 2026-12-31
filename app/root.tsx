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
        <meta name="google-site-verification" content="9kjZA7uQYb_d5caf5W_P1hAVCX3h4HsMdZxXbuPLJ9U" />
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
  // the page changes without reloading: without this a screen reader user doesn't notice
  useEffect(() => {
    if (last.current === pathname) return
    const first = last.current === '/' // coming from the language choice: still the first load
    last.current = pathname
    const title = document.querySelector('h1')
    if (first || !title) return
    title.tabIndex = -1
    title.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    document.documentElement.dataset.ready = '' // the app responds to clicks
    tabId()
    cleanTempFiles().catch(console.error) // video results of previous visits
    // a file dropped outside the drop area must not open in place of the site
    const stop = (e: Event) => e.preventDefault()
    addEventListener('dragover', stop)
    addEventListener('drop', stop)
    return () => { removeEventListener('dragover', stop); removeEventListener('drop', stop) }
  }, [])
  return <><Outlet /><UpdateBanner /></>
}
