import { formatNumber, type DisplayMode } from './format-number'
import { ONE_FRACTION, ZERO_FRACTION, fractionsEqual, isZeroFraction, negateFraction, type Fraction } from './fraction'
import type { LinearExpression, SolutionSteps } from './solve'

// "-" is a negative sign at these places, otherwise it is subtraction.
const BEFORE_NEGATIVE_SIGN = ['', '(', '×', '÷', '/', '=', '-', '+']

export function formatExpressionText(input: string): string {
  let text = ''
  let previous = ''
  for (const character of input) {
    if (character === '-' && !BEFORE_NEGATIVE_SIGN.includes(previous)) text += ' − '
    else if (character === '+' || character === '×' || character === '÷' || character === '=')
      text += ` ${character} `
    else text += character
    previous = character
  }
  return text.trim()
}

// Negative numbers and fractions need parentheses inside a larger expression.
function formatOperand(value: Fraction, mode: DisplayMode): string {
  const text = formatNumber(value, mode)
  return text.startsWith('-') || text.includes('/') ? `(${text})` : text
}

function formatBoxTerm(boxCoefficient: Fraction, mode: DisplayMode): string {
  if (fractionsEqual(boxCoefficient, ONE_FRACTION)) return '□'
  if (fractionsEqual(boxCoefficient, negateFraction(ONE_FRACTION))) return '-□'
  const text = formatNumber(boxCoefficient, mode)
  return text.includes('/') ? `(${text})□` : `${text}□`
}

export function formatLinearExpression({ boxCoefficient, constant }: LinearExpression, mode: DisplayMode): string {
  if (isZeroFraction(boxCoefficient)) return formatNumber(constant, mode)
  const boxTerm = formatBoxTerm(boxCoefficient, mode)
  if (isZeroFraction(constant)) return boxTerm
  const negative = constant.numerator < 0n
  const absolute = negative ? negateFraction(constant) : constant
  return `${boxTerm} ${negative ? '−' : '+'} ${formatNumber(absolute, mode)}`
}

export function formatSolutionLines(
  input: string, steps: SolutionSteps, answer: Fraction, mode: DisplayMode,
): string[] {
  const { clearedLeft, clearedRight, boxCoefficient, constant } = steps
  const answerText = formatNumber(answer, mode)
  const lastLine = fractionsEqual(boxCoefficient, ONE_FRACTION)
    ? `□ = ${answerText}`
    : `□ = ${formatNumber(constant, mode)} ÷ ${formatOperand(boxCoefficient, mode)} = ${answerText}`
  const lines = [
    formatExpressionText(input),
    `${formatLinearExpression(clearedLeft, mode)} = ${formatLinearExpression(clearedRight, mode)}`,
    `${formatLinearExpression({ boxCoefficient, constant: ZERO_FRACTION }, mode)} = ${formatNumber(constant, mode)}`,
    lastLine,
  ]
  return lines.filter((line, index) => line !== lines[index - 1])
}

export function formatCheckLines(
  input: string, answer: Fraction, leftValue: Fraction, rightValue: Fraction, mode: DisplayMode,
): string[] {
  const [leftText, rightText] = input.split('=')
  const substitute = (side: string) =>
    formatExpressionText(side).replaceAll('□', formatOperand(answer, mode))
  return [
    `${substitute(leftText)} = ${formatNumber(leftValue, mode)}`,
    `${substitute(rightText)} = ${formatNumber(rightValue, mode)}`,
  ]
}
