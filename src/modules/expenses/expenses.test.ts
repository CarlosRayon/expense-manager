import { describe, expect, it } from 'vitest'
import { importKeepNote } from './application/importKeepNote'
import { monthToCsv } from './application/monthCsv'
import { parseAmount, parseAmountExpression } from './domain/AmountExpression'
import { parseKeepNote } from './domain/KeepNote'
import type { Expense } from './domain/Expense'
import { Money } from './domain/Money'
import { Month } from './domain/Month'
import { MonthlyAccount } from './domain/MonthlyAccount'

const read = (text: string) => {
  const { amounts, issues } = parseAmountExpression(text)
  return {
    euros: amounts.map(({ amount }) => amount.toEuros()),
    issues: issues.map((issue) => `${issue.kind}: ${issue.text}`),
  }
}

const december = Month.parse('2026-12')!
const balanceOf = (note: string) =>
  new MonthlyAccount(december, importKeepNote(note, []).added).balance()

describe('amount expressions', () => {
  it.each<[string, number[]]>([
    ['', []],
    ['97,27€ + 1,95€ + 5,7€ ', [97.27, 1.95, 5.7]],
    ['15 + 22.10 + 5', [15, 22.1, 5]],
    ['1.234,56€', [1234.56]],
    ['1.234€ + 12.345.678,9', [1234, 12345678.9]],
    ['50€ - 10€', [50, -10]],
    ['50 + -10', [50, -10]],
    ['50€ – 1-2', [50, -1, -2]],
    ['50 euros - 10 eur', [50, -10]],
    ['€20 + ', [20]],
    ["1'50€", [1.5]],
    ['20€ (cena) + pan-queso 5€ + cena - 7€', [20, 5, 7]],
    ['(5€) + 6€.', [5, 6]],
  ])('reads "%s"', (text, euros) => {
    expect(read(text)).toEqual({ euros, issues: [] })
  })

  it('adds everything up but warns when a plus is missing', () => {
    expect(read('20€ 5€ + 1€')).toEqual({
      euros: [20, 5, 1],
      issues: ['missing-plus: 20€ 5€'],
    })
  })

  it.each(['pendiente', '2x15€', '1,234', '1,234.56', 'cena 24/12 30€'])(
    'reports "%s" instead of guessing',
    (text) => {
      expect(read(`3€ + ${text}`)).toEqual({
        euros: [3],
        issues: [`unreadable: ${text}`],
      })
    }
  )
})

describe('keep note', () => {
  it('tolerates different ways of writing the same note', () => {
    const { sheet, issues } = parseKeepNote(
      [
        'Diciembre 2026',
        'COCHE (seguro, mantenimiento...):',
        '• ines : 10€',
        'Santillan',
        '- [ ] Carlos 20€',
        '- Ine\u0301s:',
        '- carlos',
      ].join('\r\n')
    )
    expect(issues).toEqual([])
    expect(sheet).toEqual({
      ines: { coche: '10€' },
      carlos: { santillan: '20€' },
    })
  })

  it('joins repeated lines of the same person', () => {
    const { paid } = balanceOf('Ocio:\n- Carlos: 30€\n- Carlos: -5€')
    expect(paid.carlos.cents).toBe(2500)
  })

  it('reports expenses it cannot place, and only those', () => {
    const { sheet, issues } = parseKeepNote(
      [
        '- Carlos: 1€',
        'Luz: 50€',
        'Regalos:',
        '- Inés:',
        '- Carlos: 30€',
        'Ocio:',
        '- Ana: 5€',
        '- Carlos: 7€',
      ].join('\n')
    )
    expect(sheet).toEqual({ carlos: { ocio: '7€' }, ines: {} })
    expect(issues).toEqual([
      { kind: 'ignored-line', text: 'Carlos: 1€' },
      { kind: 'ignored-line', text: 'Luz: 50€' },
      { kind: 'unknown-category', text: 'Regalos: Carlos: 30€' },
      { kind: 'ignored-line', text: 'Ana: 5€' },
    ])
  })
})

