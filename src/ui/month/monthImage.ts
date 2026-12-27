import { CATEGORIES } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { PAYERS, type PayerId } from '@/modules/expenses/domain/Payer'
import { type Tag, tagOf } from '@/modules/expenses/domain/Tag'
import { describeDebt, formatCents, formatMonth } from '@/ui/format'

const WIDTH = 540
const MARGIN = 32
const RIGHT = WIDTH - MARGIN
/** Sharp on any screen. */
const SCALE = 2

const COLORS = ['surface', 'line', 'ink', 'muted', 'carlos', 'ines', 'comun']

interface Style {
  colors: Record<string, string>
  fontFamily: string
}

/** The whole month in a PNG, drawn on the device so that it works offline. */
export async function drawMonth(
  account: MonthlyAccount<Expense>,
  tags: readonly Tag[]
): Promise<Blob> {
  await document.fonts.ready
  const style = readStyle()
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw images')

  // The first time is only to know the height. Changing it erases everything.
  const height = Math.ceil(paint(context, style, account, tags))
  canvas.width = WIDTH * SCALE
  canvas.height = height * SCALE
  context.scale(SCALE, SCALE)
  paint(context, style, account, tags)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(new Error('The image is too large'))
    )
  )
}

/** Returns the height it needs. */
function paint(
  context: CanvasRenderingContext2D,
  { colors, fontFamily }: Style,
  account: MonthlyAccount<Expense>,
  tags: readonly Tag[]
): number {
  const balance = account.balance()
  const { title, detail } = describeDebt(account)
  let y = MARGIN

  const setFont = (size: number, weight = 400) => {
    context.font = `${weight} ${size}px ${fontFamily}`
  }
  const write = (
    text: string,
    x: number,
    { size = 16, weight = 400, color = 'ink' } = {}
  ) => {
    setFont(size, weight)
    context.fillStyle = colors[color]
    // What starts at the right margin grows to the left.
    context.textAlign = x === RIGHT ? 'right' : 'left'
    context.fillText(text, x, y)
  }
  const writePayer = (id: PayerId, text: string, cents: number, size = 16) => {
    context.fillStyle = colors[id]
    context.beginPath()
    context.arc(MARGIN + 5, y - size * 0.34, 5, 0, 2 * Math.PI)
    context.fill()
    write(text, MARGIN + 20, { size })
    write(formatCents(cents), RIGHT, { size, weight: 600 })
  }

  context.fillStyle = colors.surface
  context.fillRect(0, 0, WIDTH, context.canvas.height)

  y += 22
  write(`Gastos de ${formatMonth(account.month.toString())}`, MARGIN, {
    size: 24,
    weight: 700,
  })
  y += 44
  write(title, MARGIN, { size: 18, weight: 500 })
  y += 48
  write(formatCents(account.outstanding()?.amount.cents ?? 0), MARGIN, {
    size: 48,
    weight: 700,
  })
  if (detail) {
    y += 28
    write(detail, MARGIN, { color: 'muted' })
  }

  y += 44
  write('Gasto del mes', MARGIN, { color: 'muted' })
  write('Le toca a cada uno', RIGHT, { color: 'muted' })
  y += 30
  write(formatCents(balance.total.cents), MARGIN, { size: 24, weight: 600 })
  write(formatCents(balance.shared.cents / 2), RIGHT, { size: 24, weight: 600 })

  y += 22
  const parts = PAYERS.map(({ id }) => ({ id, cents: balance.paid[id].cents }))
  const visible = parts.filter(({ cents }) => cents > 0)
  const all = visible.reduce((sum, { cents }) => sum + cents, 0)
  const gap = 2
  const room = RIGHT - MARGIN - gap * (visible.length - 1)
  let x = MARGIN
  for (const { id, cents } of visible) {
    const width = (cents / all) * room
    context.fillStyle = colors[id]
    context.beginPath()
    context.roundRect(x, y, width, 12, Math.min(6, width / 2))
    context.fill()
    x += width + gap
  }

  y += 12
  for (const { id, name } of PAYERS) {
    const { cents } = balance.paid[id]
    if (id === 'comun' && cents === 0) continue
    y += 28
    const text =
      id === 'comun' ? `${name} (no se reparte)` : `${name} ha pagado`
    writePayer(id, text, cents)
  }

  y += 8
  for (const { id: category, label } of CATEGORIES) {
    const payers = PAYERS.map((payer) => ({
      ...payer,
      expenses: account.expensesOf(payer.id, category),
    })).filter(({ expenses }) => expenses.length > 0)
    if (payers.length === 0) continue

    const totals = payers.map(({ id, name, expenses }) => ({
      id,
      name,
      expenses,
      cents: expenses.reduce((sum, { amount }) => sum + amount.cents, 0),
    }))

    y += 16
    context.fillStyle = colors.line
    context.fillRect(MARGIN, y, RIGHT - MARGIN, 1)
    y += 30
    write(label, MARGIN, { size: 18, weight: 700 })
    write(
      formatCents(totals.reduce((sum, { cents }) => sum + cents, 0)),
      RIGHT,
      { size: 18, weight: 700 }
    )
    for (const { id, name, expenses, cents } of totals) {
      y += 26
      writePayer(id, name, cents, 15)
      // On its own and without anything else it would repeat the total.
      const [first, ...others] = expenses
      if (others.length === 0 && !first.comment && !tagOf(first, tags)) continue
      setFont(14)
      const start = MARGIN + 20
      for (const line of wrap(context, addUp(expenses, tags), RIGHT - start)) {
        y += 20
        write(line, start, { size: 14, color: 'muted' })
      }
    }
  }
  return y + MARGIN
}

/** "50,00 € Tapeo (cena) + 5,70 € − 10,00 €", like in the note. */
const addUp = (expenses: Expense[], tags: readonly Tag[]) =>
  expenses
    .map((expense, index) => {
      const { comment } = expense
      const { cents } = expense.amount
      const tag = tagOf(expense, tags)
      return [
        cents < 0 ? '−' : index > 0 ? '+' : '',
        formatCents(Math.abs(cents)),
        tag?.name,
        comment && `(${comment})`,
      ]
        .filter(Boolean)
        .join(' ')
    })
    .join(' ')

function wrap(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
): string[] {
  const fits = (line: string) => context.measureText(line).width <= width
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (fits(longer)) {
      line = longer
      continue
    }
    if (line) lines.push(line)
    line = ''
    // Only cuts the words that are longer than a whole line.
    for (const letter of word) {
      if (!fits(line + letter)) {
        lines.push(line)
        line = ''
      }
      line += letter
    }
  }
  return [...lines, line]
}

/** The colors of the app, always the light ones: it is to send or print. */
function readStyle(): Style {
  const probe = document.createElement('span')
  probe.dataset.theme = 'light'
  document.body.append(probe)
  const read = (color: string) => {
    probe.style.color = `var(--${color})`
    return getComputedStyle(probe).color
  }
  const style = {
    colors: Object.fromEntries(COLORS.map((color) => [color, read(color)])),
    fontFamily: getComputedStyle(probe).fontFamily,
  }
  probe.remove()
  return style
}
