import { expect, it } from 'vitest'
import { axisTicks } from './axis'

it.each<[number, number[]]>([
  [0, [0, 1]],
  [4.5, [0, 1, 2, 3, 4, 5]],
  [12.3, [0, 5, 10, 15]],
  [1000, [0, 200, 400, 600, 800, 1000]],
  [4321.5, [0, 1000, 2000, 3000, 4000, 5000]],
  [9999, [0, 2000, 4000, 6000, 8000, 10000]],
])('puts round amounts next to columns of up to %d €', (euros, ticks) => {
  expect(axisTicks(euros * 100).map((cents) => cents / 100)).toEqual(ticks)
})
