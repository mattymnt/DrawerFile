import { useLocation, type MetaFunction } from 'react-router'
import { Page } from '../components/Layout'
import { pageUrl } from '../core/site'
import { langFromPath, langs, privacyPath } from '../core/i18n'

const email = 'drawerfile.handwoven114@slmails.com'

const content = {
  it: {
    title: 'Privacy',
    contact: ['Chi gestisce il sito', 'DrawerFile è gestito da mattymnt. Per domande sulla privacy scrivi a'],
    description: 'I tuoi file non vengono caricati da nessuna parte: gli strumenti lavorano dentro il browser.',
    sections: [
      ['I tuoi file', 'Gli strumenti lavorano dentro il browser. I file non vengono caricati su nessun server e noi non possiamo vederli. Quando chiudi o ricarichi la pagina, i file aperti e i risultati non scaricati spariscono.'],
      ['Cosa vede chi ospita il sito', 'Il sito è ospitato da Cloudflare. Come ogni hosting, riceve i dati normali di una visita: indirizzo IP, browser e pagina richiesta. Non riceve i tuoi file né i loro nomi.'],
      ['Cosa resta sul dispositivo', 'Il browser conserva il tema che scegli e una copia del sito, per funzionare anche senza rete. Puoi cancellarli quando vuoi dalle impostazioni del browser.'],
      ['Cosa non c’è', 'Nessun account, nessuna pubblicità, nessuna statistica, nessun cookie nostro e nessun contenuto preso da altri siti.'],
      ['Come controllare', 'Il sito impedisce al browser di collegarsi ad altri indirizzi durante il lavoro. Puoi verificarlo: apri gli strumenti per sviluppatori del browser alla voce Rete e usa uno strumento, oppure stacca la connessione dopo averlo usato una volta e riprova.'],
    ],
  },
  en: {
    title: 'Privacy',
    contact: ['Who runs the site', 'DrawerFile is run by mattymnt. For privacy questions write to'],
    description: 'Your files are never uploaded anywhere: the tools work inside your browser.',
    sections: [
      ['Your files', 'The tools work inside your browser. Files are not uploaded to any server and we cannot see them. When you close or reload the page, open files and results you have not downloaded are gone.'],
      ['What the host sees', 'The site is hosted by Cloudflare. Like any host, it receives the normal data of a visit: IP address, browser and requested page. It does not receive your files or their names.'],
      ['What stays on your device', 'Your browser keeps the theme you choose and a copy of the site, so it also works without a connection. You can delete them at any time from your browser settings.'],
      ['What is not here', 'No accounts, no ads, no analytics, no cookies of ours and nothing loaded from other sites.'],
      ['How to check', 'The site stops the browser from connecting to other addresses while it works. You can verify it: open your browser’s developer tools on the Network tab and use a tool, or go offline after using it once and try again.'],
    ],
  },
}

export const meta: MetaFunction = ({ location }) => {
  const { title, description } = content[langFromPath(location.pathname)]
  return [
    { title: `${title} - DrawerFile` },
    { name: 'description', content: description },
    ...langs.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: pageUrl(privacyPath(l)) })),
  ]
}

export default function Privacy() {
  const lang = langFromPath(useLocation().pathname)
  const { title, description, sections, contact } = content[lang]
  return (
    <Page lang={lang} otherPath={privacyPath(lang === 'it' ? 'en' : 'it')}>
      <h1 className="mt-6 mb-6">{title}</h1>
      <p className="max-w-prose text-lg font-medium">{description}</p>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-8 max-w-prose">
          <h2 className="mb-2">{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
      <section className="mt-8 max-w-prose">
        <h2 className="mb-2">{contact[0]}</h2>
        <p>{contact[1]} <a className="underline wrap-anywhere" href={`mailto:${email}`}>{email}</a>.</p>
      </section>
    </Page>
  )
}
