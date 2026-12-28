import { useSyncExternalStore } from 'react'
import {
  type CategoryLayout,
  ORIGINAL_LAYOUT,
} from '@/modules/expenses/domain/CategoryLayout'
import { deviceUseCases } from '@/modules/expenses/infrastructure/device/container'

/** How this device shows the categories. */
export function useCategoryLayout(): CategoryLayout {
  return useSyncExternalStore(
    (listener) => deviceUseCases().categoryLayout.subscribe(listener),
    () => deviceUseCases().categoryLayout.read(),
    // The server does not know it.
    () => ORIGINAL_LAYOUT
  )
}

/** Not while rendering: only when something is pressed. */
export const arrangeCategories = () => deviceUseCases().arrangeCategories
