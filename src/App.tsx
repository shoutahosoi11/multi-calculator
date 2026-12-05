import { useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import './App.css'
import { formatExpressionText } from './format-expression'
import { formatNumber, type DisplayMode } from './format-number'
import { applyKey, chooseDefaultDisplayMode, type CalculatorKey } from './input'
import { calculate, type CalculationResult } from './solve'

type KeyKind = 'digit' | 'operator' | 'box' | 'equals'
type KeyDefinition = { key: CalculatorKey; label?: string; kind: KeyKind; wide?: boolean }

const digit = (key: CalculatorKey): KeyDefinition => ({ key, kind: 'digit' })
const operator = (key: CalculatorKey, label?: string): KeyDefinition => ({ key, label, kind: 'operator' })

const KEYPAD: KeyDefinition[] = [
  digit('7'), digit('8'), digit('9'), operator('÷'),
  digit('4'), digit('5'), digit('6'), operator('×'),
  digit('1'), digit('2'), digit('3'), operator('-', '−'),
  digit('0'), operator('.'), { key: '□', kind: 'box' }, operator('+'),
  operator('('), operator(')'), operator('/'), operator('%'),
  { key: 'backspace', label: '← 1文字消す', kind: 'digit', wide: true },
  { key: '=', kind: 'equals', wide: true },
]

const MESSAGES: Partial<Record<CalculationResult['kind'], string>> = {
  invalid: '式が正しくありません',
  anyNumber: '□はどんな数でも成り立つ',
  noAnswer: '答えなし',
  divisionByZero: '0では割れません',
  unsupported: '対応外の式です',
  cannotCalculate: '計算できません',
}

// Act on touch-down, not on release. onClick only handles keyboard activation.
function pressHandlers(action: () => void) {
  return {
    onPointerDown: (event: PointerEvent) => { event.preventDefault(); action() },
    onClick: (event: MouseEvent) => { if (event.detail === 0) action() },
  }
}

function resultContent(result: CalculationResult, mode: DisplayMode): ReactNode {
  if (result.kind === 'answer') return <>□ = <strong>{formatNumber(result.value, mode)}</strong></>
  if (result.kind === 'value') return <>= <strong>{formatNumber(result.value, mode)}</strong></>
  if (result.kind === 'truth') return result.holds ? '成り立つ' : '成り立たない'
  return MESSAGES[result.kind] ?? ''
}

export function App() {
  const [input, setInput] = useState('')
  const [chosenMode, setChosenMode] = useState<DisplayMode | null>(null)
  const mode = chosenMode ?? chooseDefaultDisplayMode(input)
  const result = calculate(input)

  const pressKey = (key: CalculatorKey) => {
    setInput((current) => applyKey(current, key))
    setChosenMode(null)
  }

  const expression = formatExpressionText(input)
  const sizeClass = expression.length > 34 ? 'tiny' : expression.length > 20 ? 'small' : ''
  const canSwitch = result.kind === 'answer' || result.kind === 'value'

  return (
    <main className="calculator">
      <div className="expression-frame">
        <div className={`expression ${sizeClass}`} data-testid="expression">{expression}</div>
        <button type="button" className="clear-button" {...pressHandlers(() => pressKey('clear'))}>
          全消去
        </button>
      </div>

      <div className="result-row">
        {canSwitch && (
          <button
            type="button" className="mode-switch"
            onClick={() => setChosenMode(mode === 'fraction' ? 'decimal' : 'fraction')}
          >
            {mode === 'fraction' ? '小数で表示' : '分数で表示'}
          </button>
        )}
        <output className="result" data-testid="result">{resultContent(result, mode)}</output>
      </div>

      <div className="keypad">
        {KEYPAD.map(({ key, label, kind, wide }) => (
          <button
            key={key} type="button" className={`key ${kind}${wide ? ' wide' : ''}`}
            {...pressHandlers(() => pressKey(key))}
          >
            {label ?? key}
          </button>
        ))}
      </div>
    </main>
  )
}
