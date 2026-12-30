import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { langFromPath, t } from '../core/i18n'

/** Registra il service worker e avvisa quando è pronta una nuova versione. Non ricarica mai da solo. */
export function UpdateBanner() {
  const lang = langFromPath(useLocation().pathname)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // senza un controller è la prima visita: non c'è niente da aggiornare
      const check = () => { if (reg.waiting && navigator.serviceWorker.controller) setRegistration(reg) }
      check()
      reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check))
    }).catch(console.warn) // il sito funziona lo stesso, solo con la rete
  }, [])

  const update = () => {
    // già attivata da un'altra scheda: basta ricaricare
    if (!registration?.waiting) return location.reload()
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    registration.waiting.postMessage('update')
  }

  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 empty:hidden">
      {registration && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-3xl border-2 border-(--line) bg-(--surface) p-3 pl-5">
          <span>{t(lang, 'updateReady')}</span>
          <button type="button" className="btn btn-solid" onClick={update}>{t(lang, 'update')}</button>
        </div>
      )}
    </div>
  )
}
