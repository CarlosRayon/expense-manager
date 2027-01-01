import 'fake-indexeddb/auto'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { InvalidData } from '@/modules/shared/application/readData'
import { ChangeExpenses } from './application/ChangeExpenses'
import {
  readSettleReply,
  readSettleRequest,
  readSyncReply,
  readSyncRequest,
  settleReplyToData,
  settleRequestToData,
  syncReplyToData,
  syncRequestToData,
} from './application/ledgerData'
import { ManageReminders } from './application/ManageReminders'
import { ManageTags } from './application/ManageTags'
import { SettleFromDevice } from './application/SettleFromDevice'
import { SettleMonth } from './application/SettleMonth'
import { SyncDevice } from './application/SyncDevice'
import { SyncLedger } from './application/SyncLedger'
import { CalendarDate } from './domain/CalendarDate'
import type { CategoryId } from './domain/Category'
import {
  currentExpenses,
  currentReminders,
  currentTags,
} from './domain/DeviceLedger'
import type { Expense } from './domain/Expense'
import { ServerUnavailable } from '@/modules/shared/domain/ServerUnavailable'
import type {
  LedgerServer,
  SettleRequest,
  SyncRequest,
} from './domain/LedgerServer'
import { Money } from './domain/Money'
import { Month } from './domain/Month'
import type { Reminder } from './domain/Reminder'
import { type Tag, tagOf, tagsInUse } from './domain/Tag'
import { accountOf } from './domain/accountsByMonth'
import { IndexedDbLedgerStore } from './infrastructure/device/IndexedDbLedgerStore'
import { hashedCopyId } from './infrastructure/hashedCopyId'
import { PostgresLedger } from './infrastructure/postgres/PostgresLedger'

// A real Postgres in memory, with the same migrations as production.
const client = new PGlite()
const db = drizzle(client)
const ledger = new PostgresLedger(db)
const clock = { today: '', now: () => new Date(clock.today) }
const december = Month.parse('2026-12')!

// Node has no locks yet. Here each phone does one thing at a time.
vi.stubGlobal('navigator', {
  locks: { request: (_name: string, work: () => unknown) => work() },
})

const throughJson = (data: unknown): unknown => JSON.parse(JSON.stringify(data))

type Network = 'ok' | 'offline' | 'loses-answers'

/** The connection of one phone, which can fail before or after arriving. */
class TestServer implements LedgerServer {
  network: Network = 'ok'
  /** Runs once, while the request is on its way. */
  meanwhile: (() => Promise<unknown>) | null = null

  sync(request: SyncRequest) {
    return this.send(async () => {
      const received = readSyncRequest(throughJson(syncRequestToData(request)))
      const reply = await new SyncLedger(ledger, clock, hashedCopyId).execute(
        received
      )
      return readSyncReply(throughJson(syncReplyToData(reply)))
    })
  }

  settle(request: SettleRequest) {
    return this.send(async () => {
      const received = readSettleRequest(
        throughJson(settleRequestToData(request))
      )
      const reply = await new SettleMonth(ledger, clock).execute(received)
      return readSettleReply(throughJson(settleReplyToData(reply)))
    })
  }

  private async send<T>(work: () => Promise<T>): Promise<T> {
    if (this.network === 'offline') throw new ServerUnavailable('offline')
    const reply = await work()
    const { meanwhile } = this
    this.meanwhile = null
    await meanwhile?.()
    if (this.network === 'loses-answers') throw new ServerUnavailable('offline')
    return reply
  }
}

