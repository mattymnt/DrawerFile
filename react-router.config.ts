import type { Config } from '@react-router/dev/config'

export default {
  ssr: false,
  prerender: ['/', '/it', '/en'],
} satisfies Config
