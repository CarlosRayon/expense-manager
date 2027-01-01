import { createSerwistRoute } from '@serwist/turbopack'

/** The private pages, to open them without connection. None has any data. */
const PAGES = [
  '/',
  '/graficos',
  '/recordatorios',
  '/privado',
  '/ajustes',
  '/ajustes/etiquetas',
]

const revision = crypto.randomUUID()

// Builds the service worker (src/app/sw.ts) and serves it at /serwist/sw.js.
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    additionalPrecacheEntries: PAGES.map((url) => ({ url, revision })),
    globPatterns: ['.next/static/**/*.{js,css,woff2}', 'public/icons/*.png'],
    swSrc: 'src/app/sw.ts',
    useNativeEsbuild: true,
  })
