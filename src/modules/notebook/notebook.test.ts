import 'fake-indexeddb/auto'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MemberId } from '@/modules/auth/domain/Member'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { Money } from '@/modules/expenses/domain/Money'
import { Month } from '@/modules/expenses/domain/Month'
import { InvalidData } from '@/modules/shared/application/readData'
import { ServerUnavailable } from '@/modules/shared/domain/ServerUnavailable'
import {
  notebookReplyToData,
  notebookRequestToData,
  readNotebookReply,
  readNotebookRequest,
} from './application/notebookData'
import { SyncDeviceNotebook } from './application/SyncDeviceNotebook'
import { SyncNotebook } from './application/SyncNotebook'
import { WriteNotebook } from './application/WriteNotebook'
import {
  countUnsent,
  currentPrivateExpenses,
  openNotebook,
} from './domain/DeviceNotebooks'
import type { NotebookRequest, NotebookServer } from './domain/NotebookServer'
import {
  expensesOfMonth,
  groupByTag,
  type PrivateExpense,
  tagNames,
} from './domain/PrivateExpense'
import { IndexedDbNotebookStore } from './infrastructure/device/IndexedDbNotebookStore'
import { PostgresPrivateExpenses } from './infrastructure/postgres/PostgresPrivateExpenses'

// A real Postgres in memory, with the same migrations as production.
const client = new PGlite()
const db = drizzle(client)
const records = new PostgresPrivateExpenses(db)

// Node has no locks yet. Here each phone does one thing at a time.
vi.stubGlobal('navigator', {
  locks: { request: (_name: string, work: () => unknown) => work() },
})

beforeAll(() => migrate(db, { migrationsFolder: 'migrations' }))
beforeEach(() => client.exec('truncate private_expenses'))

const throughJson = (data: unknown): unknown => JSON.parse(JSON.stringify(data))

class TestServer implements NotebookServer {
  isOffline = false
  losesAnswers = false
  meanwhile: (() => Promise<unknown>) | null = null

  constructor(public session: MemberId) {}

  async sync(request: NotebookRequest) {
    if (this.isOffline) throw new ServerUnavailable('offline')
    const reply = await new SyncNotebook(records).execute(
      this.session,
      readNotebookRequest(throughJson(notebookRequestToData(request)))
    )
    const { meanwhile } = this
    this.meanwhile = null
    await meanwhile?.()
    if (this.losesAnswers) throw new ServerUnavailable('offline')
    return readNotebookReply(throughJson(notebookReplyToData(reply)))
  }
}

let phones = 0
async function newPhone(member: MemberId) {
  const store = new IndexedDbNotebookStore(`notebook-${++phones}`)
  const server = new TestServer(member)
  const write = new WriteNotebook(store)
  const sync = new SyncDeviceNotebook(store, server)
  await sync.execute()
  const expenses = async () => {
    const notebook = openNotebook(await store.read())
    return notebook && currentPrivateExpenses(notebook)
  }
  return {
    server,
    write,
    store,
    expenses,
    sync: () => sync.execute(),
    sees: async () =>
      (await expenses())?.map(({ description }) => description).sort() ?? null,
    tags: async () => tagNames((await expenses())!),
    unsent: async () => countUnsent(await store.read()),
    /** Without closing the session first, as when it expires. */
    logIn: async (member: MemberId) => {
      await write.close()
      server.session = member
    },
  }
}

const spend = (
  description: string,
  {
    euros = 10,
    tag = null,
    date = '2026-12-28',
  }: { euros?: number; tag?: string | null; date?: string } = {}
): PrivateExpense => ({
  id: crypto.randomUUID(),
  date: CalendarDate.parse(date)!,
  amount: Money.fromCents(euros * 100),
  description,
  tag,
  createdAt: new Date('2026-12-28T10:00:00Z'),
  isDeleted: false,
})

