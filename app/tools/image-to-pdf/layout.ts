export type PageSize = 'a4' | 'image'
const A4 = [595.28, 841.89]
const MAX_SIDE = 14400 // limite di Acrobat per una pagina

/** Misure in punti (1/72 di pollice). `margin` è uguale sui quattro lati. */
export function layout(width: number, height: number, size: PageSize, margin: number) {
  const a4 = width > height ? [A4[1], A4[0]] : A4
  const scale = size === 'a4'
    ? Math.min((a4[0] - 2 * margin) / width, (a4[1] - 2 * margin) / height)
    : Math.min(0.75, (MAX_SIDE - 2 * margin) / Math.max(width, height)) // 0.75 = 96 pixel per pollice
  const image = { width: width * scale, height: height * scale }
  const page = size === 'a4' ? a4 : [image.width + 2 * margin, image.height + 2 * margin]
  return { page: page as [number, number], image: { x: (page[0] - image.width) / 2, y: (page[1] - image.height) / 2, ...image } }
}
