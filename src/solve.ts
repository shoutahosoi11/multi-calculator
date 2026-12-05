// Solves an equation with one unknown (□) using exact fractions.
// Each side is kept as (polynomial in □) / (polynomial in □); clearing the
// denominators gives A×□ = B, which is then checked by substituting back.
import {
  DivisionByZeroError, ONE_FRACTION, ZERO_FRACTION, addFractions, createFraction, divideFractions,
  fractionsEqual, isZeroFraction, multiplyFractions, negateFraction, subtractFractions,
  type Fraction,
} from './fraction'
import { containsBox, parseEquation, type BinaryOperator, type ExpressionNode } from './parse'

export type LinearExpression = { boxCoefficient: Fraction; constant: Fraction }

export type SolutionSteps = {
  clearedLeft: LinearExpression
  clearedRight: LinearExpression
  boxCoefficient: Fraction
  constant: Fraction
}

export type CalculationResult =
  | { kind: 'nothing' }
  | { kind: 'invalid' }
  | { kind: 'value'; value: Fraction }
  | { kind: 'truth'; holds: boolean }
  | { kind: 'answer'; value: Fraction; steps: SolutionSteps; leftValue: Fraction; rightValue: Fraction }
  | { kind: 'anyNumber' }
  | { kind: 'noAnswer' }
  | { kind: 'divisionByZero' }
  | { kind: 'unsupported' }
  | { kind: 'cannotCalculate' }

const HUNDRED = createFraction(100n)

function applyOperator(operator: BinaryOperator, left: Fraction, right: Fraction): Fraction {
  switch (operator) {
    case '+': return addFractions(left, right)
    case '-': return subtractFractions(left, right)
    case '×': return multiplyFractions(left, right)
    case '÷':
    case '/': return divideFractions(left, right)
  }
}

export function evaluateWithBox(node: ExpressionNode, boxValue: Fraction): Fraction {
  switch (node.kind) {
    case 'number': return node.value
    case 'box': return boxValue
    case 'negate': return negateFraction(evaluateWithBox(node.operand, boxValue))
    case 'percent': return divideFractions(evaluateWithBox(node.operand, boxValue), HUNDRED)
    case 'binary':
      return applyOperator(
        node.operator, evaluateWithBox(node.left, boxValue), evaluateWithBox(node.right, boxValue))
  }
}

// Coefficients by degree: [constant, □, □², ...]. Trailing zeros are removed.
type Polynomial = Fraction[]
type Rational = { numerator: Polynomial; denominator: Polynomial }

const coefficient = (polynomial: Polynomial, degree: number) => polynomial[degree] ?? ZERO_FRACTION

function trim(polynomial: Polynomial): Polynomial {
  let length = polynomial.length
  while (length > 0 && isZeroFraction(polynomial[length - 1])) length -= 1
  return polynomial.slice(0, length)
}

function addPolynomials(a: Polynomial, b: Polynomial): Polynomial {
  const length = Math.max(a.length, b.length)
  return trim(Array.from({ length }, (_, degree) =>
    addFractions(coefficient(a, degree), coefficient(b, degree))))
}

const negatePolynomial = (polynomial: Polynomial) => polynomial.map(negateFraction)

function multiplyPolynomials(a: Polynomial, b: Polynomial): Polynomial {
  if (a.length === 0 || b.length === 0) return []
  const product: Polynomial = Array(a.length + b.length - 1).fill(ZERO_FRACTION)
  a.forEach((first, i) => b.forEach((second, j) => {
    product[i + j] = addFractions(product[i + j], multiplyFractions(first, second))
  }))
  return trim(product)
}

const samePolynomial = (a: Polynomial, b: Polynomial) =>
  a.length === b.length && a.every((value, degree) => fractionsEqual(value, b[degree]))

// Keeps the denominator's leading coefficient at 1 and removes common □ factors.
function createRational(numerator: Polynomial, denominator: Polynomial): Rational {
  if (denominator.length === 0) throw new DivisionByZeroError()
  if (numerator.length === 0) return { numerator, denominator: [ONE_FRACTION] }
  let top = numerator
  let bottom = denominator
  while (isZeroFraction(top[0]) && isZeroFraction(bottom[0])) {
    top = top.slice(1)
    bottom = bottom.slice(1)
  }
  const leading = bottom[bottom.length - 1]
  const scale = (value: Fraction) => divideFractions(value, leading)
  return { numerator: top.map(scale), denominator: bottom.map(scale) }
}

function addRationals(a: Rational, b: Rational): Rational {
  if (samePolynomial(a.denominator, b.denominator))
    return createRational(addPolynomials(a.numerator, b.numerator), a.denominator)
  return createRational(
    addPolynomials(
      multiplyPolynomials(a.numerator, b.denominator),
      multiplyPolynomials(b.numerator, a.denominator)),
    multiplyPolynomials(a.denominator, b.denominator))
}

