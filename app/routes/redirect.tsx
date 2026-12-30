import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { pickLang } from '../core/i18n'

export const meta = () => [{ title: 'Italiano / English' }]

export default function Redirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate(`/${pickLang(navigator.languages)}/`, { replace: true })
  }, [navigate])
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1>
        <a className="underline" href="/it/" lang="it">Italiano</a> / <a className="underline" href="/en/" lang="en">English</a>
      </h1>
    </main>
  )
}
