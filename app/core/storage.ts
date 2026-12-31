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

/** null dove il browser non dà lo spazio privato, per esempio in Safari in navigazione privata. */
const folder = async () => {
  try {
    return await (await navigator.storage.getDirectory()).getDirectoryHandle('temp', { create: true })
  } catch {
    return null
  }
}

/** null se non si può scrivere su disco: il risultato va tenuto in memoria. */
// shortcut: anche Safari prima del 26 (senza createWritable) usa la memoria; createSyncAccessHandle se servono file grandi
export async function createTempFile(ext: string) {
  const dir = await folder()
  if (!dir || !('createWritable' in FileSystemFileHandle.prototype)) return null
  const handle = await dir.getFileHandle(`${tab}_${crypto.randomUUID()}.${ext}`, { create: true })
  const writable = await handle.createWritable()
  /** Da chiamare dopo che `writable` è stato chiuso. */
  return { writable, finish: () => handle.getFile() }
}

/** Cancella i file delle schede chiuse. */
export async function cleanTempFiles(): Promise<void> {
  const dir = await folder()
  if (!dir) return
  // prima i nomi, poi i lock: al contrario si cancellerebbe il file di una scheda aperta nel frattempo
  const names: string[] = []
  for await (const name of (dir as unknown as { keys(): AsyncIterable<string> }).keys()) names.push(name)
  const held = new Set((await navigator.locks.query()).held!.map((lock) => lock.name))
  for (const name of names) {
    if (!held.has(`tmp-${name.split('_')[0]}`)) await dir.removeEntry(name).catch(() => {})
  }
}

export async function ensureSpace(bytes: number): Promise<void> {
  const { quota, usage = 0 } = await navigator.storage.estimate()
  if (quota !== undefined && quota - usage < bytes) throw new ToolError('no-space')
}
