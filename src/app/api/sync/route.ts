import {
  readSyncRequest,
  syncReplyToData,
} from '@/modules/expenses/application/ledgerData'
import { expensesUseCases } from '@/modules/expenses/infrastructure/container'
import { privateRoute } from '../privateRoute'

export const POST = privateRoute(async (data) =>
  syncReplyToData(
    await expensesUseCases().syncLedger.execute(readSyncRequest(data))
  )
)
