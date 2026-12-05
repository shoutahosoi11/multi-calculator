import type { Fraction } from './fraction'

export type DisplayMode = 'fraction' | 'decimal'

const SHOWN_DIGITS = 4

function terminates(denominator: bigint): boolean {
  let rest = denominator
  while (rest % 2n === 0n) rest /= 2n
  while (rest % 5n === 0n) rest /= 5n
  return rest === 1n
}

function formatDecimal({ numerator, denominator }: Fraction): string {
  const sign = numerator < 0n ? '-' : ''
  const absolute = numerator < 0n ? -numerator : numerator
  const whole = absolute / denominator
  let remainder = absolute % denominator
  const exact = terminates(denominator)
  let digits = ''
  let significantCount = 0
  let firstSignificantPlace = 0

  while (remainder !== 0n) {
    remainder *= 10n
    const digit = remainder / denominator
    remainder %= denominator
    digits += digit.toString()
    if (digit !== 0n && firstSignificantPlace === 0) firstSignificantPlace = digits.length
    if (firstSignificantPlace !== 0) significantCount += 1
    if (exact || digits.length < SHOWN_DIGITS || firstSignificantPlace === 0) continue
    // Stop at the 4th decimal place; very small values keep going until 4 significant digits.
    if (firstSignificantPlace <= SHOWN_DIGITS || significantCount >= SHOWN_DIGITS) break
  }

  const decimalPart = digits === '' ? '' : `.${digits}`
  return `${sign}${whole}${decimalPart}${exact ? '' : '…'}`
}

export function formatNumber(value: Fraction, mode: DisplayMode): string {
  if (value.denominator === 1n) return value.numerator.toString()
  if (mode === 'fraction') return `${value.numerator}/${value.denominator}`
  return formatDecimal(value)
}