let phones = 0
function newPhone() {
  const store = new IndexedDbLedgerStore(`phone-${++phones}`)
  const server = new TestServer()
  const sync = new SyncDevice(store, server, clock)
  const changes = new ChangeExpenses(store)
  const tags = new ManageTags(store)
  const reminders = new ManageReminders(store)
  const settle = new SettleFromDevice(store, server, sync, clock)
  return {
    server,
    sync: () => sync.execute(),
    save: (...expenses: Expense[]) => changes.save(expenses),
    remove: (...expenses: Expense[]) => changes.remove(expenses),
    resolve: (expense: Expense, keep: 'mine' | 'theirs') =>
      changes.resolve(expense.id, keep),
    settle: async (isPaid = true) => {
      const expected = accountOf(
        december,
        currentExpenses(await store.read()),
        (await store.read()).payments
      ).outstanding()
      return settle.execute({ month: december, isPaid, expected })
    },
    outstanding: async () => {
      const { payments } = await store.read()
      const expenses = currentExpenses(await store.read())
      return accountOf(december, expenses, payments).outstanding()?.amount.cents
    },
    amounts: async () =>
      currentExpenses(await store.read()).map(({ amount }) => amount.toEuros()),
    expenses: async () => currentExpenses(await store.read()),
    addTag: async (name: string, category: CategoryId = 'compras') =>
      (await tags.create(category, name))!,
    renameTag: (tag: Tag, name: string) => tags.rename(tag, name),
    removeTag: (tag: Tag) => tags.remove(tag),
    /** What it offers in "Compras", like "Lidl 2". */
    offers: async () => {
      const ledger = await store.read()
      const known = currentTags(ledger)
      return tagsInUse(known, 'compras', currentExpenses(ledger)).map(
        ({ tag, uses }) => `${tag.name} ${uses}`
      )
    },
    /** The name of the tag of each expense. */
    tagged: async () => {
      const ledger = await store.read()
      return currentExpenses(ledger).map(
        (expense) => tagOf(expense, currentTags(ledger))?.name
      )
    },
    tagQueue: async () =>
      (await store.read()).tagChanges.map(({ name }) => name),
    remind: (reminder: Reminder) => reminders.save(reminder),
    forgetReminder: (reminder: Reminder) => reminders.remove(reminder),
    /** Like "IBI, casa, 2027-09-01, 2027-11-05". */
    reminders: async () =>
      currentReminders(await store.read()).map(
        ({ comment, category, from, until, isYearly }) =>
          [
            comment,
            category,
            from,
            ...(until ? [until] : []),
            ...(isYearly ? ['every year'] : []),
          ].join(', ')
      ),
    reminderQueue: async () =>
      (await store.read()).reminderChanges.map(({ comment }) => comment),
    queue: async () =>
      (await store.read()).changes.map(({ conflict }) =>
        conflict ? 'conflict' : 'waiting'
      ),
  }
}

let written = 0
const expense = (euros: number, values: Partial<Expense> = {}): Expense => ({
  id: crypto.randomUUID(),
  month: december,
  day: 26,
  payer: 'carlos',
  category: 'compras',
  amount: Money.fromCents(Math.round(euros * 100)),
  comment: null,
  isRecurring: false,
  tagId: null,
  createdAt: new Date(++written),
  ...values,
})
const worth = (euros: number, original: Expense): Expense => ({
  ...original,
  amount: Money.fromCents(euros * 100),
})

/** Two phones that already know about the same expense of 10 €. */
async function twoPhones() {
  const [carlos, ines, shared] = [newPhone(), newPhone(), expense(10)]
  await carlos.save(shared)
  await carlos.sync()
  await ines.sync()
  return { carlos, ines, shared }
}

beforeAll(() => migrate(db, { migrationsFolder: 'migrations' }))
beforeEach(async () => {
  clock.today = '2026-12-27T12:00Z'
  await client.exec('truncate expenses, monthly_accounts, tags, reminders')
})

