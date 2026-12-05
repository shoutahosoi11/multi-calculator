import { describe, expect, test } from 'vitest'
import { createFraction } from './fraction'
import { calculate } from './solve'

// Published problems and answers, typed the way a user taps them on the keypad.
// Sources:
//   https://reashu.com/tamatebako-keisuu-sisokugyakusan/ (四則逆算)
//   https://paiza.jp/works/knowledge/article-at-webcab-practice-kn (WEB-CAB)
const problems: [string, bigint, bigint][] = [
  ['73-21=4×□', 13n, 1n],
  ['□×8=100-4', 12n, 1n],
  ['1000-□=250×3', 250n, 1n],
  ['□+384=219', -165n, 1n],
  ['(15+5)×4=(□+2)×10', 6n, 1n],
  ['56÷42=□÷9', 12n, 1n],
  ['24÷36=□÷9', 6n, 1n],
  ['120÷(□-5)=12', 15n, 1n],
  ['□+47.6=3825', 37774n, 10n],
  ['□-12.5=45.8', 583n, 10n],
  ['2.8+6.4+3.8=□÷5', 65n, 1n],
  ['□÷4=1.2+0.8+3.5', 22n, 1n],
  ['□×0.85=32.3', 38n, 1n],
  ['1428÷□=4.2', 340n, 1n],
  ['□×0.35=91', 260n, 1n],
  ['□×1.2=360', 300n, 1n],
  ['□÷0.25=180', 45n, 1n],
  ['36÷□=0.45', 80n, 1n],
  ['6=3.5×□', 12n, 7n],
  ['(□-6.5)×3.4=91.8', 335n, 10n],
  ['(□-0.75)×4=9', 3n, 1n],
  ['(□+24)×0.5=33', 42n, 1n],
  ['□×0.6+36=54', 30n, 1n],
  ['560×□%=84', 15n, 1n],
  ['□×45%=189', 420n, 1n],
  ['3/8-1/10=□', 11n, 40n],
  ['1/6+□=1/2', 1n, 3n],
  ['□÷4/9=36', 16n, 1n],
  ['5/6-□=1/4', 7n, 12n],
  ['1/3×□=2.4', 72n, 10n],
  ['5/6÷10/9=□', 3n, 4n],
  ['7/12+□=11/8', 19n, 24n],
  ['□×8+□×4=96', 8n, 1n],
  ['□+168=□×15', 12n, 1n],
  ['27÷□+45÷□=4.8', 15n, 1n],
  // From the user's practice material.
  ['32+□×0.4=8+□×4/5', 60n, 1n],
]

describe('published CAB-style problems', () => {
  test.each(problems)('%s', (input, numerator, denominator) => {
    expect(calculate(input)).toMatchObject({
      kind: 'answer', value: createFraction(numerator, denominator),
    })
  })
})
