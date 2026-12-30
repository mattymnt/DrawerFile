import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from 'react-router'
import { langFromPath } from './core/i18n'
import './app.css'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={langFromPath(useLocation().pathname)}>
      <head>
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
  return <Outlet />
}
