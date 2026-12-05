import { describe, expect, test } from 'vitest'
import { createFraction } from './fraction'
import { containsBox, parseEquation, type ExpressionNode } from './parse'

const number = (value: bigint): ExpressionNode => ({ kind: 'number', value: createFraction(value) })

function parseLeft(input: string): ExpressionNode {
  const result = parseEquation(input)
  if (result.status !== 'complete') throw new Error(`${input} is ${result.status}`)
  return result.left
}

describe('parseEquation', () => {
  test('multiplication binds tighter than addition', () => {
    expect(parseLeft('1+2×3')).toEqual({
      kind: 'binary', operator: '+', left: number(1n),
      right: { kind: 'binary', operator: '×', left: number(2n), right: number(3n) },
    })
  })

  test('fraction key binds tighter than ÷ and ×', () => {
    expect(parseLeft('3÷4/5')).toEqual({
      kind: 'binary', operator: '÷', left: number(3n),
      right: { kind: 'binary', operator: '/', left: number(4n), right: number(5n) },
    })
    expect(parseLeft('□×4/5')).toMatchObject({ operator: '×', right: { operator: '/' } })
  })

  test('minus and percent', () => {
    expect(parseLeft('-3+□')).toMatchObject({ left: { kind: 'negate', operand: number(3n) } })
    expect(parseEquation('5×-3').status).toBe('complete')
    expect(parseLeft('20%')).toEqual({ kind: 'percent', operand: number(20n) })
  })

  test.each(['5+□×2=', '0.1+0.2'])('%s has no right side', (input) => {
    expect(parseEquation(input)).toMatchObject({ status: 'complete', right: null })
  })

  test.each(['', '5+', '(3', '.', '5×', '5=3+'])('"%s" is incomplete', (input) => {
    expect(parseEquation(input).status).toBe('incomplete')
  })

  test.each(['1=2=3', '2(3+□)', '□□', '2□', '()', '3)', '=5', '1.2.3'])('"%s" is invalid', (input) => {
    expect(parseEquation(input).status).toBe('invalid')
  })

  test('containsBox', () => {
    expect(containsBox(parseLeft('5+□'))).toBe(true)
    expect(containsBox(parseLeft('5+2'))).toBe(false)
  })
})
