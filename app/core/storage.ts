// Temporary files in the browser's private storage (OPFS): video results don't go through memory.
// The name starts with the tab id: while the tab is open it holds its lock and its files stay.
import { ToolError } from './types'

let tab = ''
/** In the page: on first use creates the id and holds the lock until the tab closes. */
export function tabId(): string {
  if (!tab) {
    tab = crypto.randomUUID()
    void navigator.locks.request(`tmp-${tab}`, () => new Promise<never>(() => {}))
  }
  return tab
}
/** In the worker: the id comes from the page. */
export const setTab = (id: string) => { tab = id }

/** null where the browser gives no private storage, for example Safari in private browsing. */
const folder = async () => {
  try {
    return await (await navigator.storage.getDirectory()).getDirectoryHandle('temp', { create: true })
  } catch {
    return null
  }
}

/** null if nothing can be written to disk: the result must be kept in memory. */
// shortcut: Safari before 26 (no createWritable) uses memory too; createSyncAccessHandle if large files are needed
export async function createTempFile(ext: string) {
  const dir = await folder()
  if (!dir || !('createWritable' in FileSystemFileHandle.prototype)) return null
  const handle = await dir.getFileHandle(`${tab}_${crypto.randomUUID()}.${ext}`, { create: true })
  const writable = await handle.createWritable()
  /** To call after `writable` has been closed. */
  return { writable, finish: () => handle.getFile() }
}

/** Deletes the files of closed tabs. */
export async function cleanTempFiles(): Promise<void> {
  const dir = await folder()
  if (!dir) return
  // names first, then locks: the other way round would delete the file of a tab opened in the meantime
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
