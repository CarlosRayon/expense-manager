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
  countWaiting,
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
import {
  countUnsent,
  type DeviceNotebooks,
  type Notebook,
  openNotebook,
} from '@/modules/notebook/domain/DeviceNotebooks'
import type {
  PrivateExpense,
  PrivateExpenseProblem,
} from '@/modules/notebook/domain/PrivateExpense'
import { deviceNotebook } from '@/modules/notebook/infrastructure/device/container'

interface LedgerContextValue {
  /** Null while it is being read, and always on the server. */
  ledger: DeviceLedger | null
  expenses: Expense[]
  /** Deleted ones included: some expenses may still have them. */
  tags: Tag[]
  reminders: Reminder[]
  /** Of whoever is logged in. Null until the server has said who it is. */
  notebook: Notebook | null
  /** Everything that only this device has. */
  waiting: number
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
  savePrivate: (
    expense: PrivateExpense
  ) => Promise<'done' | PrivateExpenseProblem>
  removePrivate: (expense: PrivateExpense) => Promise<void>
  renamePrivateTag: (tag: string, name: string) => Promise<'done' | 'wrong-tag'>
  removePrivateTag: (tag: string) => Promise<void>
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
  const [notebooks, setNotebooks] = useState<DeviceNotebooks | null>(null)
  const [sync, setSync] = useState<LedgerContextValue['sync']>('syncing')
  const [isBroken, setIsBroken] = useState(false)

  const syncNow = useCallback(async () => {
    setSync('syncing')
    const results = await Promise.all(
      [deviceUseCases().syncDevice, deviceNotebook().sync].map((part) =>
        part.execute().catch((error): SyncResult => {
          console.error('Could not sync', error)
          return 'failed'
        })
      )
    )
    const result = results.find((result) => result !== 'synced') ?? 'synced'
    setSync(result)
    if (result === 'offline') void requestBackgroundSync()
  }, [])

  useEffect(() => {
    const { ledger: store } = deviceUseCases()
    const { store: notebookStore } = deviceNotebook()
    const handleBroken = (error: unknown) => {
      console.error('Could not read the accounts of the device', error)
      setIsBroken(true)
    }
    const refresh = () => store.read().then(setLedger, handleBroken)
    const refreshNotebook = () =>
      notebookStore.read().then(setNotebooks, handleBroken)
    const syncIfVisible = () => {
      if (document.visibilityState === 'visible') void syncNow()
    }

    const unsubscribe = store.subscribe(refresh)
    const unsubscribeNotebook = notebookStore.subscribe(refreshNotebook)
    void Promise.all([refresh(), refreshNotebook()]).then(syncNow)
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
      unsubscribeNotebook()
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
      notebook: notebooks && openNotebook(notebooks),
      waiting:
        (ledger ? countWaiting(ledger) : 0) +
        (notebooks ? countUnsent(notebooks) : 0),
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
      savePrivate: (expense) => change(deviceNotebook().write.save(expense)),
      removePrivate: (expense) =>
        change(deviceNotebook().write.remove(expense)),
      renamePrivateTag: (tag, name) =>
        change(deviceNotebook().write.renameTag(tag, name)),
      removePrivateTag: (tag) => change(deviceNotebook().write.removeTag(tag)),
      settle: async (request) => {
        const result = await deviceUseCases().settleMonth.execute(request)
        const hasAnswered = result === 'done' || result === 'changed'
        setSync(hasAnswered ? 'synced' : result)
        return result
      },
      forget: async () => {
        const { ledger: store } = deviceUseCases()
        const { store: notebookStore } = deviceNotebook()
        await store.exclusively(() => store.clear())
        await notebookStore.exclusively(() => notebookStore.clear())
      },
    }
  }, [ledger, notebooks, sync, isBroken, syncNow])

  return <LedgerContext value={value}>{children}</LedgerContext>
}
