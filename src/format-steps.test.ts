import { describe, expect, test } from 'vitest'
import { formatCheckLines, formatLinearExpression, formatSolutionLines } from './format-steps'
import type { DisplayMode } from './format-number'
import { createFraction } from './fraction'
import { calculate } from './solve'

const fraction = (numerator: bigint, denominator = 1n) => createFraction(numerator, denominator)

function solutionLines(input: string, mode: DisplayMode) {
  const result = calculate(input)
  if (result.kind !== 'answer') throw new Error(result.kind)
  return formatSolutionLines(input, result.steps, result.value, mode)
}

function checkLines(input: string, mode: DisplayMode) {
  const result = calculate(input)
  if (result.kind !== 'answer') throw new Error(result.kind)
  return formatCheckLines(input, result.value, result.leftValue, result.rightValue, mode)
}

describe('formatLinearExpression', () => {
  test.each([
    [fraction(2n), fraction(5n), '2□ + 5'],
    [fraction(-2n, 5n), fraction(0n), '-0.4□'],
    [fraction(1n), fraction(-3n), '□ − 3'],
    [fraction(-1n), fraction(0n), '-□'],
    [fraction(0n), fraction(15n), '15'],
    [fraction(0n), fraction(0n), '0'],
  ])('writes %s□ and %s', (boxCoefficient, constant, expected) => {
    expect(formatLinearExpression({ boxCoefficient, constant }, 'decimal')).toBe(expected)
  })

  test('parenthesizes a fraction coefficient', () => {
    expect(formatLinearExpression({ boxCoefficient: fraction(2n, 3n), constant: fraction(1n) }, 'fraction'))
      .toBe('(2/3)□ + 1')
  })
})

describe('formatSolutionLines', () => {
  test.each<[string, DisplayMode, string[]]>([
    ['5+□×2=15', 'fraction', ['5 + □ × 2 = 15', '2□ + 5 = 15', '2□ = 10', '□ = 10 ÷ 2 = 5']],
    ['32+□×0.4=8+□×4/5', 'decimal',
      ['32 + □ × 0.4 = 8 + □ × 4/5', '0.4□ + 32 = 0.8□ + 8', '0.4□ = 24', '□ = 24 ÷ 0.4 = 60']],
    ['36÷□=4', 'fraction', ['36 ÷ □ = 4', '36 = 4□', '4□ = 36', '□ = 36 ÷ 4 = 9']],
    ['□×2=10', 'fraction', ['□ × 2 = 10', '2□ = 10', '□ = 10 ÷ 2 = 5']],
    ['□=7', 'fraction', ['□ = 7']],
    ['□+5=2', 'fraction', ['□ + 5 = 2', '□ = -3']],
  ])('%s', (input, mode, expected) => {
    expect(solutionLines(input, mode)).toEqual(expected)
  })
})

describe('formatCheckLines', () => {
  test('puts the answer into each side', () => {
    expect(checkLines('32+□×0.4=8+□×4/5', 'decimal'))
      .toEqual(['32 + 60 × 0.4 = 56', '8 + 60 × 4/5 = 56'])
  })

  test('parenthesizes a negative answer', () => {
    expect(checkLines('□+5=2', 'fraction')).toEqual(['(-3) + 5 = 2', '2 = 2'])
  })

  test('parenthesizes a fraction answer so the line reads correctly', () => {
    expect(checkLines('3÷□=4', 'fraction')).toEqual(['3 ÷ (3/4) = 4', '4 = 4'])
  })
})