describe('two phones', () => {
  it('keep what both wrote without connection', async () => {
    const { carlos, ines } = await twoPhones()
    carlos.server.network = ines.server.network = 'offline'
    await carlos.save(expense(20))
    await ines.save(expense(30), expense(40))
    expect(await carlos.sync()).toBe('offline')
    expect(await carlos.amounts()).toEqual([10, 20])
    expect(await ines.amounts()).toEqual([10, 30, 40])

    carlos.server.network = ines.server.network = 'ok'
    await Promise.all([carlos.sync(), ines.sync()])
    await carlos.sync()
    await ines.sync()
    for (const phone of [carlos, ines]) {
      expect(await phone.amounts()).toEqual([10, 20, 30, 40])
      expect(await phone.queue()).toEqual([])
    }
  })

  it('give back every detail of an expense', async () => {
    const [carlos, ines] = [newPhone(), newPhone()]
    const refund = expense(-3.21, {
      day: null,
      payer: 'ines',
      category: 'santillan',
      comment: 'cena con Ana',
    })
    await carlos.save(refund)
    await carlos.sync()
    await ines.sync()
    expect(await ines.expenses()).toEqual([refund])
  })

  it('see corrections and deletions of each other', async () => {
    const { carlos, ines, shared } = await twoPhones()
    await ines.save(worth(12, shared))
    await ines.sync()
    await carlos.sync()
    expect(await carlos.amounts()).toEqual([12])

    await carlos.remove(worth(12, shared))
    await carlos.sync()
    await ines.sync()
    expect(await ines.amounts()).toEqual([])
  })
})

describe('bad connection', () => {
  it('never duplicates an expense when the answer is lost', async () => {
    const phone = newPhone()
    const bread = expense(2)
    phone.server.network = 'loses-answers'
    await phone.save(bread)
    await phone.sync()
    await phone.sync()
    // Corrected without knowing that the first version did arrive.
    await phone.save(worth(3, bread))

    phone.server.network = 'ok'
    await phone.sync()
    expect(await phone.amounts()).toEqual([3])
    expect(await phone.queue()).toEqual([])
  })

  it('keeps what is written while a request is on its way', async () => {
    const phone = newPhone()
    const bread = expense(2)
    await phone.save(bread)
    phone.server.meanwhile = () => phone.save(worth(3, bread), expense(7))
    await phone.sync()
    expect(await phone.amounts()).toEqual([3, 7])
    expect(await phone.queue()).toEqual(['waiting', 'waiting'])

    await phone.sync()
    expect(await phone.amounts()).toEqual([3, 7])
    expect(await phone.queue()).toEqual([])
  })

  it('forgets an expense that was deleted before being sent', async () => {
    const phone = newPhone()
    const mistake = expense(99)
    await phone.save(mistake)
    await phone.remove(mistake)
    await phone.sync()
    expect(await phone.amounts()).toEqual([])
    expect(await phone.queue()).toEqual([])
  })
})

describe('both change the same expense', () => {
  async function conflict() {
    const { carlos, ines, shared } = await twoPhones()
    await ines.save(worth(12, shared))
    await carlos.save(worth(15, shared), expense(1))
    await ines.sync()
    await carlos.sync()
    return { carlos, ines, shared }
  }

  it('asks instead of overwriting, and sends everything else', async () => {
    const { carlos, ines } = await conflict()
    expect(await carlos.queue()).toEqual(['conflict'])
    expect(await carlos.amounts()).toEqual([12, 1])
    await ines.sync()
    expect(await ines.amounts()).toEqual([12, 1])
  })

  it.each([
    ['mine', 15],
    ['theirs', 12],
  ] as const)('can keep %s', async (keep, euros) => {
    const { carlos, ines, shared } = await conflict()
    await carlos.resolve(shared, keep)
    await carlos.sync()
    await ines.sync()
    for (const phone of [carlos, ines]) {
      expect(await phone.amounts()).toEqual([euros, 1])
      expect(await phone.queue()).toEqual([])
    }
  })

  it('does not delete what someone else has just corrected', async () => {
    const { carlos, ines, shared } = await twoPhones()
    await ines.save(worth(12, shared))
    await carlos.remove(shared)
    await ines.sync()
    await carlos.sync()
    expect(await carlos.queue()).toEqual(['conflict'])
    expect(await carlos.amounts()).toEqual([12])
  })

  it('does not bring back what someone else deleted unless asked', async () => {
    const { carlos, ines, shared } = await twoPhones()
    await ines.remove(shared)
    await carlos.save(worth(15, shared))
    await ines.sync()
    await carlos.sync()
    expect(await carlos.queue()).toEqual(['conflict'])
    expect(await carlos.amounts()).toEqual([])

    await carlos.resolve(shared, 'mine')
    await carlos.sync()
    await ines.sync()
    expect(await ines.amounts()).toEqual([15])
  })

  it('does not ask when both made the same change', async () => {
    const { carlos, ines, shared } = await twoPhones()
    await ines.save(worth(12, shared))
    await carlos.save(worth(12, shared))
    await ines.sync()
    await carlos.sync()
    expect(await carlos.queue()).toEqual([])
  })
})

