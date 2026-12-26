'use client'

import { Moon, Sun } from 'lucide-react'
import { readTheme, THEME_COOKIE } from '@/ui/theme'

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60

function toggleTheme() {
  const root = document.documentElement
  const systemTheme = matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
  const current = readTheme(root.dataset.theme) ?? systemTheme
  const next = current === 'dark' ? 'light' : 'dark'

  root.dataset.theme = next
  document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`
}

export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="text-muted hover:bg-field hover:text-ink grid size-11 place-items-center rounded-xl"
    >
      <Moon aria-hidden className="size-5 dark:hidden" />
      <Sun aria-hidden className="hidden size-5 dark:block" />
      <span className="sr-only dark:hidden">Cambiar a modo oscuro</span>
      <span className="sr-only hidden dark:block">Cambiar a modo claro</span>
    </button>
  )
}
