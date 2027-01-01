import {
  readSettleReply,
  readSyncReply,
  settleRequestToData,
  syncRequestToData,
} from '../../application/ledgerData'
import type { SyncReply } from '../../domain/DeviceLedger'
import { postJson } from '@/modules/shared/infrastructure/device/postJson'
import type {
  LedgerServer,
  SettleReply,
  SettleRequest,
  SyncRequest,
} from '../../domain/LedgerServer'

export class HttpLedgerServer implements LedgerServer {
  async sync(request: SyncRequest): Promise<SyncReply> {
    return readSyncReply(
      await postJson('/api/sync', syncRequestToData(request))
    )
  }

  async settle(request: SettleRequest): Promise<SettleReply> {
    return readSettleReply(
      await postJson('/api/payments', settleRequestToData(request))
    )
  }
}
