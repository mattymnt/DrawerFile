import { useState } from 'react'

/** Campo numerico, 0 = vuoto. Tiene il testo com'è scritto: altrimenti lo 0 di "0.5" sparirebbe subito. */
export function NumberInput({ value, onChange, ...rest }: { value: number; onChange(v: number): void } & Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'>) {
  const [text, setText] = useState('')
  return <input type="number" {...rest} value={Number(text) === value ? text : value || ''} onChange={(e) => { setText(e.target.value); onChange(Math.max(0, Number(e.target.value))) }} />
}
