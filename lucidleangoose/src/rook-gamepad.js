// A plain page may only see a standard gamepad, even on a headset. XR
// controllers usually appear only in XRSession.inputSources. In particular,
// buttons 0/1 on an xr-standard pad are trigger/grip, not the face buttons.
export function rookButtons(pad, hand = pad?.handedness ?? pad?.hand) {
  if (!pad?.buttons || pad.connected === false) return -1
  const id = pad.id ?? ''
  if (hand === 'left' || /\bleft\b/i.test(id)) return -1
  if (pad.mapping === 'standard') return pad.buttons.length >= 2 ? 0 : -1
  const touch = /\b(oculus|meta|quest)\b/i.test(id) && /\btouch\b/i.test(id)
  if (pad.mapping !== 'xr-standard' && !(touch && (hand === 'right' || /\bright\b/i.test(id)))) return -1
  return pad.buttons.length >= 6 ? 4 : -1
}

const pressed = (button) => !!button?.pressed || button?.value > 0.55
const key = (event) => {
  const id = event.code || event.key
  if (/^(Key|Gamepad|GamepadButton)?A$/i.test(id)) return 1
  if (/^(Key|Gamepad|GamepadButton)?B$/i.test(id)) return 2
  return 0
}

// Sample at the browser's input cadence even when WebGPU is still busy.
// A newly visible pad must return to neutral before it can throw anything.
export function watchRookPad(actions, win = window) {
  const doc = win.document,
    nav = win.navigator
  let owner,
    index = -1,
    identity,
    held = null,
    keys = 0,
    raf,
    blocked = false,
    status
  function describe(message, paired = false) {
    if (status !== message) actions.status((status = message), paired)
  }
  function active() {
    return (
      actions.enabled() &&
      !doc.hidden &&
      doc.hasFocus() &&
      !doc.activeElement?.matches('input,textarea,select,[contenteditable]') &&
      !doc.querySelector(
        'dialog[open],.panel:not([hidden]),#live-panel:not([hidden]),#speeds:not([hidden])',
      )
    )
  }
  function cancel(source) {
    if (owner !== source) return
    owner = undefined
    actions.cancel()
  }
  function reset() {
    cancel('pad')
    cancel('keys')
    held = null
    keys = 0
  }
  function change(source, before, now) {
    if (now & 1 && !(before & 1) && !owner && actions.begin()) owner = source
    if (!(now & 1) && before & 1 && owner === source) {
      owner = undefined
      actions.finish()
    }
    if (now & 2 && !(before & 2)) actions.ward()
  }
  function keyboard(event) {
    const mask = key(event)
    if (!mask) return
    if (
      !active() ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing
    ) {
      cancel('keys')
      keys = 0
      return
    }
    if (event.type === 'keyup' && !(keys & mask)) return
    event.preventDefault()
    if (event.repeat) return
    const next = event.type === 'keydown' ? keys | mask : keys & ~mask
    const before = keys
    keys = next
    change('keys', before, next)
  }
  function sample() {
    raf = win.requestAnimationFrame(sample)
    if (!active()) {
      reset()
      return
    }
    if (blocked || !nav.getGamepads) {
      describe(blocked ? 'Gamepad access blocked' : 'Gamepad API unavailable')
      return
    }
    let pads
    try {
      pads = nav.getGamepads()
    } catch {
      blocked = true
      cancel('pad')
      describe('Gamepad access blocked')
      return
    }
    let pad,
      offset = -1,
      other = false
    for (const candidate of pads) {
      if (!candidate || candidate.connected === false) continue
      const mapping = rookButtons(candidate)
      if (mapping < 0) {
        other = true
        continue
      }
      // Prefer Touch over an unrelated standard controller if both are paired.
      if (mapping > offset) {
        pad = candidate
        offset = mapping
      }
    }
    if (!pad) {
      cancel('pad')
      index = -1
      held = null
      describe(other ? 'No supported A/B mapping' : 'No gamepad exposed in 2D')
      return
    }
    describe(offset === 4 ? 'Touch A/B (4/5)' : 'Standard A/B (0/1)', true)
    if (index !== pad.index || identity !== pad.id) {
      cancel('pad')
      index = pad.index
      identity = pad.id
      held = null
    }
    const mask = Number(pressed(pad.buttons[offset])) + 2 * Number(pressed(pad.buttons[offset + 1]))
    if (held === null && mask) return
    const before = held
    held = mask
    change('pad', before, mask)
  }
  function disconnected(event) {
    if (event.gamepad?.index === index) {
      cancel('pad')
      held = null
    }
  }
  win.addEventListener('keydown', keyboard)
  win.addEventListener('keyup', keyboard)
  win.addEventListener('gamepaddisconnected', disconnected)
  win.addEventListener('blur', reset)
  doc.addEventListener('visibilitychange', reset)
  sample()
  return () => {
    win.cancelAnimationFrame(raf)
    win.removeEventListener('keydown', keyboard)
    win.removeEventListener('keyup', keyboard)
    win.removeEventListener('gamepaddisconnected', disconnected)
    win.removeEventListener('blur', reset)
    doc.removeEventListener('visibilitychange', reset)
    reset()
  }
}
