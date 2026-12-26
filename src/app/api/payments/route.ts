import {
  readSettleRequest,
  settleReplyToData,
} from '@/modules/expenses/application/ledgerData'
import { expensesUseCases } from '@/modules/expenses/infrastructure/container'
import { privateRoute } from '../privateRoute'

export const POST = privateRoute(async (data) =>
  settleReplyToData(
    await expensesUseCases().settleMonth.execute(readSettleRequest(data))
  )
)
