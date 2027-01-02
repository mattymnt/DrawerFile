import { SITE, pageUrl } from './site'
import type { Lang } from './types'

/** Head tags of a public page. `paths` is the same page in each language. */
export function seo(lang: Lang, paths: Record<Lang, string>, title: string, description: string) {
  const url = pageUrl(paths[lang])
  const full = `${title} | DrawerFile`
  return [
    { title: full },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    ...(['it', 'en'] as const).map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: pageUrl(paths[l]) })),
    { tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: pageUrl(paths.en) },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'DrawerFile' },
    { property: 'og:title', content: full },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: `${SITE}/icons/icon-512.png` },
    { name: 'twitter:card', content: 'summary' },
  ]
}
