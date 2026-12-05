import { describe, expect, test } from 'vitest'
import {
  addFractions, createFraction, divideFractions, isZeroFraction, multiplyFractions,
  subtractFractions, type Fraction,
} from './fraction'
import { calculate } from './solve'

const fraction = (numerator: bigint, denominator = 1n) => createFraction(numerator, denominator)

describe('calculate without box', () => {
  test.each(['0.1+0.2=', '0.1+0.2'])('%s is exactly 0.3', (input) => {
    expect(calculate(input)).toEqual({ kind: 'value', value: fraction(3n, 10n) })
  })

  test('both sides given is judged true or false', () => {
    expect(calculate('1+1=2')).toEqual({ kind: 'truth', holds: true })
    expect(calculate('1+1=3')).toEqual({ kind: 'truth', holds: false })
  })
})

describe('calculate with box', () => {
  test('returns the cleared sides used for the steps', () => {
    expect(calculate('5+□×2=15')).toMatchObject({
      kind: 'answer', value: fraction(5n),
      steps: {
        clearedLeft: { boxCoefficient: fraction(2n), constant: fraction(5n) },
        clearedRight: { boxCoefficient: fraction(0n), constant: fraction(15n) },
        boxCoefficient: fraction(2n), constant: fraction(10n),
      },
      leftValue: fraction(15n), rightValue: fraction(15n),
    })
  })

  test('box on both sides', () => {
    expect(calculate('32+□×0.4=8+□×4/5')).toMatchObject({
      kind: 'answer', value: fraction(60n),
      steps: { boxCoefficient: fraction(2n, 5n), constant: fraction(24n) },
    })
  })

  test('box used as a divisor', () => {
    expect(calculate('36÷□=4')).toMatchObject({
      kind: 'answer', value: fraction(9n),
      steps: {
        clearedLeft: { boxCoefficient: fraction(0n), constant: fraction(36n) },
        clearedRight: { boxCoefficient: fraction(4n), constant: fraction(0n) },
        boxCoefficient: fraction(4n), constant: fraction(36n),
      },
    })
  })

  test.each([
    ['3÷4/5=□', 15n, 4n],
    ['□÷4+5=9', 16n, 1n],
    ['1÷□+1÷□=4', 1n, 2n],
    ['1÷□+1÷(2×□)=3', 1n, 2n],
    ['27÷(□+1)+45÷(□+1)=4.8', 14n, 1n],
    ['□×□÷□=5', 5n, 1n],
    ['50+50×10%=□', 55n, 1n],
    ['□+5=2', -3n, 1n],
  ])('%s', (input, numerator, denominator) => {
    expect(calculate(input)).toMatchObject({ kind: 'answer', value: fraction(numerator, denominator) })
  })

  test.each([
    ['□+1=□+1', 'anyNumber'],
    ['□+1=□+2', 'noAnswer'],
    ['5÷(□-2)=0', 'noAnswer'],
    ['1÷□=2÷□', 'noAnswer'],
    ['5÷0+□=1', 'divisionByZero'],
    ['□÷(2-2)=1', 'divisionByZero'],
    ['5÷0', 'divisionByZero'],
    ['□×□=36', 'unsupported'],
    ['12÷□=□÷3', 'unsupported'],
    ['□÷□=1', 'unsupported'],
    ['5+□×2=', 'nothing'],
    ['5+', 'nothing'],
    ['1=2=3', 'invalid'],
  ])('%s is %s', (input, kind) => {
    expect(calculate(input).kind).toBe(kind)
  })
})

// Pick x first, wrap it in random operations, then check that solving gives x back.
describe('random equations', () => {
  let seed = 20261205
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
  const randomInteger = (max: number) => 1 + Math.floor(random() * max)

  function randomConstant(): [string, Fraction] {
    const kind = randomInteger(3)
    const first = randomInteger(50)
    const second = randomInteger(9)
    if (kind === 1) return [`${first}`, fraction(BigInt(first))]
    if (kind === 2) return [`${first}.${second}`, fraction(BigInt(first * 10 + second), 10n)]
    return [`(${first}/${second})`, fraction(BigInt(first), BigInt(second))]
  }

  const operators = {
    '+': addFractions, '-': subtractFractions, '×': multiplyFractions,
    '÷': divideFractions, '/': divideFractions,
  } as const

  function randomEquation(): { input: string; answer: Fraction } {
    for (;;) {
      const answer = fraction(
        BigInt(randomInteger(200)) * (random() < 0.5 ? -1n : 1n), BigInt(randomInteger(12)))
      let text = '□'
      let value = answer
      let usable = true
      const depth = randomInteger(4)
      for (let level = 0; level < depth && usable; level++) {
        const operator = (Object.keys(operators) as (keyof typeof operators)[])[randomInteger(5) - 1]
        const [constantText, constant] = randomConstant()
        const constantFirst = random() < 0.5
        const [left, right] = constantFirst ? [constant, value] : [value, constant]
        if ((operator === '÷' || operator === '/') && isZeroFraction(right)) { usable = false; break }
        if (operator === '×' && isZeroFraction(value)) { usable = false; break }
        // A zero value turned into a constant over zero would make the equation degenerate.
        if ((operator === '÷' || operator === '/') && constantFirst === false && isZeroFraction(constant)) usable = false
        value = operators[operator](left, right)
        text = constantFirst ? `${constantText}${operator}(${text})` : `(${text})${operator}${constantText}`
      }
      if (usable) {
        const sign = value.numerator < 0n ? '-' : ''
        const magnitude = value.numerator < 0n ? -value.numerator : value.numerator
        return { input: `${text}=(${sign}${magnitude}/${value.denominator})`, answer }
      }
    }
  }

  test('300 generated equations are solved back to the chosen value', () => {
    for (let index = 0; index < 300; index++) {
      const { input, answer } = randomEquation()
      const result = calculate(input)
      expect({ input, result: result.kind === 'answer' ? result.value : result.kind })
        .toEqual({ input, result: answer })
    }
  })
})
