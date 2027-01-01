import {
  notebookReplyToData,
  readNotebookRequest,
} from '@/modules/notebook/application/notebookData'
import { notebookUseCases } from '@/modules/notebook/infrastructure/container'
import { privateRoute } from '../privateRoute'

/** The private expenses of whoever is logged in, and of nobody else. */
export const POST = privateRoute(async (data, memberId) =>
  notebookReplyToData(
    await notebookUseCases().syncNotebook.execute(
      memberId,
      readNotebookRequest(data)
    )
  )
)
