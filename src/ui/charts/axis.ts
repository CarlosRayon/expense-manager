/** Round amounts in cents, from zero to just above the largest one. */
export function axisTicks(largestCents: number): number[] {
  const euros = Math.max(largestCents / 100, 1)
  const magnitude = 10 ** Math.floor(Math.log10(euros))
  // The last one always fits, because the amount is under 10 magnitudes.
  const step = [0.2, 0.5, 1, 2]
    .map((part) => part * magnitude)
    .find((step) => step >= 1 && euros / step <= 5)!
  return Array.from(
    { length: Math.ceil(euros / step) + 1 },
    (_, index) => index * step * 100
  )
}
