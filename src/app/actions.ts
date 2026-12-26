'use server'

import { revalidatePath } from 'next/cache'
import { requireSession } from '@/modules/auth/infrastructure/next/session'
import type { SaveMonthResult } from '@/modules/expenses/application/SaveMonth'
import { CATEGORIES } from '@/modules/expenses/domain/Category'
import {
  emptySheet,
  type ExpenseSheet,
} from '@/modules/expenses/domain/ExpenseSheet'
import { Month } from '@/modules/expenses/domain/Month'
import { PEOPLE } from '@/modules/expenses/domain/Person'
import { expensesUseCases } from '@/modules/expenses/infrastructure/container'

const MAX_TEXT_LENGTH = 20_000

export interface SaveMonthInput {
  month: string
  sheet: ExpenseSheet
  note: string | null
  confirmed: boolean
}

export async function saveMonth(
  input: SaveMonthInput
): Promise<SaveMonthResult | { status: 'failed' }> {
  await requireSession()

  const month = Month.parse(String(input.month))
  if (!month) return { status: 'failed' }

  try {
    const result = await expensesUseCases().saveMonth.execute({
      month,
      sheet: readSheet(input.sheet),
      note: readText(input.note) || null,
      confirmed: input.confirmed === true,
    })
    if (result.status === 'saved') revalidatePath('/')
    return result
  } catch (error) {
    console.error('Could not save the month', error)
    return { status: 'failed' }
  }
}

/** Returns whether it could be done. */
export async function settleMonth(
  monthText: string,
  isPaid: boolean
): Promise<boolean> {
  await requireSession()

  const month = Month.parse(String(monthText))
  if (!month) return false

  try {
    await expensesUseCases().settleMonth.execute(month, isPaid === true)
    revalidatePath('/')
    return true
  } catch (error) {
    console.error('Could not settle the month', error)
    return false
  }
}

/** Actions can be called with anything, whatever their types say. */
function readSheet(input: unknown): ExpenseSheet {
  const sheet = emptySheet()
  const untrusted = input as Record<string, Record<string, unknown>> | null
  for (const { id: person } of PEOPLE) {
    for (const { id: category } of CATEGORIES) {
      const text = readText(untrusted?.[person]?.[category])
      if (text) sheet[person][category] = text
    }
  }
  return sheet
}

function readText(input: unknown): string {
  if (typeof input !== 'string') return ''
  if (input.length > MAX_TEXT_LENGTH) throw new Error('Text is too long')
  return input
}
