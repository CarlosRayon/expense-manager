'use client'

import { useEffect } from 'react'

/**
 * Saves the app on the device and keeps it up to date. Only for private pages:
 * without a session there is nothing to save yet.
 */
export default function AppUpdater() {
  useEffect(() => {
    const { serviceWorker } = navigator
    if (process.env.NODE_ENV !== 'production' || !serviceWorker) return

    let isOutdated = false
    let isFirstTime = !serviceWorker.controller

    const handleNewVersion = () => {
      isOutdated = !isFirstTime
      isFirstTime = false
    }
    const handleVisibility = async () => {
      if (document.visibilityState === 'visible') {
        const registration = await serviceWorker.getRegistration()
        await registration?.update().catch(() => {})
      } else if (isOutdated && !document.querySelector('dialog[open]')) {
        // Out of sight and with nothing half written.
        location.reload()
      }
    }

    serviceWorker.register('/serwist/sw.js', { scope: '/' }).catch((error) => {
      console.error('Could not save the app on the device', error)
    })
    serviceWorker.addEventListener('controllerchange', handleNewVersion)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      serviceWorker.removeEventListener('controllerchange', handleNewVersion)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return null
}
