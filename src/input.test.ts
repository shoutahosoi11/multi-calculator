import { describe, expect, test } from 'vitest'
import { applyKey, chooseDefaultDisplayMode, type CalculatorKey } from './input'

describe('applyKey', () => {
  test.each<[string, CalculatorKey, string]>([
    ['5+', '×', '5×'],
    ['5×', '-', '5×-'],
    ['5×-', '+', '5+'],
    ['5/', '-', '5/-'],
    ['', '-', '-'],
    ['(', '-', '(-'],
    ['5+', '-', '5-'],
    ['', '×', '×'],
    ['1.2', '.', '1.2'],
    ['1.2+3', '.', '1.2+3.'],
    ['5+□', 'backspace', '5+'],
    ['5+□', 'clear', ''],
    ['', 'backspace', ''],
    ['5+□×2', '=', '5+□×2='],
  ])('"%s" then %s becomes "%s"', (input, key, expected) => {
    expect(applyKey(input, key)).toBe(expected)
  })
})

describe('chooseDefaultDisplayMode', () => {
  test.each([
    ['32+□×0.4=8', 'decimal'],
    ['3÷4/5=□', 'fraction'],
    ['20%', 'fraction'],
  ])('%s starts in %s mode', (input, mode) => {
    expect(chooseDefaultDisplayMode(input)).toBe(mode)
  })
})
