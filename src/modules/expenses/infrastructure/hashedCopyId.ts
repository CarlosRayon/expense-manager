import { createHash } from 'node:crypto'
import type { CopyId } from '../domain/recurringExpenses'

/** A hash of the original id, written like the ids created on the devices. */
export const hashedCopyId: CopyId = (expenseId) =>
  createHash('sha256')
    .update(expenseId)
    .digest('hex')
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/, '$1-$2-$3-$4-$5')
