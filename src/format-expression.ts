// "-" is a negative sign at these places, otherwise it is subtraction.
const BEFORE_NEGATIVE_SIGN = ['', '(', '×', '÷', '/', '=', '-', '+']

// Shows the typed text with spaces around operators, the way the problem is printed.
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
