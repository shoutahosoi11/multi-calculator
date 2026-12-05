import { describe, expect, test } from 'vitest'
import {
  DivisionByZeroError, ONE_FRACTION, ZERO_FRACTION, addFractions, createFraction,
  divideFractions, fractionFromDecimalText,
} from './fraction'

describe('fraction', () => {
  test('0.1 + 0.2 is exactly 3/10', () => {
    expect(addFractions(fractionFromDecimalText('0.1'), fractionFromDecimalText('0.2')))
      .toEqual(createFraction(3n, 10n))
  })

  test('reduces and keeps the denominator positive', () => {
    expect(createFraction(6n, -4n)).toEqual({ numerator: -3n, denominator: 2n })
  })

  test.each([
    ['.5', 1n, 2n],
    ['5.', 5n, 1n],
    ['0.4', 2n, 5n],
    ['12', 12n, 1n],
  ])('reads decimal text %s', (text, numerator, denominator) => {
    expect(fractionFromDecimalText(text)).toEqual({ numerator, denominator })
  })

  test('dividing by zero throws', () => {
    expect(() => divideFractions(ONE_FRACTION, ZERO_FRACTION)).toThrow(DivisionByZeroError)
    expect(() => createFraction(1n, 0n)).toThrow(DivisionByZeroError)
  })
})