describe('payments', () => {
  it('settle a month for both and can be undone', async () => {
    const { carlos, ines } = await twoPhones()
    expect(await ines.settle()).toBe('done')
    await carlos.sync()
    expect(await carlos.outstanding()).toBeUndefined()

    expect(await carlos.settle(false)).toBe('done')
    await ines.sync()
    expect(await ines.outstanding()).toBe(500)
  })

  it('leave only the difference when something is added later', async () => {
    const { carlos, ines } = await twoPhones()
    await ines.settle()
    await carlos.save(expense(6))
    await carlos.sync()
    expect(await carlos.outstanding()).toBe(300)
    expect(await carlos.settle()).toBe('done')
    expect(await carlos.outstanding()).toBeUndefined()
  })

  it('stop when the debt is not the one on screen', async () => {
    const { carlos, ines } = await twoPhones()
    await carlos.save(expense(6))
    await carlos.sync()
    expect(await ines.settle()).toBe('changed')
    expect(await ines.outstanding()).toBe(800)
    expect(await ines.settle()).toBe('done')
  })

  it('need connection', async () => {
    const { ines } = await twoPhones()
    ines.server.network = 'offline'
    expect(await ines.settle()).toBe('offline')
    expect(await ines.outstanding()).toBe(500)
  })
})

describe('recurring expenses', () => {
  const mortgage = (values: Partial<Expense> = {}) =>
    expense(800, { category: 'casa', isRecurring: true, day: 5, ...values })
  /** Like "2027-01-05 800 €", in the order of the calendar. */
  const list = async (phone: ReturnType<typeof newPhone>) =>
    (await phone.expenses())
      .map(({ month, day, amount }) => `${month}-${day} ${amount.toEuros()}`)
      .sort()
  const inMonth = async (phone: ReturnType<typeof newPhone>, month: string) =>
    (await phone.expenses()).find((item) => item.month.toString() === month)!

  it('are written once in every month that starts, for both', async () => {
    const [carlos, ines] = [newPhone(), newPhone()]
    await carlos.save(mortgage({ comment: 'hipoteca' }), expense(3))
    await carlos.sync()
    expect(await list(carlos)).toEqual(['2026-12-26 3', '2026-12-5 800'])

    clock.today = '2027-02-01T09:00Z'
    await Promise.all([carlos.sync(), ines.sync()])
    await carlos.sync()
    for (const phone of [carlos, ines]) {
      expect(await list(phone)).toEqual([
        '2026-12-26 3',
        '2026-12-5 800',
        '2027-01-5 800',
        '2027-02-5 800',
      ])
    }
    expect((await inMonth(ines, '2027-02')).comment).toBe('hipoteca')
  })

  it('start with the month of the household, not of the server', async () => {
    const phone = newPhone()
    await phone.save(mortgage())
    clock.today = '2026-12-31T22:59Z'
    await phone.sync()
    expect(await list(phone)).toHaveLength(1)
    clock.today = '2026-12-31T23:00Z'
    await phone.sync()
    expect(await list(phone)).toHaveLength(2)
  })

  it('also appear when they are sent weeks later', async () => {
    const phone = newPhone()
    await phone.save(mortgage())
    clock.today = '2027-01-20T09:00Z'
    await phone.sync()
    expect(await list(phone)).toEqual(['2026-12-5 800', '2027-01-5 800'])
  })

  it('change from one month on and never in the past', async () => {
    const phone = newPhone()
    await phone.save(mortgage())
    clock.today = '2027-01-02T09:00Z'
    await phone.sync()
    await phone.save(worth(850, await inMonth(phone, '2027-01')))
    clock.today = '2027-02-02T09:00Z'
    await phone.sync()
    expect(await list(phone)).toEqual([
      '2026-12-5 800',
      '2027-01-5 850',
      '2027-02-5 850',
    ])
  })

  it('stop when they are no longer recurring, also if deleted later', async () => {
    const phone = newPhone()
    await phone.save(mortgage())
    clock.today = '2027-01-02T09:00Z'
    await phone.sync()
    const last = { ...(await inMonth(phone, '2027-01')), isRecurring: false }
    await phone.save(last)
    clock.today = '2027-02-02T09:00Z'
    await phone.sync()
    expect(await list(phone)).toEqual(['2026-12-5 800', '2027-01-5 800'])

    await phone.remove(last)
    await phone.sync()
    expect(await list(phone)).toEqual(['2026-12-5 800'])
  })

  it.each([
    ['only one month', true, ['2026-12-5 800', '2027-02-5 800']],
    ['that month and the next ones', false, ['2026-12-5 800']],
  ])('can be deleted in %s', async (_, isRecurring, expected) => {
    const phone = newPhone()
    await phone.save(mortgage())
    clock.today = '2027-01-02T09:00Z'
    await phone.sync()
    await phone.remove({ ...(await inMonth(phone, '2027-01')), isRecurring })
    await phone.sync()
    expect(await list(phone)).toEqual(['2026-12-5 800'])
    clock.today = '2027-02-02T09:00Z'
    await phone.sync()
    expect(await list(phone)).toEqual(expected)
  })

  it.each([
    [31, [31, 28, 31, 30]],
    [30, [30, 28, 31, 30]],
    [15, [15, 15, 15, 15]],
    [null, [null, null, null, null]],
  ])('fit day %s in shorter months', async (day, expected) => {
    const phone = newPhone()
    await phone.save(mortgage({ month: Month.parse('2027-01')!, day }))
    clock.today = '2027-04-02T09:00Z'
    await phone.sync()
    const days = (await phone.expenses())
      .sort((one, other) => (one.month.isBefore(other.month) ? -1 : 1))
      .map((item) => item.day)
    expect(days).toEqual(expected)
  })

  it('keep repeating when an app that does not know them corrects one', async () => {
    const phone = newPhone()
    const original = mortgage()
    await phone.save(original)
    await phone.sync()
    await phone.save({ ...worth(810, original), isRecurring: undefined })
    clock.today = '2027-01-02T09:00Z'
    await phone.sync()
    expect(await list(phone)).toEqual(['2026-12-5 810', '2027-01-5 810'])
  })
})

