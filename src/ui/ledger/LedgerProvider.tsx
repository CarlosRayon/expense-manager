'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { SaveReminderResult } from '@/modules/expenses/application/ManageReminders'
import type { RenameResult } from '@/modules/expenses/application/ManageTags'
import type { SettleResult } from '@/modules/expenses/application/SettleFromDevice'
import type { SyncResult } from '@/modules/expenses/application/SyncDevice'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import {
  currentExpenses,
  currentReminders,
  currentTags,
  type DeviceLedger,
} from '@/modules/expenses/domain/DeviceLedger'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { SettleRequest } from '@/modules/expenses/domain/LedgerServer'
import type { Reminder } from '@/modules/expenses/domain/Reminder'
import type { Tag } from '@/modules/expenses/domain/Tag'
import { requestBackgroundSync } from '@/modules/expenses/infrastructure/device/backgroundSync'
import { deviceUseCases } from '@/modules/expenses/infrastructure/device/container'

interface LedgerContextValue {
  /** Null while it is being read, and always on the server. */
  ledger: DeviceLedger | null
  expenses: Expense[]
  /** Deleted ones included: some expenses may still have them. */
  tags: Tag[]
  reminders: Reminder[]
  sync: 'syncing' | SyncResult
  /** Nothing to show yet: it is being read, or downloaded for the first time. */
  isLoading: boolean
  /** The device does not let the app keep anything. */
  isBroken: boolean
  save: (expenses: Expense[]) => Promise<void>
  remove: (expenses: Expense[]) => Promise<void>
  resolve: (expenseId: string, keep: 'mine' | 'theirs') => Promise<void>
  /** Null when the name is empty. */
  createTag: (category: CategoryId, name: string) => Promise<Tag | null>
  renameTag: (tag: Tag, name: string) => Promise<RenameResult>
  removeTag: (tag: Tag) => Promise<void>
  saveReminder: (reminder: Reminder) => Promise<SaveReminderResult>
  removeReminder: (reminder: Reminder) => Promise<void>
  settle: (request: SettleRequest) => Promise<SettleResult>
  /** Deletes the copy of the device. */
  forget: () => Promise<void>
}

const LedgerContext = createContext<LedgerContextValue | null>(null)

const SYNC_INTERVAL_IN_MS = 60_000

export function useLedger(): LedgerContextValue {
  const value = useContext(LedgerContext)
  if (!value) throw new Error('useLedger needs a LedgerProvider')
  return value
}

export default function LedgerProvider({ children }: { children: ReactNode }) {
  const [ledger, setLedger] = useState<DeviceLedger | null>(null)
  const [sync, setSync] = useState<LedgerContextValue['sync']>('syncing')
  const [isBroken, setIsBroken] = useState(false)

  const syncNow = useCallback(async () => {
    setSync('syncing')
    const result = await deviceUseCases()
      .syncDevice.execute()
      .catch((error): SyncResult => {
        console.error('Could not sync', error)
        return 'failed'
      })
    setSync(result)
    if (result === 'offline') void requestBackgroundSync()
  }, [])

  useEffect(() => {
    const { ledger: store } = deviceUseCases()
    const refresh = () =>
      store.read().then(setLedger, (error) => {
        console.error('Could not read the accounts of the device', error)
        setIsBroken(true)
      })
    const syncIfVisible = () => {
      if (document.visibilityState === 'visible') void syncNow()
    }

    const unsubscribe = store.subscribe(refresh)
    void refresh().then(syncNow)
    // Asks the system not to delete the accounts when it needs space.
    if (matchMedia('(display-mode: standalone)').matches) {
      void navigator.storage?.persist?.()
    }

    const interval = setInterval(syncIfVisible, SYNC_INTERVAL_IN_MS)
    addEventListener('online', syncNow)
    addEventListener('offline', syncNow)
    document.addEventListener('visibilitychange', syncIfVisible)
    return () => {
      unsubscribe()
      clearInterval(interval)
      removeEventListener('online', syncNow)
      removeEventListener('offline', syncNow)
      document.removeEventListener('visibilitychange', syncIfVisible)
    }
  }, [syncNow])

  const value = useMemo((): LedgerContextValue => {
    /** Safe on the device first, sent right after without waiting for it. */
    const change = async <T,>(work: Promise<T>): Promise<T> => {
      const result = await work
      void syncNow()
      return result
    }
    return {
      ledger,
      expenses: ledger ? currentExpenses(ledger) : [],
      tags: ledger ? currentTags(ledger) : [],
      reminders: ledger ? currentReminders(ledger) : [],
      sync,
      isLoading: !ledger || (sync === 'syncing' && !ledger.syncedAt),
      isBroken,
      save: (expenses) =>
        change(deviceUseCases().changeExpenses.save(expenses)),
      remove: (expenses) =>
        change(deviceUseCases().changeExpenses.remove(expenses)),
      resolve: (expenseId, keep) =>
        change(deviceUseCases().changeExpenses.resolve(expenseId, keep)),
      createTag: (category, name) =>
        change(deviceUseCases().manageTags.create(category, name)),
      renameTag: (tag, name) =>
        change(deviceUseCases().manageTags.rename(tag, name)),
      removeTag: (tag) => change(deviceUseCases().manageTags.remove(tag)),
      saveReminder: (reminder) =>
        change(deviceUseCases().manageReminders.save(reminder)),
      removeReminder: (reminder) =>
        change(deviceUseCases().manageReminders.remove(reminder)),
      settle: async (request) => {
        const result = await deviceUseCases().settleMonth.execute(request)
        const hasAnswered = result === 'done' || result === 'changed'
        setSync(hasAnswered ? 'synced' : result)
        return result
      },
      forget: () => {
        const { ledger: store } = deviceUseCases()
        return store.exclusively(() => store.clear())
      },
    }
  }, [ledger, sync, isBroken, syncNow])

  return <LedgerContext value={value}>{children}</LedgerContext>
}
