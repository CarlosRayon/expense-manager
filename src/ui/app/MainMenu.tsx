'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SECTIONS } from './sections'

/**
 * A bar at the bottom on phones, only with icons, and part of the header on
 * wider screens.
 */
export default function MainMenu() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Secciones"
      className="border-line bg-surface fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:pb-0"
    >
      <ul className="mx-auto flex h-16 max-w-md md:h-auto md:gap-1">
        {SECTIONS.map(({ href, label, icon: Icon }) => {
          const isCurrent = pathname.split('/')[1] === href.slice(1)
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                prefetch
                aria-current={isCurrent ? 'page' : undefined}
                className="group text-muted hover:text-ink aria-[current]:text-ink md:aria-[current]:bg-field relative flex h-full items-center justify-center aria-[current]:font-semibold md:min-h-11 md:gap-2 md:rounded-xl md:px-4 md:text-base"
              >
                <span className="group-aria-[current]:bg-canvas group-aria-[current]:border-line grid h-10 w-14 place-items-center rounded-full border border-transparent md:size-auto md:border-0 md:group-aria-[current]:bg-transparent">
                  <Icon aria-hidden className="size-6 md:size-4" />
                </span>
                <span className="sr-only md:not-sr-only">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