describe('joint account', () => {
  it('is in the month but nobody owes it', async () => {
    const { carlos, ines } = await twoPhones()
    const water = expense(40, { payer: 'comun', category: 'agua' })
    await carlos.save(water)
    await carlos.sync()
    await ines.sync()
    expect(await ines.expenses()).toContainEqual(water)
    expect(await ines.outstanding()).toBe(500)

    expect(await ines.settle()).toBe('done')
    await ines.save(worth(60, water))
    await ines.sync()
    expect(await ines.outstanding()).toBeUndefined()
  })
})

describe('tags', () => {
  it('reach the other phone with the expenses that have them', async () => {
    const [carlos, ines] = [newPhone(), newPhone()]
    carlos.server.network = 'offline'
    const lidl = await carlos.addTag('  Lidl ')
    await carlos.save(expense(10, { tagId: lidl.id }), expense(20))
    await carlos.sync()
    expect(await carlos.offers()).toEqual(['Lidl 1'])

    carlos.server.network = 'ok'
    await carlos.sync()
    await ines.sync()
    expect(await carlos.tagQueue()).toEqual([])
    expect(await ines.offers()).toEqual(['Lidl 1'])
    expect(await ines.tagged()).toEqual(['Lidl', undefined])
  })

  it('are the same when both create them without connection', async () => {
    const [carlos, ines] = [newPhone(), newPhone()]
    const one = await carlos.addTag('Ahorramás')
    const other = await ines.addTag('ahorramas')
    await carlos.save(expense(10, { tagId: one.id }))
    await ines.save(expense(20, { tagId: other.id }))
    await carlos.sync()
    await ines.sync()
    await carlos.sync()
    for (const phone of [carlos, ines]) {
      expect(await phone.offers()).toEqual(['ahorramas 2'])
    }
  })

  it('are different in each category', async () => {
    const phone = newPhone()
    await phone.addTag('Varios')
    await phone.addTag('Varios', 'ocio')
    expect(await phone.offers()).toEqual(['Varios 0'])
  })

  it('are offered with the most used first', async () => {
    const phone = newPhone()
    await phone.addTag('Lidl')
    await phone.addTag('Frutería')
    const tagId = (await phone.addTag('Mercadona')).id
    await phone.save(expense(1, { tagId }), expense(2, { tagId }))
    expect(await phone.offers()).toEqual([
      'Mercadona 2',
      'Frutería 0',
      'Lidl 0',
    ])
  })

  it('change their name in every expense', async () => {
    const { carlos, ines, shared } = await twoPhones()
    const lidl = await carlos.addTag('Lidl')
    await carlos.save({ ...shared, tagId: lidl.id })
    await carlos.sync()
    await ines.sync()
    expect(await ines.renameTag(lidl, 'Lidl Centro')).toBe('done')
    await ines.sync()
    await carlos.sync()
    expect(await carlos.tagged()).toEqual(['Lidl Centro'])

    // The first name is free again.
    const another = await carlos.addTag('Lidl')
    expect(another.id).not.toBe(lidl.id)
    expect(await carlos.offers()).toEqual(['Lidl Centro 1', 'Lidl 0'])
  })

  it('stay in the expenses when deleted, and can come back', async () => {
    const { carlos, ines, shared } = await twoPhones()
    const lidl = await carlos.addTag('Lidl')
    await carlos.save({ ...shared, tagId: lidl.id })
    await carlos.removeTag(lidl)
    await carlos.sync()
    await ines.sync()
    expect(await ines.offers()).toEqual([])
    expect(await ines.tagged()).toEqual(['Lidl'])

    await ines.addTag('LIDL')
    await ines.sync()
    await carlos.sync()
    expect(await carlos.offers()).toEqual(['LIDL 1'])
  })

  it('never have the same name', async () => {
    const phone = newPhone()
    const lidl = await phone.addTag('Lidl')
    const [used, unused] = [
      await phone.addTag('Día'),
      await phone.addTag('Dia %'),
    ]
    await phone.save(expense(1, { tagId: used.id }))
    expect(await phone.renameTag(lidl, 'día')).toBe('taken')
    await phone.removeTag(used)
    await phone.removeTag(unused)
    expect(await phone.renameTag(lidl, 'dia')).toBe('taken-by-deleted')
    expect(await phone.renameTag(lidl, ' ')).toBe('invalid')
    expect(await phone.renameTag(lidl, 'x'.repeat(31))).toBe('invalid')
    expect(await phone.offers()).toEqual(['Lidl 0'])

    expect(await phone.renameTag(lidl, 'LIDL')).toBe('done')
    expect(await phone.renameTag(lidl, 'Dia %')).toBe('done')
    expect(await phone.offers()).toEqual(['Dia % 0'])
  })

  it('keep what is changed while a request is on its way', async () => {
    const phone = newPhone()
    const lidl = await phone.addTag('Lidl')
    phone.server.meanwhile = () => phone.renameTag(lidl, 'Lidl Centro')
    await phone.sync()
    expect(await phone.tagQueue()).toEqual(['Lidl Centro'])
    await phone.sync()
    expect(await phone.tagQueue()).toEqual([])
    expect(await phone.offers()).toEqual(['Lidl Centro 0'])
  })

  it('wait when the answer is lost', async () => {
    const phone = newPhone()
    phone.server.network = 'loses-answers'
    const { id } = await phone.addTag('Lidl')
    await phone.save(expense(10, { tagId: id }))
    await phone.sync()
    expect(await phone.tagQueue()).toEqual(['Lidl'])
    phone.server.network = 'ok'
    await phone.sync()
    expect(await phone.tagQueue()).toEqual([])
    expect(await phone.offers()).toEqual(['Lidl 1'])
  })

  it('are in the copies of a recurring expense', async () => {
    const phone = newPhone()
    const { id } = await phone.addTag('Hipoteca', 'casa')
    await phone.save(
      expense(800, { category: 'casa', isRecurring: true, tagId: id })
    )
    clock.today = '2027-01-02T09:00Z'
    await phone.sync()
    expect(await phone.tagged()).toEqual(['Hipoteca', 'Hipoteca'])
  })

  it('survive an app that does not know them', async () => {
    const { carlos, ines, shared } = await twoPhones()
    const { id } = await carlos.addTag('Lidl')
    await carlos.save({ ...shared, tagId: id })
    await carlos.sync()
    await ines.sync()

    await ines.save({ ...worth(12, shared), tagId: undefined })
    await ines.sync()
    expect(await ines.amounts()).toEqual([12])
    expect(await ines.tagged()).toEqual(['Lidl'])

    // The tags of "Compras" mean nothing in "Ocio".
    await ines.save({ ...shared, category: 'ocio', tagId: undefined })
    await ines.sync()
    expect(await ines.tagged()).toEqual([undefined])
    expect(readSyncRequest({ changes: [] })).toEqual({
      changes: [],
      tags: [],
      reminders: [],
    })
  })
})

