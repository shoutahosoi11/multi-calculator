// Exact rational numbers, so that 0.1 + 0.2 is exactly 0.3.
export type Fraction = { readonly numerator: bigint; readonly denominator: bigint }

export class DivisionByZeroError extends Error {
  constructor() {
    super('division by zero')
    this.name = 'DivisionByZeroError'
  }
}

function greatestCommonDivisor(a: bigint, b: bigint): bigint {
  let first = a < 0n ? -a : a
  let second = b < 0n ? -b : b
  while (second !== 0n) [first, second] = [second, first % second]
  return first
}

export function createFraction(numerator: bigint, denominator: bigint = 1n): Fraction {
  if (denominator === 0n) throw new DivisionByZeroError()
  const sign = denominator < 0n ? -1n : 1n
  const divisor = greatestCommonDivisor(numerator, denominator) * sign
  return { numerator: numerator / divisor, denominator: denominator / divisor }
}

export const ZERO_FRACTION = createFraction(0n)
export const ONE_FRACTION = createFraction(1n)

export function fractionFromDecimalText(text: string): Fraction {
  const [wholePart, decimalPart = ''] = text.split('.')
  return createFraction(BigInt(wholePart + decimalPart), 10n ** BigInt(decimalPart.length))
}

export const addFractions = (a: Fraction, b: Fraction) =>
  createFraction(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator)

export const negateFraction = (a: Fraction) => createFraction(-a.numerator, a.denominator)

export const subtractFractions = (a: Fraction, b: Fraction) => addFractions(a, negateFraction(b))

export const multiplyFractions = (a: Fraction, b: Fraction) =>
  createFraction(a.numerator * b.numerator, a.denominator * b.denominator)

export const divideFractions = (a: Fraction, b: Fraction) =>
  createFraction(a.numerator * b.denominator, a.denominator * b.numerator)

export const isZeroFraction = (a: Fraction) => a.numerator === 0n

export const fractionsEqual = (a: Fraction, b: Fraction) =>
  a.numerator === b.numerator && a.denominator === b.denominator
