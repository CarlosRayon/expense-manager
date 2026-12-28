import { describe, expect, it } from 'vitest'
import {
  reportSpending,
  type SpendingQuery,
} from './application/spendingReport'
import { accountsByMonth } from './domain/accountsByMonth'
import type { CategoryId } from './domain/Category'
import type { Expense } from './domain/Expense'
import { Money } from './domain/Money'
import { Month } from './domain/Month'
import type { Payment } from './domain/MonthlyAccount'
import type { PayerId } from './domain/Payer'
import type { Tag } from './domain/Tag'

const month = (text: string) => Month.parse(text)!
const today = month('2026-12')

const spent = (
  when: string,
  euros: number,
  category: CategoryId = 'compras',
  payer: PayerId = 'carlos',
  tagId: string | null = null
): Expense => ({
  id: crypto.randomUUID(),
  month: month(when),
  day: null,
  payer,
  category,
  amount: Money.fromCents(Math.round(euros * 100)),
  comment: null,
  tagId,
  createdAt: new Date(0),
})

const everyMonth = (
  year: number,
  euros: number,
  category?: CategoryId,
  count = 12
) =>
  Array.from({ length: count }, (_, index) =>
    spent(Month.january(year).plus(index).toString(), euros, category)
  )

const lidl: Tag = {
  id: 'compras:lidl',
  category: 'compras',
  name: 'Lidl',
  isDeleted: false,
}

const report = (
  expenses: Expense[],
  query: Partial<SpendingQuery> = {},
  { payments = [], tags = [] }: { payments?: Payment[]; tags?: Tag[] } = {}
) =>
  reportSpending(
    accountsByMonth(expenses, payments),
    tags,
    { period: 'latest', category: null, ...query },
    today
  )

describe('average', () => {
  it('leaves out the current month and those without expenses', () => {
    const result = report([
      spent('2026-08', 100),
      spent('2026-10', 200.01),
      spent('2026-12', 5000),
    ])
    expect(result.average?.cents).toBe(15001)
    expect(result.countedMonths).toBe(2)
    expect(
      result.months.map(({ month, status, total }) =>
        [month, status, total.cents].join(' ')
      )
    ).toEqual([
      '2025-12 empty 0',
      '2026-01 empty 0',
      '2026-02 empty 0',
      '2026-03 empty 0',
      '2026-04 empty 0',
      '2026-05 empty 0',
      '2026-06 empty 0',
      '2026-07 empty 0',
      '2026-08 finished 10000',
      '2026-09 empty 0',
      '2026-10 finished 20001',
      '2026-11 empty 0',
      '2026-12 current 500000',
    ])
  })

  it('of a category also counts the months when nothing was spent on it', () => {
    const result = report(
      [spent('2026-10', 90, 'agua'), spent('2026-11', 50)],
      { category: 'agua' }
    )
    expect(result.average?.cents).toBe(4500)
  })

  it('is missing while no month has finished', () => {
    const result = report([spent('2026-12', 50)])
    expect(result).toMatchObject({ average: null, change: null })
    expect(result.categories).toEqual([])
    expect(report([]).months).toHaveLength(13)
    expect(report([], { period: 'all' }).years).toEqual([])
  })

  it('of a year shows its 12 months, also the ones to come', () => {
    const { months } = report(everyMonth(2026, 10, 'ocio', 12), {
      period: 2026,
    })
    expect(months).toHaveLength(12)
    expect(months[11].status).toBe('current')

    const next = reportSpending(
      [],
      [],
      { period: 2026, category: null },
      month('2026-02')
    )
    expect(next.months.map(({ status }) => status).slice(0, 4)).toEqual([
      'empty',
      'current',
      'future',
      'future',
    ])
  })
})

describe('change', () => {
  it('compares each year with the one before', () => {
    const expenses = [...everyMonth(2024, 100), ...everyMonth(2025, 130.5)]
    expect(report(expenses, { period: 2025 }).change?.cents).toBe(3050)
    expect(report(expenses, { period: 2024 }).change).toBeNull()
    expect(report(expenses, { period: 'all' }).change).toBeNull()
  })

  it('compares the last 12 months with the 12 before', () => {
    const expenses = [...everyMonth(2025, 100), ...everyMonth(2026, 80)]
    const { average, change, months } = report(expenses)
    // December of 2025, and from January to November of 2026.
    expect(average?.cents).toBe(8167)
    expect(change?.cents).toBe(-1833)
    expect(months[1].yearBefore?.cents).toBe(10000)
    expect(months[0].yearBefore).toBeNull()
  })

  it('does not call it a rise when it was hardly written down before', () => {
    const expenses = [
      ...everyMonth(2024, 100),
      spent('2024-06', 300, 'ocio'),
      ...everyMonth(2025, 100),
      ...everyMonth(2025, 40, 'ocio'),
    ]
    const { categories } = report(expenses, { period: 2025 })
    expect(
      categories.map(({ category, average, change }) => [
        category,
        average.cents,
        change?.cents ?? null,
      ])
    ).toEqual([
      ['compras', 10000, 0],
      ['ocio', 4000, null],
    ])
    const ocio = report(expenses, { period: 'all' }).categories[1]
    expect(ocio.years.map(({ average }) => average.cents)).toEqual([2500, 4000])
    expect(ocio.since).toBeNull()
  })

  it('accepts what is paid only some months, like the water', () => {
    const water = [1, 4, 7, 10].map((index) =>
      spent(Month.january(2024).plus(index).toString(), 30, 'agua')
    )
    const { categories } = report(
      [...everyMonth(2024, 1), ...water, ...everyMonth(2025, 12, 'agua')],
      { period: 2025 }
    )
    expect(categories[0].change?.cents).toBe(200)
  })
})

