import { describe, expect, test } from 'vitest'
import { formatNumber } from './format-number'
import { createFraction } from './fraction'

describe('formatNumber', () => {
  test.each([
    [60n, 1n, '60', '60'],
    [3n, 10n, '0.3', '3/10'],
    [5n, 3n, '1.6666…', '5/3'],
    [-1n, 6n, '-0.1666…', '-1/6'],
    [1n, 30000n, '0.00003333…', '1/30000'],
    [1n, 8n, '0.125', '1/8'],
    [1n, 1024n, '0.0009765625', '1/1024'],
    [-7n, 2n, '-3.5', '-7/2'],
  ])('%s/%s is %s as decimal and %s as fraction', (numerator, denominator, decimal, fraction) => {
    const value = createFraction(numerator, denominator)
    expect(formatNumber(value, 'decimal')).toBe(decimal)
    expect(formatNumber(value, 'fraction')).toBe(fraction)
  })
})
