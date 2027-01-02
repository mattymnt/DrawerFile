const it = {
  loading: 'Sto preparando la pagina…', tools: 'Strumenti', select: 'Seleziona', text: 'Testo', image: 'Immagine',
  undo: 'Annulla modifica', redo: 'Ripeti', zoomIn: 'Ingrandisci', zoomOut: 'Rimpicciolisci',
  previous: 'Pagina precedente', next: 'Pagina successiva', page: 'Pagina', of: 'di', pageArea: 'Pagina del documento',
  objects: 'Aggiunte', none: 'Non hai ancora aggiunto niente.', delete: 'Elimina', properties: 'Proprietà',
  content: 'Testo da scrivere', size: 'Grandezza', color: 'Colore', font: 'Carattere', bold: 'Grassetto', italic: 'Corsivo',
  sans: 'Senza grazie', serif: 'Con grazie', mono: 'Spaziatura fissa',
  x: 'Da sinistra (punti)', y: 'Dall’alto (punti)', width: 'Larghezza (punti)', height: 'Altezza (punti)',
  place: 'Tocca la pagina dove vuoi scrivere.', move: 'Trascina per spostare, oppure usa le frecce.',
  missing: 'Queste lettere non ci sono nel carattere e non si possono salvare:',
  signed: 'Questo PDF ha una firma digitale: salvandolo non sarà più valida.',
}
const en: typeof it = {
  loading: 'Preparing the page…', tools: 'Tools', select: 'Select', text: 'Text', image: 'Image',
  undo: 'Undo', redo: 'Redo', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  previous: 'Previous page', next: 'Next page', page: 'Page', of: 'of', pageArea: 'Document page',
  objects: 'Additions', none: 'Nothing added yet.', delete: 'Delete', properties: 'Properties',
  content: 'Text to write', size: 'Size', color: 'Color', font: 'Font', bold: 'Bold', italic: 'Italic',
  sans: 'Sans serif', serif: 'Serif', mono: 'Monospace',
  x: 'From left (points)', y: 'From top (points)', width: 'Width (points)', height: 'Height (points)',
  place: 'Tap the page where you want to write.', move: 'Drag to move, or use the arrow keys.',
  missing: 'The font has no shape for these letters, so they can’t be saved:',
  signed: 'This PDF has a digital signature: saving it makes the signature invalid.',
}
export const texts = { it, en }
export type Text = typeof it
