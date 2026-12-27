import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import { APPLY_THEME } from '@/ui/app/theme'

import './globals.css'

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })

export const metadata: Metadata = {
  title: 'Gastos',
  description: 'Cuentas mensuales compartidas',
  appleWebApp: { capable: true, title: 'Gastos', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1e1c' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // The theme is set before React starts.
    <html lang="es" className={figtree.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPLY_THEME }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
