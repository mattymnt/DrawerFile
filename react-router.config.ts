import type { Config } from '@react-router/dev/config'
import { readdirSync } from 'node:fs'

// stessi indirizzi di toolPaths(): qui import.meta.glob non esiste, si leggono le cartelle
async function toolPages() {
  const pages: string[] = []
  for (const id of readdirSync('app/tools')) {
    const { default: meta } = await import(`./app/tools/${id}/meta.ts`)
    pages.push(`/it/${meta.text.it.slug}`, `/en/${meta.text.en.slug}`)
  }
  return pages
}

export default {
  ssr: false,
  prerender: async () => ['/', '/it', '/en', '/it/privacy', '/en/privacy', '/it/licenze', '/en/licenses', ...(await toolPages())],
} satisfies Config
