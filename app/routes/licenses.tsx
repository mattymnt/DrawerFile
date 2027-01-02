import { useLocation, type MetaFunction } from 'react-router'
import { Page } from '../components/Layout'
import { pageUrl } from '../core/site'
import { langFromPath, langs, licensesPath, t } from '../core/i18n'

/** Written by vite.config.ts from package-lock.json. */
declare const __DEPENDENCIES__: { name: string; version: string; license: string }[]

const components = [
  ...__DEPENDENCIES__,
  { name: 'U²-Netp (model)', version: '', license: 'Apache-2.0' },
  { name: 'Figtree (font)', version: '', license: 'OFL-1.1' },
  { name: 'Arimo, Tinos, Cousine (fonts)', version: '', license: 'OFL-1.1' },
  { name: 'Gabarito (font)', version: '', license: 'OFL-1.1' },
]
const content = {
  it: {
    description: 'Il codice di DrawerFile è open source, con licenza MIT. Usa questi componenti di altri autori.',
    heif: 'libheif, che legge le foto HEIC, ha licenza LGPL-3.0: resta in un file separato, così si può sostituire. Il suo codice è su github.com/strukturag/libheif.',
    lame: 'L’MP3 è scritto da LAME (LGPL), anch’esso in un file separato: il suo codice è su lame.sourceforge.io. Il FLAC è scritto da libFLAC.',
    component: 'Componente', version: 'Versione', license: 'Licenza', all: 'Leggi i testi completi delle licenze',
  },
  en: {
    description: 'DrawerFile’s code is open source under the MIT license. It uses these components by other authors.',
    heif: 'libheif, which reads HEIC photos, is licensed under LGPL-3.0: it is kept in a separate file so it can be replaced. Its code is at github.com/strukturag/libheif.',
    lame: 'MP3 files are written by LAME (LGPL), also kept in a separate file: its code is at lame.sourceforge.io. FLAC files are written by libFLAC.',
    component: 'Component', version: 'Version', license: 'License', all: 'Read the full license texts',
  },
}

export const meta: MetaFunction = ({ location }) => {
  const lang = langFromPath(location.pathname)
  return [
    { title: `${t(lang, 'licenses')} - DrawerFile` },
    { name: 'description', content: content[lang].description },
    ...langs.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: pageUrl(licensesPath(l)) })),
  ]
}

export default function Licenses() {
  const lang = langFromPath(useLocation().pathname)
  const text = content[lang]
  return (
    <Page lang={lang} otherPath={licensesPath(lang === 'it' ? 'en' : 'it')}>
      <h1 className="mt-6 mb-6">{t(lang, 'licenses')}</h1>
      <p className="max-w-prose text-lg font-medium">{text.description}</p>
      <table className="mt-8 w-full max-w-prose text-left wrap-anywhere">
        <thead><tr>{[text.component, text.version, text.license].map((h) => <th key={h} scope="col" className="py-2 pr-3">{h}</th>)}</tr></thead>
        <tbody>
          {components.map((c) => (
            <tr key={c.name} className="border-t border-(--hair)">
              <th scope="row" className="py-2 pr-3 font-medium">{c.name}</th>
              <td className="pr-3 tabular-nums">{c.version}</td>
              <td>{c.license}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-6 max-w-prose">{text.heif}</p>
      <p className="mt-4 max-w-prose">{text.lame}</p>
      <p className="mt-6"><a className="btn" href="/licenses.txt">{text.all}</a></p>
    </Page>
  )
}
