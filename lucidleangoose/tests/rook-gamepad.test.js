import test from 'node:test'
import assert from 'node:assert/strict'
import { rookButtons, watchRookPad } from '../src/rook-gamepad.js'

function pad(index = 0, mapping = 'standard', id = 'Adaptive controller') {
  return {
    index,
    id,
    mapping,
    connected: true,
    buttons: Array.from({ length: 6 }, () => ({ pressed: false })),
  }
}
function setup(pads = [pad()]) {
  let frame,
    enabled = true,
    dialog = false,
    focused = true
  const win = new EventTarget()
  win.document = Object.assign(new EventTarget(), {
    hasFocus: () => focused,
    querySelector: () => dialog,
  })
  win.navigator = { getGamepads: () => pads }
  win.requestAnimationFrame = (fn) => {
    frame = fn
    return 123
  }
  win.cancelAnimationFrame = (id) => {
    assert.equal(id, 123)
    frame = null
  }
  const log = []
  let status
  const dispose = watchRookPad(
    {
      enabled: () => enabled,
      status: (text) => (status = text),
      begin: () => {
        log.push('begin')
        return true
      },
      finish: () => log.push('throw'),
      ward: () => log.push('ward'),
      cancel: () => log.push('cancel'),
    },
    win,
  )
  return {
    win,
    log,
    pads,
    dispose,
    status: () => status,
    step: () => frame?.(),
    dialog: (value) => (dialog = value),
    enable: (value) => (enabled = value),
    focus: (value) => (focused = value),
    key(type, code, fields = {}) {
      return win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, ...fields }))
    },
  }
}
test('Recognize standard pads and Touch, leaving trigger/grip and unsupported mappings alone', () => {
  assert.equal(rookButtons(null), -1)
  assert.equal(rookButtons(pad()), 0)
  assert.equal(rookButtons(pad(0, '', 'USB joystick')), -1)
  assert.equal(rookButtons(pad(0, '', 'Oculus Touch (Right)')), 4)
  assert.equal(rookButtons(pad(0, 'xr-standard', 'Meta Quest Touch Plus (Left)')), -1)
  assert.equal(rookButtons(pad(1, 'xr-standard', ''), 'right'), 4)
  assert.equal(rookButtons(pad(1, 'xr-standard', ''), 'left'), -1)
  const missing = pad(0, 'xr-standard')
  missing.buttons.length = 4
  assert.equal(rookButtons(missing), -1)
})
test('Prefer right-hand Touch and cast once with B independent of A', () => {
  const right = pad(2, 'xr-standard', 'Oculus Touch (Right)')
  const s = setup([pad(), null, right])
  assert.match(s.status(), /Touch/)
  s.pads[0].buttons[0].pressed = true
  right.buttons[0].pressed = right.buttons[1].pressed = true
  s.step()
  assert.deepEqual(s.log, [])
  right.buttons[4].pressed = true
  s.step()
  right.buttons[5].pressed = true
  s.step()
  s.step()
  right.buttons[4].pressed = false
  s.step()
  s.step()
  assert.deepEqual(s.log, ['begin', 'ward', 'throw'])
  s.dispose()
})
test('A held before focus, on reconnection and during UI or XR cannot trigger a throw', () => {
  const device = pad()
  const a = device.buttons[0]
  a.pressed = true
  const s = setup([device])
  const release = () => {
    a.pressed = false
    s.step()
  }
  const start = () => {
    a.pressed = true
    s.step()
  }
  release()
  assert.deepEqual(s.log, [])
  for (const covered of [
    (v) => s.focus(!v),
    s.dialog,
    (v) => s.enable(!v),
    (v) => (s.win.document.hidden = v),
    (v) => (device.connected = !v),
  ]) {
    start()
    covered(true)
    s.step()
    covered(false)
    s.step()
    release()
    assert.deepEqual(s.log.splice(0), ['begin', 'cancel'])
  }
  start()
  s.win.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: device }))
  release()
  assert.deepEqual(s.log, ['begin', 'cancel'])
  start()
  s.dispose()
  release()
  assert.deepEqual(s.log, ['begin', 'cancel', 'begin', 'cancel'])
})
test('Physical keys are scoped to gameplay. A second source cannot release a cast', () => {
  const s = setup()
  assert.ok(s.key('keydown', 'KeyA', { ctrlKey: true }))
  s.win.document.activeElement = { matches: () => true }
  assert.ok(s.key('keydown', 'KeyB'))
  s.win.document.activeElement = null
  assert.equal(s.key('keydown', 'KeyA'), false)
  s.key('keydown', 'KeyA', { repeat: true })
  s.pads[0].buttons[0].pressed = true
  s.step()
  s.pads[0].buttons[0].pressed = false
  s.step()
  s.key('keydown', 'GamepadB')
  s.key('keyup', 'GamepadB')
  assert.deepEqual(s.log, ['begin', 'ward'])
  s.key('keyup', 'KeyA')
  s.key('keydown', 'KeyA')
  s.win.dispatchEvent(new Event('blur'))
  s.key('keyup', 'KeyA')
  s.dispose()
  s.key('keydown', 'KeyB')
  assert.deepEqual(s.log, ['begin', 'ward', 'throw', 'begin', 'cancel'])
})
test('Access denial cancels charging and does not break keyboard fallback', () => {
  const s = setup()
  s.pads[0].buttons[0].pressed = true
  s.step()
  s.win.navigator.getGamepads = () => {
    throw Error('denied')
  }
  s.step()
  assert.match(s.status(), /blocked/)
  s.key('keydown', 'KeyA')
  s.key('keyup', 'KeyA')
  s.dispose()
  assert.deepEqual(s.log, ['begin', 'cancel', 'begin', 'throw'])
})
