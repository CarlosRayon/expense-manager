import type { DeviceStore } from '@/modules/shared/domain/DeviceStore'
import type { DeviceLedger } from './DeviceLedger'

/** Port: where the device keeps its copy, also without connection. */
export type DeviceLedgerStore = DeviceStore<DeviceLedger>
