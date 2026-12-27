/** A calendar month, written as "2026-12". */
export class Month {
  private constructor(
    readonly year: number,
    /** From 1 to 12. */
    readonly number: number
  ) {}

  static parse(text: string): Month | null {
    const [, year, number] = text.match(/^(20\d{2})-(0[1-9]|1[0-2])$/) ?? []
    return year ? new Month(Number(year), Number(number)) : null
  }

  /** The month in the calendar of the device, not in UTC. */
  static of(date: Date): Month {
    return new Month(date.getFullYear(), date.getMonth() + 1)
  }

  /** The month where the household lives, wherever the server is. */
  static atHome(date: Date): Month {
    // Dates are written like "2026-12-27 10:30:00" in Swedish.
    const text = date.toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' })
    const month = Month.parse(text.slice(0, 7))
    if (!month) throw new Error(`Unexpected date: ${text}`)
    return month
  }

  /** From 28 to 31. */
  get lastDay(): number {
    return new Date(Date.UTC(this.year, this.number, 0)).getUTCDate()
  }

  next(): Month {
    return this.number === 12
      ? new Month(this.year + 1, 1)
      : new Month(this.year, this.number + 1)
  }

  isBefore(other: Month): boolean {
    return this.toString() < other.toString()
  }

  toString(): string {
    return `${this.year}-${String(this.number).padStart(2, '0')}`
  }
}
