import type { Config } from '@react-router/dev/config'
import { readdirSync } from 'node:fs'

// same addresses as toolPaths(): import.meta.glob doesn't exist here, folders are read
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
