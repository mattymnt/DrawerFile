import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const open = async (page: Page, slug: string, fixture: string | string[]) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(`/it/${slug}`)
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles([fixture].flat().map((f) => `tests/fixtures/${f}`))
}
const axe = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
}
async function href(page: Page, name: string) {
  const link = page.getByRole('link', { name: `Scarica ${name}` })
  await expect(link).toBeVisible({ timeout: 30_000 })
  return (await link.getAttribute('href'))!
}
/** Prima riga di byte e durata di un audio, lette dal browser. */
async function audio(page: Page, name: string) {
  const url = await href(page, name)
  // diagnosi: il file prodotto finisce tra i risultati della CI
  const b64 = await page.evaluate(async (url) => {
    const blob = await (await fetch(url)).blob()
    return new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(',')[1]); r.readAsDataURL(blob) })
  }, url)
  await test.info().attach(name, { body: Buffer.from(b64, 'base64') })
  return page.evaluate(async (url) => {
    const bytes = await (await fetch(url)).arrayBuffer()
    const head = String.fromCharCode(...new Uint8Array(bytes, 0, 4))
    return { head, duration: (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes)).duration }
  }, url)
}

test('video in GIF: intestazione, fotogrammi e larghezza', async ({ page }) => {
  await open(page, 'video-in-gif', 'video.mp4')
  await expect(page.getByRole('spinbutton', { name: 'Fine (secondi)' })).toHaveValue('4')
  await axe(page)
  await page.getByRole('spinbutton', { name: 'Fine (secondi)' }).fill('2')
  await page.getByText('8', { exact: true }).click()
  await page.getByRole('button', { name: 'Crea GIF' }).click()
  const gif = await page.evaluate(async (url) => {
    const data = await (await fetch(url)).arrayBuffer()
    const decoder = new (window as any).ImageDecoder({ data: data.slice(0), type: 'image/gif' })
    await decoder.completed
    const { image } = await decoder.decode()
    return { head: String.fromCharCode(...new Uint8Array(data, 0, 6)), frames: decoder.tracks.selectedTrack.frameCount, width: image.displayWidth }
  }, await href(page, 'video.gif'))
  expect(gif).toEqual({ head: 'GIF89a', frames: 16, width: 320 }) // il video è largo 320: non si ingrandisce
})

test('estrai audio: MP3, WAV, originale; senza audio si dice', async ({ page }) => {
  await open(page, 'estrai-audio', 'video.mp4')
  await axe(page)
  for (const [choice, name] of [['MP3', 'video.mp3'], ['WAV', 'video.wav'], ['Originale', 'video.m4a']]) {
    await page.locator('label.choice', { hasText: choice }).click()
    await page.getByRole('button', { name: 'Estrai' }).click()
    const { duration } = await audio(page, name)
    expect(Math.abs(duration - 4), `${name}: ${duration} s`).toBeLessThan(0.15)
    await page.getByRole('button', { name: 'Cambia opzioni' }).click()
  }
  await page.getByRole('button', { name: 'Togli tutto' }).click()
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/muto.mp4')
  await page.getByRole('button', { name: 'Estrai' }).click()
  await expect(page.getByRole('alert')).toContainText('non ha audio')
})

test('converti audio: ogni formato si riapre con la stessa durata, anche più file', async ({ page }) => {
  await open(page, 'converti-audio', 'tono.wav')
  await axe(page)
  for (const [format, head] of [['MP3', ''], ['FLAC', 'fLaC'], ['OGG', 'OggS'], ['WAV', 'RIFF']]) {
    await page.locator('label.choice', { hasText: format }).click()
    await page.getByRole('button', { name: 'Converti' }).click()
    const out = await audio(page, `tono.${format.toLowerCase()}`)
    expect(Math.abs(out.duration - 2), `${format}: ${out.duration} s`).toBeLessThan(0.15)
    if (head) expect(out.head).toBe(head)
    await page.getByRole('button', { name: 'Cambia opzioni' }).click()
  }
  await page.getByRole('button', { name: 'Togli tutto' }).click()
  await page.locator('input[type=file]').setInputFiles(['tono.wav', 'altro.wav'].map((name) => ({ name, mimeType: 'audio/wav', buffer: readFileSync('tests/fixtures/tono.wav') })))
  await page.getByRole('button', { name: 'Converti' }).click()
  await href(page, 'tono.wav')
  await href(page, 'altro.wav')
})

test('PDF: uno si divide, due si uniscono, intervallo sbagliato segnalato', async ({ page }) => {
  await open(page, 'unisci-dividi-pdf', 'pagina.pdf')
  await axe(page)
  await page.getByLabel('Intervalli').fill('9')
  await page.getByRole('button', { name: 'Unisci o dividi' }).click()
  await expect(page.getByRole('alert')).toContainText('Controlla le pagine')
  await page.getByLabel('Intervalli').fill('1')
  await page.getByRole('button', { name: 'Unisci o dividi' }).click()
  await href(page, 'pagina-1.pdf')
  await page.getByRole('button', { name: 'Altri file' }).click()
  await page.locator('input[type=file]').setInputFiles(['tests/fixtures/pagina.pdf', 'tests/fixtures/pagina.pdf'])
  await expect(page.getByText('nell’ordine dell’elenco')).toBeVisible()
  await axe(page)
  await page.getByRole('button', { name: 'Unisci o dividi' }).click()
  await href(page, 'pagina.pdf')
})
