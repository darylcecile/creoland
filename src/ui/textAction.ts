import type { KeyboardEvent } from 'react'

export function textAction(value: string, action: () => void, blocked = false) {
  const disabled = blocked || !value.trim()
  function run() {
    if (!disabled) action()
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Safari can clear isComposing before the Enter key that confirms an IME choice.
    if (event.key !== 'Enter' || event.repeat || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    run()
  }
  return { disabled, run, onKeyDown }
}