describe('importing a note', () => {
  const summary = (text: string, existing = '') => {
    const { added, repeated, issues } = importKeepNote(
      text,
      importKeepNote(existing, []).added
    )
    return {
      added: added.map(({ amount }) => amount.toEuros()),
      repeated: repeated.map(({ amount }) => amount.toEuros()),
      issues,
    }
  }

  it('adds only what is new when the note is pasted again', () => {
    expect(
      summary(
        'Luz:\n- Carlos: 5€ + 5€ + 8€\n- Inés: 5€',
        'Luz:\n- Carlos: 5€\nGas:\n- Carlos: 8€'
      )
    ).toEqual({ added: [5, 8, 5], repeated: [5], issues: [] })
  })

  it('says where each doubtful amount is', () => {
    expect(summary('Regalos:\n- Carlos: 3€\nOcio:\n- Inés: veinte')).toEqual({
      added: [],
      repeated: [],
      issues: [
        { kind: 'unknown-category', text: 'Regalos: Carlos: 3€' },
        {
          kind: 'unreadable',
          text: 'veinte',
          person: 'ines',
          category: 'ocio',
        },
      ],
    })
  })
})

describe('single amounts', () => {
  it.each([
    ['28,77', 2877],
    [' 1.234,5 € ', 123450],
    ['-5', -500],
    ['5 + 6', null],
    ['5 6', null],
    ['12 cena', null],
    ['0', null],
    ['', null],
    ['1,234', null],
  ])('reads "%s"', (text, cents) => {
    expect(parseAmount(text)?.cents ?? null).toBe(cents)
  })
})

describe('monthly balance', () => {
  it('settles a whole note', () => {
    const balance = balanceOf(
      'Compra:\n- Inés: 0,1€ + 0,2€\n- Carlos: 100€\nCasa:\n- Inés: 1.000€\n- Carlos'
    )
    expect(balance.total.cents).toBe(110030)
    expect(balance.settlement).toMatchObject({
      from: 'carlos',
      to: 'ines',
      amount: { cents: 45015 },
    })
  })

  it('adds the joint account to the total without splitting it', () => {
    const { added } = importKeepNote(
      'Luz:\n- Carlos: 10€\nAgua:\n- Inés: 40€',
      []
    )
    const balance = new MonthlyAccount(
      december,
      added.map((draft) =>
        draft.category === 'agua' ? { ...draft, payer: 'comun' } : draft
      )
    ).balance()
    expect(balance.total.cents).toBe(5000)
    expect(balance.shared.cents).toBe(1000)
    expect(balance.settlement).toMatchObject({
      to: 'carlos',
      amount: { cents: 500 },
    })
  })

  it('needs no settlement when both paid the same, give or take a cent', () => {
    const { settlement } = balanceOf(
      'Luz:\n- Carlos: 10,01€\nAgua:\n- Inés: 10€'
    )
    expect(settlement).toBeNull()
  })
})

describe('month in a csv', () => {
  const water: Expense = {
    id: '1',
    month: december,
    day: 5,
    payer: 'comun',
    category: 'agua',
    amount: Money.fromCents(4000),
    comment: null,
    isRecurring: true,
    createdAt: new Date(),
  }

  it('has one line per expense, in the order of the screen', () => {
    const csv = monthToCsv(
      new MonthlyAccount(december, [
        water,
        {
          ...water,
          day: null,
          payer: 'ines',
          category: 'luz',
          amount: Money.fromCents(-123450),
          comment: 'ajuste | "final"',
          isRecurring: undefined,
        },
        {
          ...water,
          payer: 'carlos',
          comment: 'garrafas',
          tagId: 'agua:botellas',
        },
      ]),
      [
        {
          id: 'agua:botellas',
          category: 'agua',
          name: 'Botellas',
          isDeleted: true,
        },
      ]
    )
    expect(csv).toBe(
      [
        '\uFEFFMes|Día|Concepto|Etiqueta|Pagado por|Importe|Comentario|Fijo cada mes',
        '2026-12||Luz||Inés|-1234,50|"ajuste | ""final"""|No',
        '2026-12|5|Agua|Botellas|Carlos|40,00|garrafas|Sí',
        '2026-12|5|Agua||Cuenta común|40,00||Sí',
        '',
      ].join('\r\n')
    )
  })
})

describe('month', () => {
  it.each(['2026-13', '2026-1', '1999-01', '', '2026-01-01'])(
    'rejects "%s"',
    (text) => expect(Month.parse(text)).toBeNull()
  )

  it('follows the calendar of the device', () => {
    expect(Month.of(new Date(2026, 11, 31, 23, 59)).toString()).toBe('2026-12')
    expect(Month.of(new Date(2027, 0, 1, 0, 1)).toString()).toBe('2027-01')
  })
})
