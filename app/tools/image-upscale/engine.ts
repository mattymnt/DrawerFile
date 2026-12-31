// Stessa scelta per la pagina (quanto scaricare) e per il worker (quale motore avviare).
// Il motore WebGPU sa usare anche il processore, se la scheda video poi non è disponibile.
export const useGpu = typeof navigator !== 'undefined' && 'gpu' in navigator
