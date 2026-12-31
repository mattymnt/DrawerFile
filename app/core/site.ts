export const SITE = 'https://drawerfile.pages.dev'
/** Full address with the trailing slash, as Cloudflare serves pages: hreflang needs it. */
export const pageUrl = (path: string) => `${SITE}${path.replace(/\/?$/, '/')}`
