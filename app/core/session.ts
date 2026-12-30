// File lasciati sulla home, da consegnare al tool scelto (restano in memoria, non escono dalla pagina).
let pending: File[] = []
export const setPendingFiles = (files: File[]) => void (pending = files)
export const getPendingFiles = () => pending
