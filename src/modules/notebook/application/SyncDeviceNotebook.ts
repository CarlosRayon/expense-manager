import {
  type ServerProblem,
  ServerUnavailable,
} from '@/modules/shared/domain/ServerUnavailable'
import {
  type NotebookStore,
  openNotebook,
  receiveNotebook,
} from '../domain/DeviceNotebooks'
import type { NotebookServer } from '../domain/NotebookServer'

/** Device side: sends what is waiting and brings the rest. */
export class SyncDeviceNotebook {
  constructor(
    private readonly store: NotebookStore,
    private readonly server: NotebookServer
  ) {}

  async execute(): Promise<'synced' | ServerProblem> {
    try {
      await this.store.exclusively(async () => {
        const isSomeoneElse = await this.exchange()
        // Now it is known who it is, and they may have something waiting.
        if (isSomeoneElse) await this.exchange()
      })
      return 'synced'
    } catch (error) {
      if (error instanceof ServerUnavailable) return error.problem
      throw error
    }
  }

  private async exchange(): Promise<boolean> {
    const device = await this.store.read()
    const reply = await this.server.sync({
      member: device.member,
      changes: openNotebook(device)?.changes ?? [],
    })
    await this.store.update((device) => receiveNotebook(device, reply))
    return reply.member !== device.member
  }
}
