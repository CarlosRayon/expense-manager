export type Theme = 'light' | 'dark'
/** Null follows the device. */
export type ThemeChoice = Theme | null

const KEY = 'theme'
const listeners = new Set<() => void>()

/**
 * Runs before the first paint. The page is saved on the device, the same for
 * everyone, so the server cannot choose the theme.
 */
export const APPLY_THEME = `try{const theme=localStorage.getItem('${KEY}');if(theme)document.documentElement.dataset.theme=theme}catch{}`

export const chosenTheme = (): ThemeChoice =>
  (document.documentElement.dataset.theme as Theme | undefined) ?? null

export function chooseTheme(choice: ThemeChoice) {
  if (choice) {
    document.documentElement.dataset.theme = choice
    localStorage.setItem(KEY, choice)
  } else {
    delete document.documentElement.dataset.theme
    localStorage.removeItem(KEY)
  }
  listeners.forEach((listener) => listener())
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function toggleTheme() {
  const isSystemDark = matchMedia('(prefers-color-scheme: dark)').matches
  const current = chosenTheme() ?? (isSystemDark ? 'dark' : 'light')
  chooseTheme(current === 'dark' ? 'light' : 'dark')
}
