export type Theme = 'light' | 'dark'

const KEY = 'theme'

/**
 * Runs before the first paint. The page is saved on the device, the same for
 * everyone, so the server cannot choose the theme.
 */
export const APPLY_THEME = `try{const theme=localStorage.getItem('${KEY}');if(theme)document.documentElement.dataset.theme=theme}catch{}`

export function toggleTheme() {
  const root = document.documentElement
  const isSystemDark = matchMedia('(prefers-color-scheme: dark)').matches
  const current = root.dataset.theme ?? (isSystemDark ? 'dark' : 'light')
  const next: Theme = current === 'dark' ? 'light' : 'dark'

  root.dataset.theme = next
  localStorage.setItem(KEY, next)
}
