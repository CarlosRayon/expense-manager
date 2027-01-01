import { postJson } from '@/modules/shared/infrastructure/device/postJson'
import {
  notebookRequestToData,
  readNotebookReply,
} from '../../application/notebookData'
import type {
  NotebookReply,
  NotebookRequest,
  NotebookServer,
} from '../../domain/NotebookServer'

export class HttpNotebookServer implements NotebookServer {
  async sync(request: NotebookRequest): Promise<NotebookReply> {
    return readNotebookReply(
      await postJson('/api/notebook', notebookRequestToData(request))
    )
  }
}
