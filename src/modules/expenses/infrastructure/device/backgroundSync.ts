export const SYNC_TAG = 'expenses'

/** Asks the browser to sync when there is connection, even with the app closed. */
export async function requestBackgroundSync(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    // Only some browsers have it, such as Chrome on Android.
    await registration?.sync?.register(SYNC_TAG)
  } catch {
    // Not allowed on this device: the app will sync when it is opened.
  }
}