describe('privacy', () => {
  it('gives each person only their own', async () => {
    const carlos = await newPhone('carlos')
    const ines = await newPhone('ines')
    await carlos.write.save(spend('Libro'))
    await ines.write.save(spend('Taxi'))
    await carlos.sync()
    await ines.sync()
    await carlos.sync()

    expect(await carlos.sees()).toEqual(['Libro'])
    expect(await ines.sees()).toEqual(['Taxi'])
    expect((await (await newPhone('ines')).expenses())!.length).toBe(1)
  })

  it('does not let anyone change what is of someone else', async () => {
    const carlos = await newPhone('carlos')
    const ines = await newPhone('ines')
    const book = spend('Libro')
    await carlos.write.save(book)
    await carlos.sync()

    await ines.write.save({ ...book, description: 'Cambiado' })
    await ines.sync()
    await carlos.sync()
    expect(await carlos.sees()).toEqual(['Libro'])
  })

  it('ignores what a request says about who it is', async () => {
    const reply = await new SyncNotebook(records).execute('ines', {
      member: 'carlos',
      changes: [spend('Libro')],
    })
    expect(reply).toEqual({ member: 'ines', expenses: [] })
    expect(await records.of('carlos')).toEqual([])
  })

  it('is kept when two people use the same phone', async () => {
    const phone = await newPhone('carlos')
    await phone.write.save(spend('Libro'))

    await phone.logIn('ines')
    expect(await phone.sees()).toBeNull()
    await phone.sync()
    expect(await phone.sees()).toEqual([])
    await phone.write.save(spend('Taxi'))
    await phone.sync()
    expect(await phone.sees()).toEqual(['Taxi'])
    expect(await records.of('carlos')).toEqual([])

    // What was waiting is sent as soon as its owner is back.
    await phone.logIn('carlos')
    await phone.sync()
    expect(await phone.sees()).toEqual(['Libro'])
    expect(await phone.unsent()).toBe(0)
    expect((await records.of('carlos')).length).toBe(1)
    expect((await records.of('ines')).length).toBe(1)
  })

  it('writes nothing without knowing who it is', async () => {
    const phone = await newPhone('carlos')
    await phone.write.close()
    await expect(phone.write.save(spend('Libro'))).rejects.toThrow()
  })
})

describe('sync', () => {
  it('reaches the other devices, also what is changed and deleted', async () => {
    const phone = await newPhone('carlos')
    const laptop = await newPhone('carlos')
    const book = spend('Libro', { tag: 'Ocio' })
    await phone.write.save(book)
    await phone.write.save(spend('Café'))
    await phone.sync()
    await laptop.sync()
    expect((await laptop.expenses())!.find(({ id }) => id === book.id)).toEqual(
      book
    )

    await laptop.write.save({ ...book, description: 'Novela' })
    await laptop.sync()
    await phone.sync()
    expect(await phone.sees()).toEqual(['Café', 'Novela'])

    await phone.write.remove(book)
    await phone.sync()
    await laptop.sync()
    expect(await laptop.sees()).toEqual(['Café'])
  })

  it('waits without connection and never adds anything twice', async () => {
    const phone = await newPhone('carlos')
    await phone.write.save(spend('Libro'))
    phone.server.isOffline = true
    expect(await phone.sync()).toBe('offline')
    expect(await phone.sees()).toEqual(['Libro'])

    phone.server.isOffline = false
    phone.server.losesAnswers = true
    await phone.sync()
    expect(await phone.unsent()).toBe(1)
    phone.server.losesAnswers = false
    await phone.sync()
    expect(await phone.unsent()).toBe(0)
    expect((await records.of('carlos')).length).toBe(1)
  })

  it('keeps what is changed while a request is on its way', async () => {
    const phone = await newPhone('carlos')
    const book = spend('Libro')
    await phone.write.save(book)
    phone.server.meanwhile = () =>
      phone.write.save({ ...book, description: 'Novela' })
    await phone.sync()
    expect(await phone.sees()).toEqual(['Novela'])
    expect(await phone.unsent()).toBe(1)
    await phone.sync()
    expect((await records.of('carlos'))[0].description).toBe('Novela')
  })
})

