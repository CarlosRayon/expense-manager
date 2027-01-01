/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { type PrecacheEntry, Serwist } from 'serwist'
import { SYNC_TAG } from '@/modules/expenses/infrastructure/device/backgroundSync'
import { deviceUseCases } from '@/modules/expenses/infrastructure/device/container'
import { deviceNotebook } from '@/modules/notebook/infrastructure/device/container'

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
}

/** Not in the TypeScript library yet. */
interface SyncEvent extends ExtendableEvent {
  tag: string
}

const serwist = new Serwist({
  // The pages and all their files, so that they open at once and offline. A new
  // version replaces them all together, only when it is completely downloaded.
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    // What is being looked at. The page is the same, and it reads it by itself.
    ignoreURLParametersMatching: [/^(mes|periodo|concepto|por)$/],
    navigateFallback: '/',
    navigateFallbackAllowlist: [/^\/(\?.*)?$/],
    plugins: [
      {
        // With the session expired they lead to the login page. Keep the
        // version already installed instead of saving that.
        cacheWillUpdate: async ({ response }) =>
          response.ok && !response.redirected ? response : null,
      },
    ],
  },
  skipWaiting: true,
  clientsClaim: true,
})

// Android sends what is waiting as soon as there is connection, even with the
// app closed. On iPhone it is sent the next time the app is open.
self.addEventListener('sync', (event) => {
  const { tag } = event as SyncEvent
  if (tag === SYNC_TAG) (event as SyncEvent).waitUntil(sendWaiting())
})

async function sendWaiting() {
  const results = await Promise.all([
    deviceUseCases().syncDevice.execute(),
    deviceNotebook().sync.execute(),
  ])
  // The browser tries again later when this fails.
  if (results.includes('offline')) throw new Error('Still offline')
}

serwist.addEventListeners()