const negateRational = (a: Rational): Rational =>
  ({ numerator: negatePolynomial(a.numerator), denominator: a.denominator })

const multiplyRationals = (a: Rational, b: Rational) => createRational(
  multiplyPolynomials(a.numerator, b.numerator), multiplyPolynomials(a.denominator, b.denominator))

const divideRationals = (a: Rational, b: Rational) => createRational(
  multiplyPolynomials(a.numerator, b.denominator), multiplyPolynomials(a.denominator, b.numerator))

const constantRational = (value: Fraction): Rational =>
  ({ numerator: trim([value]), denominator: [ONE_FRACTION] })

function toRational(node: ExpressionNode): Rational {
  switch (node.kind) {
    case 'number': return constantRational(node.value)
    case 'box': return { numerator: [ZERO_FRACTION, ONE_FRACTION], denominator: [ONE_FRACTION] }
    case 'negate': return negateRational(toRational(node.operand))
    case 'percent': return divideRationals(toRational(node.operand), constantRational(HUNDRED))
    case 'binary': {
      const left = toRational(node.left)
      const right = toRational(node.right)
      switch (node.operator) {
        case '+': return addRationals(left, right)
        case '-': return addRationals(left, negateRational(right))
        case '×': return multiplyRationals(left, right)
        case '÷':
        case '/': return divideRationals(left, right)
      }
    }
  }
}

function dividesByBox(node: ExpressionNode): boolean {
  switch (node.kind) {
    case 'number':
    case 'box': return false
    case 'negate':
    case 'percent': return dividesByBox(node.operand)
    case 'binary':
      return ((node.operator === '÷' || node.operator === '/') && containsBox(node.right))
        || dividesByBox(node.left) || dividesByBox(node.right)
  }
}

const toLinear = (polynomial: Polynomial): LinearExpression =>
  ({ boxCoefficient: coefficient(polynomial, 1), constant: coefficient(polynomial, 0) })

function solveForBox(left: ExpressionNode, right: ExpressionNode): CalculationResult {
  const leftRational = toRational(left)
  const rightRational = toRational(right)
  // Cross-multiply: leftSide = rightSide has no denominators.
  const sharedDenominator = samePolynomial(leftRational.denominator, rightRational.denominator)
  const leftSide = sharedDenominator
    ? leftRational.numerator
    : multiplyPolynomials(leftRational.numerator, rightRational.denominator)
  const rightSide = sharedDenominator
    ? rightRational.numerator
    : multiplyPolynomials(rightRational.numerator, leftRational.denominator)

  const difference = addPolynomials(leftSide, negatePolynomial(rightSide))
  if (difference.length > 2) return { kind: 'unsupported' }

  let boxCoefficient = coefficient(difference, 1)
  let constant = negateFraction(coefficient(difference, 0))
  if (isZeroFraction(boxCoefficient)) {
    if (!isZeroFraction(constant)) return { kind: 'noAnswer' }
    // "Any number" would be wrong if some value makes a divisor zero.
    return { kind: dividesByBox(left) || dividesByBox(right) ? 'unsupported' : 'anyNumber' }
  }

  const value = divideFractions(constant, boxCoefficient)
  let leftValue: Fraction
  let rightValue: Fraction
  try {
    leftValue = evaluateWithBox(left, value)
    rightValue = evaluateWithBox(right, value)
  } catch (error) {
    if (error instanceof DivisionByZeroError) return { kind: 'noAnswer' }
    throw error
  }
  if (!fractionsEqual(leftValue, rightValue)) return { kind: 'cannotCalculate' }

  if (boxCoefficient.numerator < 0n) {
    boxCoefficient = negateFraction(boxCoefficient)
    constant = negateFraction(constant)
  }
  return {
    kind: 'answer',
    value,
    steps: { clearedLeft: toLinear(leftSide), clearedRight: toLinear(rightSide), boxCoefficient, constant },
    leftValue,
    rightValue,
  }
}

export function calculate(input: string): CalculationResult {
  const parsed = parseEquation(input)
  if (parsed.status === 'invalid') return { kind: 'invalid' }
  if (parsed.status === 'incomplete') return { kind: 'nothing' }
  const { left, right } = parsed
  const hasBox = containsBox(left) || (right !== null && containsBox(right))

  try {
    if (hasBox) return right === null ? { kind: 'nothing' } : solveForBox(left, right)
    const leftValue = evaluateWithBox(left, ZERO_FRACTION)
    if (right === null) return { kind: 'value', value: leftValue }
    return { kind: 'truth', holds: fractionsEqual(leftValue, evaluateWithBox(right, ZERO_FRACTION)) }
  } catch (error) {
    if (error instanceof DivisionByZeroError) return { kind: 'divisionByZero' }
    throw error
  }
}
