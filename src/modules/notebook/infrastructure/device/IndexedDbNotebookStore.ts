import { IndexedDbStore } from '@/modules/shared/infrastructure/device/IndexedDbStore'
import {
  deviceNotebooksToData,
  readDeviceNotebooks,
} from '../../application/notebookData'
import {
  type DeviceNotebooks,
  NO_NOTEBOOKS,
} from '../../domain/DeviceNotebooks'

export class IndexedDbNotebookStore extends IndexedDbStore<DeviceNotebooks> {
  constructor(name: string) {
    super(name, {
      empty: NO_NOTEBOOKS,
      toData: deviceNotebooksToData,
      read: readDeviceNotebooks,
    })
  }
}
