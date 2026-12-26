import { Money } from './Money'

export interface AmountIssue {
  /** missing-plus: everything was added up. unreadable: it was left out. */
  kind: 'missing-plus' | 'unreadable'
  text: string
}

export interface WrittenAmount {
  /** Refunds are negative. */
  amount: Money
  /** Words next to the amount: "cena" in "20€ (cena)". */
  comment: string | null
}

export interface AmountExpression {
  /** One per expense. */
  amounts: WrittenAmount[]
  issues: AmountIssue[]
}

const MINUS = '~'
const PLAIN = /^\d+(?:[.,]\d{1,2})?$/
const WITH_THOUSANDS = /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})?$/

/**
 * Reads what people write in a note, such as "1.234,56€ + 20 (cena) - 5".
 * Anything doubtful is reported as an issue instead of being dropped.
 */
export function parseAmountExpression(text: string): AmountExpression {
  const amounts: WrittenAmount[] = []
  const issues: AmountIssue[] = []

  for (const term of splitTerms(text)) {
    const isNegative = term.startsWith(MINUS)
    const written = term.replace(MINUS, '').trim()
    if (!/[\p{L}\d]/u.test(written)) continue

    const words = written.split(/[\s€()]+/)
    const numbers = words
      .filter((word) => /\d/.test(word))
      .map((word) => parseNumber(word.replace(/^[.,:;]+|[.,:;]+$/g, '')))
    const comment = words
      .filter((word) => /^\D*\p{L}\D*$/u.test(word))
      .join(' ')

    if (numbers.length === 0 || numbers.includes(null)) {
      issues.push({
        kind: 'unreadable',
        text: isNegative ? `-${written}` : written,
      })
      continue
    }
    if (numbers.length > 1) {
      issues.push({ kind: 'missing-plus', text: written })
    }
    numbers.forEach((cents, index) =>
      amounts.push({
        amount: Money.fromCents(isNegative && index === 0 ? -cents! : cents!),
        comment: (index === 0 && comment) || null,
      })
    )
  }

  return { amounts, issues }
}

function splitTerms(text: string): string[] {
  return (
    text
      .replaceAll(MINUS, ' ')
      .replace(/[–—−]/g, '-')
      .replace(/(\d)['’´](?=\d)/g, '$1,')
      .replace(/(\d\s*)(?:euros?|eur)(?!\p{L})/giu, '$1€')
      // A dash is a minus only next to amounts, not in "pan-queso 5€".
      .replace(/(^|[\d€)+])\s*-\s*(?=[\d€])/g, `$1+${MINUS}`)
      .split('+')
  )
}

/** Returns cents, or null when the number is not a valid amount. */
function parseNumber(text: string): number | null {
  let normalized: string
  if (WITH_THOUSANDS.test(text)) {
    normalized = text.replaceAll('.', '').replace(',', '.')
  } else if (PLAIN.test(text)) {
    normalized = text.replace(',', '.')
  } else {
    return null
  }
  const cents = Math.round(Number(normalized) * 100)
  return Number.isSafeInteger(cents) ? cents : null
}

/** Writes amounts back in a form that parseAmountExpression understands. */
export function formatAmountExpression(amounts: WrittenAmount[]): string {
  return amounts.reduce((text, { amount, comment }) => {
    const isNegative = amount.cents < 0
    const euros = Math.abs(amount.toEuros())
    const number = Number.isInteger(euros)
      ? String(euros)
      : euros.toFixed(2).replace('.', ',')
    const written = `${number}€${comment ? ` (${comment})` : ''}`

    if (!text) return isNegative ? `-${written}` : written
    return `${text} ${isNegative ? '-' : '+'} ${written}`
  }, '')
}