describe('tags', () => {
  it('are the same with or without accents and capitals', async () => {
    const phone = await newPhone('carlos')
    await phone.write.save(spend('Cena', { tag: 'Ocio' }))
    await phone.write.save(spend('Cine', { tag: ' ócio ' }))
    await phone.write.save(spend('Gorra', { tag: 'Ropa' }))
    expect(await phone.tags()).toEqual(['Ocio', 'Ropa'])
  })

  it('are renamed in every month, and joined with another one', async () => {
    const phone = await newPhone('carlos')
    await phone.write.save(spend('Cena', { tag: 'Ocio' }))
    await phone.write.save(spend('Cine', { tag: 'Ocio', date: '2026-11-02' }))
    await phone.write.save(spend('Gorra', { tag: 'Ropa' }))

    await phone.write.renameTag('Ocio', 'Salidas')
    expect(await phone.tags()).toEqual(['Salidas', 'Ropa'])
    await phone.write.renameTag('Salidas', 'salidas')
    expect(await phone.tags()).toEqual(['salidas', 'Ropa'])
    await phone.write.renameTag('salidas', 'ropa')
    expect(await phone.tags()).toEqual(['Ropa'])
    expect(await phone.write.renameTag('Ropa', '  ')).toBe('wrong-tag')
  })

  it('leave the expenses when they are removed', async () => {
    const phone = await newPhone('carlos')
    await phone.write.save(spend('Cena', { tag: 'Ocio' }))
    await phone.write.removeTag('Ocio')
    await phone.sync()
    expect(await phone.tags()).toEqual([])
    expect(await phone.sees()).toEqual(['Cena'])
  })

  it('add up to the total of the month', () => {
    const december = expensesOfMonth(
      [
        spend('Cena', { euros: 20, tag: 'Ocio', date: '2026-12-02' }),
        spend('Gorra', { euros: 30, tag: 'Ropa', date: '2026-12-09' }),
        spend('Pan', { euros: 90 }),
        spend('Cine', { euros: 15, tag: 'ocio', date: '2026-12-31' }),
        spend('Otro mes', { date: '2026-11-30' }),
      ],
      Month.parse('2026-12')!
    )
    expect(december.map(({ date }) => date.day)).toEqual([31, 28, 9, 2])
    expect(
      groupByTag(december).map(({ tag, cents }) => [tag, cents / 100])
    ).toEqual([
      ['ocio', 35],
      ['Ropa', 30],
      [null, 90],
    ])
  })
})

describe('wrong data', () => {
  it('is not saved on the device', async () => {
    const { write } = await newPhone('carlos')
    expect(await write.save(spend('  '))).toBe('wrong-description')
    expect(await write.save(spend('Pan', { euros: 0 }))).toBe('wrong-amount')
    expect(await write.save(spend('Pan', { tag: 'a'.repeat(31) }))).toBe(
      'wrong-tag'
    )
  })

  it('is rejected by the server without repeating what it says', () => {
    const [change] = notebookRequestToData({
      member: 'carlos',
      changes: [spend('Secreto')],
    }).changes
    const read = (fields: object) => () =>
      readNotebookRequest({
        member: 'carlos',
        changes: [{ ...change, ...fields }],
      })
    expect(read({})).not.toThrow()
    for (const fields of [
      { id: 'x' },
      { cents: 1.5 },
      { date: '2026-02-30' },
      { description: 'Secreto'.repeat(50) },
    ]) {
      expect(read(fields)).toThrow(InvalidData)
      expect(read(fields)).not.toThrow(/Secreto/)
    }
    expect(() => readNotebookRequest({ member: 'otro', changes: [] })).toThrow()
  })
})
