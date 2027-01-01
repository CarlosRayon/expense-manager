export type ServerProblem = 'offline' | 'logged-out' | 'failed'

export class ServerUnavailable extends Error {
  constructor(readonly problem: ServerProblem) {
    super(`The server is not available: ${problem}`)
  }
}
