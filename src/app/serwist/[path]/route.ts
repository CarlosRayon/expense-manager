import { createSerwistRoute } from '@serwist/turbopack'

// Builds the service worker (src/app/sw.ts) and serves it at /serwist/sw.js.
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    // The page has no data in it: the accounts are read from the device.
    additionalPrecacheEntries: [{ url: '/', revision: crypto.randomUUID() }],
    globPatterns: ['.next/static/**/*.{js,css,woff2}', 'public/icons/*.png'],
    swSrc: 'src/app/sw.ts',
    useNativeEsbuild: true,
  })