describe('reminders', () => {
  const day = (text: string) => CalendarDate.parse(text)!
  const reminder = (values: Partial<Reminder> = {}): Reminder => ({
    id: crypto.randomUUID(),
    category: 'casa',
    comment: 'IBI',
    from: day('2027-09-01'),
    until: day('2027-11-05'),
    isYearly: false,
    isDeleted: false,
    ...values,
  })

  it('reach the other phone, also the ones written offline', async () => {
    const [carlos, ines] = [newPhone(), newPhone()]
    carlos.server.network = 'offline'
    expect(await carlos.remind(reminder({ comment: ' IBI ' }))).toBe('done')
    const insurance = {
      category: 'coche',
      until: null,
      isYearly: true,
    } as const
    await carlos.remind(reminder({ ...insurance, comment: 'Seguro' }))
    await carlos.sync()
    expect(await carlos.reminderQueue()).toEqual(['IBI', 'Seguro'])

    carlos.server.network = 'ok'
    await carlos.sync()
    await ines.sync()
    expect(await carlos.reminderQueue()).toEqual([])
    for (const phone of [carlos, ines]) {
      expect((await phone.reminders()).sort()).toEqual([
        'IBI, casa, 2027-09-01, 2027-11-05',
        'Seguro, coche, 2027-09-01, every year',
      ])
    }
  })

  it('can be changed and deleted from any phone', async () => {
    const [carlos, ines, ibi] = [newPhone(), newPhone(), reminder()]
    await carlos.remind(ibi)
    await carlos.sync()
    await ines.sync()
    await ines.remind({ ...ibi, from: day('2027-10-01'), until: null })
    await ines.sync()
    await carlos.sync()
    expect(await carlos.reminders()).toEqual(['IBI, casa, 2027-10-01'])
    await ines.remind({ ...ibi, isYearly: true })
    await ines.sync()
    await carlos.sync()
    expect(await carlos.reminders()).toEqual([
      'IBI, casa, 2027-09-01, 2027-11-05, every year',
    ])

    await carlos.forgetReminder(ibi)
    expect(await carlos.reminders()).toEqual([])
    await carlos.sync()
    await ines.sync()
    expect(await carlos.reminderQueue()).toEqual([])
    expect(await ines.reminders()).toEqual([])
  })

  it('stay as the last phone to arrive says', async () => {
    const [carlos, ines, ibi] = [newPhone(), newPhone(), reminder()]
    await carlos.remind(ibi)
    await carlos.sync()
    await ines.sync()
    await carlos.forgetReminder(ibi)
    await ines.remind({ ...ibi, comment: 'IBI de la casa' })
    await carlos.sync()
    await ines.sync()
    await carlos.sync()
    for (const phone of [carlos, ines]) {
      expect(await phone.reminders()).toEqual([
        'IBI de la casa, casa, 2027-09-01, 2027-11-05',
      ])
    }
  })

  it('keep what is changed while a request is on its way', async () => {
    const [phone, ibi] = [newPhone(), reminder()]
    await phone.remind(ibi)
    phone.server.meanwhile = () => phone.remind({ ...ibi, comment: 'Basuras' })
    await phone.sync()
    expect(await phone.reminderQueue()).toEqual(['Basuras'])
    phone.server.network = 'loses-answers'
    await phone.sync()
    expect(await phone.reminderQueue()).toEqual(['Basuras'])
    phone.server.network = 'ok'
    await phone.sync()
    expect(await phone.reminderQueue()).toEqual([])
    expect(await phone.reminders()).toHaveLength(1)
  })

  it('send nothing when nothing has changed', async () => {
    const [phone, ibi] = [newPhone(), reminder()]
    await phone.remind(ibi)
    await phone.sync()
    await phone.remind({ ...ibi, from: day('2027-09-01') })
    expect(await phone.reminderQueue()).toEqual([])
  })

  it('are not saved without a comment or ending before they start', async () => {
    const phone = newPhone()
    const wrong = { comment: 'x'.repeat(201) }
    expect(await phone.remind(reminder({ comment: ' ' }))).toBe('wrong-comment')
    expect(await phone.remind(reminder(wrong))).toBe('wrong-comment')
    expect(await phone.remind(reminder({ until: day('2027-08-31') }))).toBe(
      'ends-before-it-starts'
    )
    expect(await phone.reminders()).toEqual([])
  })

  it('stay on the device after paying a month', async () => {
    const { carlos } = await twoPhones()
    await carlos.remind(reminder())
    expect(await carlos.settle()).toBe('done')
    expect(await carlos.reminders()).toHaveLength(1)
  })

  it('wait for a server that does not know them yet', async () => {
    const phone = newPhone()
    await phone.remind(reminder())
    const reply = { expenses: [], payments: [], results: [] }
    vi.spyOn(phone.server, 'sync').mockResolvedValueOnce(readSyncReply(reply))
    await phone.sync()
    expect(await phone.reminderQueue()).toEqual(['IBI'])
    await phone.sync()
    expect(await phone.reminderQueue()).toEqual([])
    expect(await phone.reminders()).toHaveLength(1)
  })
})

