import {
  readSettleReply,
  readSyncReply,
  settleRequestToData,
  syncRequestToData,
} from '../../application/ledgerData'
import type { SyncReply } from '../../domain/DeviceLedger'
import {
  type LedgerServer,
  ServerUnavailable,
  type SettleReply,
  type SettleRequest,
  type SyncRequest,
} from '../../domain/LedgerServer'

const TIMEOUT_IN_MS = 20_000

export class HttpLedgerServer implements LedgerServer {
  async sync(request: SyncRequest): Promise<SyncReply> {
    return readSyncReply(await post('/api/sync', syncRequestToData(request)))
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
