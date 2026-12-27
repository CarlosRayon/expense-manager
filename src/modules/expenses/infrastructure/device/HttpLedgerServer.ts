import {
  changesToData,
  readSettleReply,
  readSyncReply,
  settleRequestToData,
} from '../../application/ledgerData'
import type { SyncReply } from '../../domain/DeviceLedger'
import type { ExpenseChange } from '../../domain/ExpenseChange'
import {
  type LedgerServer,
  ServerUnavailable,
  type SettleReply,
  type SettleRequest,
} from '../../domain/LedgerServer'

const TIMEOUT_IN_MS = 20_000

export class HttpLedgerServer implements LedgerServer {
  async sync(changes: ExpenseChange[]): Promise<SyncReply> {
    return readSyncReply(await post('/api/sync', changesToData(changes)))
  }

  async settle(request: SettleRequest): Promise<SettleReply> {
    return readSettleReply(
      await post('/api/payments', settleRequestToData(request))
    )
  }
}

async function post(path: string, body: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_IN_MS),
    })
  } catch {
    throw new ServerUnavailable('offline')
  }
  if (response.status === 401) throw new ServerUnavailable('logged-out')
  if (!response.ok) throw new ServerUnavailable('failed')

  try {
    return await response.json()
  } catch {
    throw new ServerUnavailable('offline')
  }
}
