export type Theme = 'light' | 'dark'

/** Kept in a cookie so the server already renders the right theme. */
export const THEME_COOKIE = 'theme'

/** Undefined means "same as the system". */
export function readTheme(value: string | undefined): Theme | undefined {
  return value === 'light' || value === 'dark' ? value : undefined
}
