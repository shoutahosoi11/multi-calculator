import type { DisplayMode } from './format-number'

export type CalculatorKey =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '.' | '□' | '+' | '-' | '×' | '÷' | '/' | '%' | '(' | ')' | '='
  | 'backspace' | 'clear'

const BINARY_OPERATORS = ['+', '-', '×', '÷', '/']

export function applyKey(input: string, key: CalculatorKey): string {
  if (key === 'clear') return ''
  if (key === 'backspace') return input.slice(0, -1)

  const last = input.slice(-1)
  const startsNegativeNumber = key === '-' && ['', '(', '×', '÷', '/'].includes(last)
  if (BINARY_OPERATORS.includes(key) && !startsNegativeNumber) {
    // Pressing another operator replaces the one(s) just typed.
    return input.replace(/[+\-×÷/]+$/, '') + key
  }
  if (key === '.' && /\.\d*$/.test(input)) return input
  return input + key
}

export function chooseDefaultDisplayMode(input: string): DisplayMode {
  return input.includes('.') ? 'decimal' : 'fraction'
}
