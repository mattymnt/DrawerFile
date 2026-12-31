// Files dropped on the home page, to hand to the chosen tool (they stay in memory, never leave the page).
let pending: File[] = []
export const setPendingFiles = (files: File[]) => void (pending = files)
export const getPendingFiles = () => pending
