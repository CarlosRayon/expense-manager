/** What comes from outside is checked with these before using it. */
export class InvalidData extends Error {}

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/

export function readObject(data: unknown): Record<string, unknown> {
  if (typeof data !== 'object' || data === null) {
    throw new InvalidData('An object was expected')
  }
  return data as Record<string, unknown>
}

export function readList<T>(
  data: unknown,
  readItem: (item: unknown) => T
): T[] {
  if (!Array.isArray(data)) throw new InvalidData('A list was expected')
  return data.map(readItem)
}

export function readOneOf<T>(data: unknown, options: readonly T[]): T {
  const option = options.find((option) => option === data)
  if (option === undefined) throw new InvalidData(`Unexpected value: ${data}`)
  return option
}

export function readUuid(data: unknown): string {
  if (typeof data !== 'string' || !UUID.test(data)) {
    throw new InvalidData(`An id was expected: ${data}`)
  }
  return data
}

export function readInteger(data: unknown): number {
  if (!Number.isSafeInteger(data)) {
    throw new InvalidData(`An integer was expected: ${data}`)
  }
  return data as number
}

export function readDate(data: unknown): Date {
  const date = new Date(String(data))
  if (Number.isNaN(date.getTime())) {
    throw new InvalidData(`A date was expected: ${data}`)
  }
  return date
}
