import { IndexedDbStore } from '@/modules/shared/infrastructure/device/IndexedDbStore'
import {
  deviceLedgerToData,
  readDeviceLedger,
} from '../../application/ledgerData'
import { type DeviceLedger, EMPTY_LEDGER } from '../../domain/DeviceLedger'

export class IndexedDbLedgerStore extends IndexedDbStore<DeviceLedger> {
  constructor(name: string) {
    super(name, {
      empty: EMPTY_LEDGER,
      toData: deviceLedgerToData,
      read: readDeviceLedger,
    })
  }
}
