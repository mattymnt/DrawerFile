import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { langFromPath, t } from '../core/i18n'

/** Registers the service worker and tells when a new version is ready. Never reloads by itself. */
export function UpdateBanner() {
  const lang = langFromPath(useLocation().pathname)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // an update waits behind an active worker; not `controller`: WebKit can set it on the very first visit
      const check = () => { if (reg.waiting && reg.active) setRegistration(reg) }
      check()
      reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check))
    }).catch(console.warn) // the site works anyway, only with the network
  }, [])

  const update = () => {
    // already activated by another tab: a reload is enough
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
