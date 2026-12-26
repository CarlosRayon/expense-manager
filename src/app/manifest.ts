import type { MetadataRoute } from 'next'

/** Previews use a test database, so the installed app must look different. */
const NAME =
  process.env.VERCEL_ENV === 'preview' ? 'Gastos (pruebas)' : 'Gastos'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: NAME,
    short_name: NAME,
    description: 'Cuentas mensuales compartidas',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#111412',
    theme_color: '#1a1e1c',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
