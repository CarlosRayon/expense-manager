import type { Metadata } from 'next'
import { Figtree } from 'next/font/google'
import { cookies } from 'next/headers'
import { readTheme, THEME_COOKIE } from '@/ui/theme'

import './globals.css'

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })

export const metadata: Metadata = {
  title: 'Calculadora de gastos',
  description: 'Cuentas mensuales compartidas',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const theme = readTheme((await cookies()).get(THEME_COOKIE)?.value)

  return (
    <html lang="es" data-theme={theme} className={figtree.variable}>
      <body>{children}</body>
    </html>
  )
}