describe('years', () => {
  it('gives the average per month, also of the incomplete ones', () => {
    const { years, since, average, countedMonths } = report(
      [
        spent('2024-11', 100),
        spent('2024-12', 300),
        ...everyMonth(2025, 250),
        ...everyMonth(2026, 400),
      ],
      { period: 'all' }
    )
    expect(
      years.map(({ year, average, countedMonths }) => [
        year,
        average.cents,
        countedMonths,
      ])
    ).toEqual([
      [2024, 20000, 2],
      [2025, 25000, 12],
      [2026, 40000, 11],
    ])
    expect(since?.year).toBe(2024)
    expect(average?.cents).toBe(31200)
    expect(countedMonths).toBe(25)
  })
})

describe('tags', () => {
  const deleted: Tag = {
    ...lidl,
    id: 'compras:dia',
    name: 'Día',
    isDeleted: true,
  }
  const unused: Tag = { ...lidl, id: 'compras:alcampo', name: 'Alcampo' }
  const tags = [lidl, deleted, unused]

  it('adds up what goes to each one and what has none', () => {
    const expenses = [
      spent('2026-10', 10, 'compras', 'carlos', deleted.id),
      spent('2026-10', 500),
      spent('2026-11', 60, 'compras', 'ines', lidl.id),
      spent('2026-11', 70, 'ocio'),
      spent('2026-12', 99, 'compras', 'ines', unused.id),
    ]
    expect(
      report(expenses, { category: 'compras' }, { tags }).tags.map(
        ({ tag, average }) => [tag?.name ?? null, average.cents]
      )
    ).toEqual([
      ['Lidl', 3000],
      ['Día', 500],
      [null, 25000],
    ])
    expect(report(expenses, { category: 'ocio' }, { tags }).tags).toEqual([])
    expect(report(expenses, {}, { tags }).tags).toEqual([])
  })

  it('tells when the only ones are of the current month', () => {
    const expenses = [
      spent('2026-11', 60),
      spent('2026-12', 30, 'compras', 'ines', lidl.id),
      spent('2026-12', 70, 'ocio'),
    ]
    const taggedMonth = (query: Partial<SpendingQuery>) =>
      report(expenses, query, { tags }).taggedCurrentMonth?.toString()

    expect(report(expenses, { category: 'compras' }, { tags }).tags).toEqual([])
    expect(taggedMonth({ category: 'compras' })).toBe('2026-12')
    expect(taggedMonth({ category: 'ocio' })).toBeUndefined()
    expect(taggedMonth({ category: 'compras', period: 2025 })).toBeUndefined()
  })
})

describe('who pays', () => {
  const expenses = [
    spent('2026-10', 100, 'compras', 'carlos'),
    spent('2026-10', 300, 'casa', 'ines'),
    spent('2026-10', 40, 'agua', 'comun'),
    spent('2026-11', 50, 'compras', 'carlos'),
    spent('2026-12', 999, 'compras', 'carlos'),
  ]
  const payment: Payment = {
    month: month('2026-10'),
    from: 'carlos',
    to: 'ines',
    amount: Money.fromCents(10000),
    paidAt: new Date(0),
  }

  it('gives totals, what was settled and what is still owed', () => {
    const { paid, settled, pending } = report(
      expenses,
      {},
      { payments: [payment] }
    )
    expect(paid.carlos.cents).toBe(15000)
    expect(paid.ines.cents).toBe(30000)
    expect(paid.comun.cents).toBe(4000)
    expect(settled).toEqual({
      from: 'carlos',
      to: 'ines',
      amount: Money.fromCents(10000),
    })
    expect(pending).toEqual({
      from: 'ines',
      to: 'carlos',
      amount: Money.fromCents(2500),
    })
  })

  it('only counts the chosen category', () => {
    const { paid } = report(expenses, { category: 'casa' })
    expect(paid.carlos.cents).toBe(0)
    expect(paid.ines.cents).toBe(30000)
  })
})

describe('months', () => {
  it('go forwards and backwards across years', () => {
    const text = (months: number) => today.plus(months).toString()
    expect([1, 13, 0, -11, -12, -24].map(text)).toEqual([
      '2027-01',
      '2028-01',
      '2026-12',
      '2026-01',
      '2025-12',
      '2024-12',
    ])
  })
})
