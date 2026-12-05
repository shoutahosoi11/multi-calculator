import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { App } from './App'

afterEach(cleanup)

const KEY_LABELS: Record<string, string> = { '-': '−' }

// Press keypad buttons one by one, the same way a finger does.
function press(keys: string) {
  for (const key of keys) {
    fireEvent.pointerDown(screen.getByRole('button', { name: KEY_LABELS[key] ?? key }))
  }
}

const resultText = () => screen.getByTestId('result').textContent
const pressButton = (name: string) => fireEvent.pointerDown(screen.getByRole('button', { name }))

describe('App', () => {
  test('shows answer, steps and check as soon as the right side is typed', () => {
    render(<App />)
    press('5+□×2=15')
    expect(resultText()).toBe('□ = 5')
    expect(screen.getByText('2□ = 10')).toBeTruthy()
    expect(screen.getByText('5 + 5 × 2 = 15')).toBeTruthy()
    expect(screen.getByText('✓ 一致')).toBeTruthy()
  })

  test('starts with a fraction and can switch to a decimal', () => {
    render(<App />)
    press('3÷4/5=□')
    expect(resultText()).toBe('□ = 15/4')
    fireEvent.click(screen.getByRole('button', { name: '小数で表示' }))
    expect(resultText()).toBe('□ = 3.75')
    fireEvent.click(screen.getByRole('button', { name: '分数で表示' }))
    expect(resultText()).toBe('□ = 15/4')
  })

  test('goes back to the automatic mode when the input changes', () => {
    render(<App />)
    press('□=1/3')
    fireEvent.click(screen.getByRole('button', { name: '小数で表示' }))
    expect(resultText()).toBe('□ = 0.3333…')
    press('+1')
    expect(resultText()).toBe('□ = 4/3')
  })

  test('a decimal in the problem gives a decimal result', () => {
    render(<App />)
    press('0.1+0.2=')
    expect(resultText()).toBe('= 0.3')
  })

  test.each([
    ['1=2=3', '式が正しくありません'],
    ['1+1=3', '成り立たない'],
    ['□+1=□+2', '答えなし'],
    ['□×□=4', '対応外の式です'],
    ['5÷0=', '0では割れません'],
    ['5+', ''],
  ])('%s shows "%s"', (keys, message) => {
    render(<App />)
    press(keys)
    expect(resultText()).toBe(message)
  })

  test('delete and clear buttons', () => {
    render(<App />)
    press('12+3')
    pressButton('← 1文字消す')
    expect(screen.getByTestId('expression').textContent).toBe('12 +')
    pressButton('全消去')
    expect(screen.getByTestId('expression').textContent).toBe('')
  })

  test('works from a physical keyboard click as well', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '7' }), { detail: 0 })
    expect(screen.getByTestId('expression').textContent).toBe('7')
  })
})
