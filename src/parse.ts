import { fractionFromDecimalText, type Fraction } from './fraction'

export type BinaryOperator = '+' | '-' | '×' | '÷' | '/'

export type ExpressionNode =
  | { kind: 'number'; value: Fraction }
  | { kind: 'box' }
  | { kind: 'negate'; operand: ExpressionNode }
  | { kind: 'percent'; operand: ExpressionNode }
  | { kind: 'binary'; operator: BinaryOperator; left: ExpressionNode; right: ExpressionNode }

export type ParseResult =
  | { status: 'complete'; left: ExpressionNode; right: ExpressionNode | null }
  | { status: 'incomplete' }
  | { status: 'invalid' }

class ParseStop extends Error {
  constructor(readonly status: 'incomplete' | 'invalid') {
    super(status)
  }
}

const NUMBER_TEXT = /^(\d+(\.\d*)?|\.\d+)$/

export function parseEquation(input: string): ParseResult {
  const tokens = input.match(/[\d.]+|./g) ?? []
  let position = 0

  const peek = () => tokens[position]
  const take = (...expected: string[]) =>
    expected.includes(tokens[position]) ? tokens[position++] : undefined

  function primary(): ExpressionNode {
    const token = tokens[position]
    if (token === undefined) throw new ParseStop('incomplete')
    position += 1
    if (token === '□') return { kind: 'box' }
    if (token === '(') {
      const inner = expression()
      if (peek() === undefined) throw new ParseStop('incomplete')
      if (!take(')')) throw new ParseStop('invalid')
      return inner
    }
    if (NUMBER_TEXT.test(token)) return { kind: 'number', value: fractionFromDecimalText(token) }
    // A lone "." at the end is a number that is still being typed.
    throw new ParseStop(token === '.' && peek() === undefined ? 'incomplete' : 'invalid')
  }

  function postfix(): ExpressionNode {
    let node = primary()
    while (take('%')) node = { kind: 'percent', operand: node }
    return node
  }

  function unary(): ExpressionNode {
    if (take('-')) return { kind: 'negate', operand: unary() }
    return postfix()
  }

  function binaryLevel(operators: BinaryOperator[], next: () => ExpressionNode): ExpressionNode {
    let node = next()
    let operator = take(...operators) as BinaryOperator | undefined
    while (operator) {
      node = { kind: 'binary', operator, left: node, right: next() }
      operator = take(...operators) as BinaryOperator | undefined
    }
    return node
  }

  // Binding strength, strongest first: fraction key, then × ÷, then + -.
  const fraction = () => binaryLevel(['/'], unary)
  const term = () => binaryLevel(['×', '÷'], fraction)
  const expression = (): ExpressionNode => binaryLevel(['+', '-'], term)

  try {
    const left = expression()
    let right: ExpressionNode | null = null
    if (take('=') && peek() !== undefined) right = expression()
    if (peek() !== undefined) return { status: 'invalid' }
    return { status: 'complete', left, right }
  } catch (error) {
    if (error instanceof ParseStop) return { status: error.status }
    throw error
  }
}

export function containsBox(node: ExpressionNode): boolean {
  switch (node.kind) {
    case 'number': return false
    case 'box': return true
    case 'negate':
    case 'percent': return containsBox(node.operand)
    case 'binary': return containsBox(node.left) || containsBox(node.right)
  }
}
