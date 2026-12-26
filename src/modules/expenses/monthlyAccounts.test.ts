import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { databaseUrl } from '@/modules/shared/infrastructure/databaseUrl'
import { ListMonths } from './application/ListMonths'
import { SaveMonth } from './application/SaveMonth'
import { SettleMonth } from './application/SettleMonth'
import { suggestMonth } from './application/suggestMonth'
import { emptySheet, type ExpenseSheet } from './domain/ExpenseSheet'
import { Month } from './domain/Month'
import { PostgresMonthlyAccounts } from './infrastructure/postgres/PostgresMonthlyAccounts'

// A real Postgres in memory, with the same migrations as production.
const client = new PGlite()
const db = drizzle(client)
const accounts = new PostgresMonthlyAccounts(db)
const saveMonth = new SaveMonth(accounts)
const settleMonth = new SettleMonth(accounts, { now: () => new Date(0) })
const list = () => new ListMonths(accounts).execute()

const december = Month.parse('2026-12')!
const save = (
  sheet: Partial<ExpenseSheet>,
  { month = december, note = null as string | null, confirmed = false } = {}
) =>
  saveMonth.execute({
    month,
    sheet: { ...emptySheet(), ...sheet },
    note,
    confirmed,
  })

beforeAll(() => migrate(db, { migrationsFolder: 'migrations' }))
beforeEach(() => client.exec('truncate monthly_accounts cascade'))

describe('saving months', () => {
  it('gives back every expense, comment and refund', async () => {
    const sheet = {
      carlos: { compras: '1234,56€ (cena con Ana) - 5€ + 7€' },
      ines: { ocio: '-3€', casa: '754,81€' },
    }
    expect(await save(sheet, { note: 'nota' })).toEqual({ status: 'saved' })
    expect(await list()).toEqual([
      {
        month: '2026-12',
        outstanding: { from: 'ines', to: 'carlos', cents: 24237 },
        payment: null,
        sheet,
        note: 'nota',
      },
    ])
  })

  it('lists the newest month first and keeps each expense in its month', async () => {
    await save({ ines: { luz: '10€' } }, { month: Month.parse('2026-02')! })
    await save({ ines: { luz: '20€' } }, { month: Month.parse('2026-11')! })
    expect(
      (await list()).map(({ month, outstanding }) => [
        month,
        outstanding?.cents,
      ])
    ).toEqual([
      ['2026-11', 1000],
      ['2026-02', 500],
    ])
  })

  it('asks before replacing a month', async () => {
    await save({ ines: { luz: '10€' } })
    expect(await save({ ines: { gas: '30€' } })).toEqual({
      status: 'needs-confirmation',
      alreadyExists: true,
      leftOut: [],
    })
    expect((await list())[0].sheet.ines).toEqual({ luz: '10€' })

    await save({ ines: { gas: '30€' } }, { confirmed: true })
    expect((await list())[0].sheet.ines).toEqual({ gas: '30€' })
  })

  it('asks before leaving out something that was written', async () => {
    const result = await save(
      { ines: { luz: '10€ + veinte' } },
      { note: 'Regalos:\n- Carlos: 30€' }
    )
    expect(result).toMatchObject({
      alreadyExists: false,
      leftOut: [{ kind: 'unknown-category' }, { kind: 'unreadable' }],
    })
    expect(await list()).toEqual([])
  })

  it('does not save a month without expenses', async () => {
    expect(await save({ ines: { luz: '0€' } })).toEqual({ status: 'empty' })
  })
})

describe('payments', () => {
  it('settles a month and can undo it', async () => {
    await save({ ines: { luz: '10€' } })
    await settleMonth.execute(december, true)
    expect((await list())[0]).toMatchObject({
      outstanding: null,
      payment: { from: 'carlos', to: 'ines', cents: 500 },
    })
    await settleMonth.execute(december, false)
    expect((await list())[0]).toMatchObject({
      outstanding: { from: 'carlos', cents: 500 },
      payment: null,
    })
  })

  it.each([
    ['30€', { from: 'carlos', to: 'ines', cents: 1000 }],
    ['4€', { from: 'ines', to: 'carlos', cents: 300 }],
  ])(
    'shows only the difference when a paid month is corrected to %s',
    async (luz, outstanding) => {
      await save({ ines: { luz: '10€' } })
      await settleMonth.execute(december, true)
      await save({ ines: { luz } }, { confirmed: true })
      expect((await list())[0]).toMatchObject({
        outstanding,
        payment: { cents: 500 },
      })

      await settleMonth.execute(december, true)
      expect((await list())[0].outstanding).toBeNull()
    }
  )
})

describe('month', () => {
  it.each(['2026-13', '2026-1', '1999-01', '', '2026-01-01'])(
    'rejects "%s"',
    (text) => expect(Month.parse(text)).toBeNull()
  )

  it('goes back across the year', () => {
    expect(Month.parse('2026-01')!.previous().toString()).toBe('2025-12')
  })
})

describe('suggested month', () => {
  it.each([
    ['2027-01-03', [], '2026-12'],
    ['2027-01-03', ['2026-12'], '2027-01'],
    ['2026-12-26', [], '2026-12'],
  ])('on %s with %j saved is %s', (today, saved, expected) => {
    const suggested = suggestMonth(new Date(today), saved)
    expect(suggested.toString()).toBe(expected)
  })
})

describe('database url', () => {
  it('never uses the real database in previews', () => {
    const env = { DATABASE_URL: 'real', VERCEL_ENV: 'preview' }
    expect(() => databaseUrl(env)).toThrow('PREVIEW_DATABASE_URL')
    expect(databaseUrl({ ...env, PREVIEW_DATABASE_URL: 'test' })).toBe('test')
    expect(databaseUrl({ ...env, VERCEL_ENV: 'production' })).toBe('real')
  })
})