describe('data from outside', () => {
  const tag = { id: 'compras:lidl', category: 'compras', name: 'Lidl' }
  const [valid] = syncRequestToData({
    changes: [{ expense: expense(1), isDeleted: false, baseRevision: 0 }],
    tags: [],
    reminders: [],
  }).changes
  const reminder = {
    id: crypto.randomUUID(),
    category: 'casa',
    comment: 'IBI',
    from: '2027-09-01',
    until: '2027-11-05',
    isDeleted: false,
  }

  it('is accepted when nothing is wrong', () => {
    const data = { changes: [valid], tags: [tag], reminders: [reminder] }
    expect(readSyncRequest(data).reminders).toHaveLength(1)
  })

  it.each([
    ['nothing', null],
    ['no list', { changes: {} }],
    ...Object.entries({
      id: 7,
      category: 'regalos',
      name: ' '.repeat(3),
    }).map(([field, value]): [string, unknown] => [
      `a wrong ${field} of a tag`,
      { changes: [], tags: [{ ...tag, [field]: value }] },
    ]),
    ...Object.entries({
      id: 'casa',
      category: 'regalos',
      comment: ' ',
      from: '2027-02-29',
      until: '2027-08-31',
    }).map(([field, value]): [string, unknown] => [
      `a wrong ${field} of a reminder`,
      { changes: [], reminders: [{ ...reminder, [field]: value }] },
    ]),
    ...Object.entries({
      id: "'; drop table expenses",
      month: '2026-13',
      day: 32,
      person: 'ana',
      category: 'regalos',
      cents: 0.5,
      createdAt: 'ayer',
    }).map(([field, value]): [string, unknown] => [
      `a wrong ${field}`,
      {
        changes: [{ ...valid, expense: { ...valid.expense, [field]: value } }],
      },
    ]),
  ])('is rejected with %s', (_, data) => {
    expect(() => readSyncRequest(data)).toThrow(InvalidData)
  })
})
