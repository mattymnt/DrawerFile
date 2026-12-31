// File temporanei nello spazio privato del browser (OPFS): i risultati video non passano dalla memoria.
// Il nome inizia con l'id della scheda: finché la scheda è aperta ne tiene il lock e i suoi file restano.
import { ToolError } from './types'

let tab = ''
/** Nella pagina: al primo uso crea l'id e tiene il lock fino alla chiusura della scheda. */
export function tabId(): string {
  if (!tab) {
    tab = crypto.randomUUID()
    void navigator.locks.request(`tmp-${tab}`, () => new Promise<never>(() => {}))
  }
  return tab
}
/** Nel worker: l'id arriva dalla pagina. */
export const setTab = (id: string) => { tab = id }

const folder = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('temp', { create: true })

// shortcut: createWritable nei worker manca prima di Safari 26; lì servirebbe createSyncAccessHandle
export async function createTempFile(ext: string) {
  const handle = await (await folder()).getFileHandle(`${tab}_${crypto.randomUUID()}.${ext}`, { create: true })
  const writable = await handle.createWritable()
  /** Da chiamare dopo che `writable` è stato chiuso. */
  return { writable, finish: () => handle.getFile() }
}

/** Cancella i file delle schede chiuse. */
export async function cleanTempFiles(): Promise<void> {
  const dir = await folder()
  const held = new Set((await navigator.locks.query()).held!.map((lock) => lock.name))
  for await (const name of (dir as unknown as { keys(): AsyncIterable<string> }).keys()) {
    if (!held.has(`tmp-${name.split('_')[0]}`)) await dir.removeEntry(name).catch(() => {})
  }
}

export async function ensureSpace(bytes: number): Promise<void> {
  const { quota, usage = 0 } = await navigator.storage.estimate()
  if (quota !== undefined && quota - usage < bytes) throw new ToolError('no-space')
}
