/** An amount in euros, kept in whole cents so sums are always exact. */
export class Money {
  static readonly ZERO = new Money(0)

  private constructor(readonly cents: number) {}

  static fromCents(cents: number): Money {
    return new Money(cents)
  }

  static sum(amounts: Money[]): Money {
    return amounts.reduce((total, amount) => total.add(amount), Money.ZERO)
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents)
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents)
  }

  /** Rounded to the nearest cent. */
  dividedBy(parts: number): Money {
    return new Money(Math.round(this.cents / parts))
  }

  negate(): Money {
    return new Money(-this.cents)
  }

  toEuros(): number {
    return this.cents / 100
  }
}
