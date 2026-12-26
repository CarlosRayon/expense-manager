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

  static of(date: Date): Month {
    return new Month(date.getUTCFullYear(), date.getUTCMonth() + 1)
  }

  isAfter(other: Month): boolean {
    return this.toString() > other.toString()
  }

  previous(): Month {
    return this.number === 1
      ? new Month(this.year - 1, 12)
      : new Month(this.year, this.number - 1)
  }

  toString(): string {
    return `${this.year}-${String(this.number).padStart(2, '0')}`
  }
}
