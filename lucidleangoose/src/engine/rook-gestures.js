// Interpret tracked hands in the reference space supplied by the XR session.
// Time is in seconds, translations in metres. No assumptions about handedness,
// the player's orientation in the world, or the display's refresh rate.
import { Quaternion, Vector3 } from 'three'
import { rookButtons } from '../rook-gamepad.js'

const unit = (n) => Math.min(1, Math.max(0, n))
const axis = new Vector3(0, 0, -1)
const tipLength = 0.215
const channels = ['selectstart', 'selectend', 'squeezestart', 'squeezeend']

// Haptics are optional. Several runtimes expose an actuator but reject
// requests in the background or as the controller goes out of range.
export function pulse(source, strength = 0.5, durationMs = 42) {
  const pad = source?.gamepad
  const actuator = pad?.hapticActuators?.[0] ?? pad?.vibrationActuator
  if (!actuator) return
  const gain = unit(strength),
    duration = Math.min(240, Math.max(1, Math.round(durationMs)))
  try {
    const done = actuator.pulse
      ? actuator.pulse(gain, duration)
      : actuator.playEffect?.('dual-rumble', {
          duration,
          strongMagnitude: gain,
          weakMagnitude: 0.5 * gain,
        })
    done?.catch?.(() => {})
  } catch {
    // Losing an optional actuator must not interrupt the XR frame.
  }
}

function track(source) {
  return {
    hand: {
      source,
      hand: source.handedness || 'none',
      held: false,
      assisted: false,
      strength: 0,
      position: new Vector3(),
      direction: new Vector3(),
      velocity: new Vector3(),
    },
    seen: false,
    valid: false,
    blocked: false,
    pressed: false,
    guard: false,
    select: false,
    tap: false,
    squeeze: false,
    began: 0,
    pull: 0,
    start: new Vector3(),
    axis: new Vector3(),
    swing: new Vector3(),
    follow: new Vector3(),
  }
}

function down(button, was) {
  return !!button.pressed || button.value > (was ? 0.36 : 0.58)
}

// A brief tap still calls a small flock. Drawing back stores power. The
// casting velocity includes the tangential motion of a short wand, so a
// deliberate wrist flick also works for a seated player.
function power(s, now) {
  return unit(
    0.34 +
      0.3 * unit((now - s.began) / 0.91) +
      0.13 * s.pull +
      0.36 * unit((s.follow.length() - 0.16) / 2.2),
  )
}

function throwFlock(s, now) {
  const { direction, position, source } = s.hand
  const speed = s.follow.length()
  const aim = direction.clone()
  if (speed > 0.08) {
    const carry = s.follow.clone().divideScalar(speed)
    // Backward motion loads the spell rather than reversing the aim.
    const weight = 0.38 * unit((speed - 0.12) / 1.65) * unit((0.65 + carry.dot(aim)) / 0.7)
    aim.lerp(carry, weight).normalize()
  }
  return {
    source,
    position: position.clone(),
    direction: aim,
    power: power(s, now),
    speed,
    assisted: s.hand.assisted,
  }
}

export function createGestures() {
  const tracks = new Map()
  const orientation = new Quaternion(),
    position = new Vector3(),
    aim = new Vector3()
  const delta = new Vector3(),
    turn = new Vector3()
  let session,
    reference,
    active = null,
    last = -Infinity
  function state(source) {
    if (!tracks.has(source)) tracks.set(source, track(source))
    return tracks.get(source)
  }
  function event(e) {
    const s = state(e.inputSource)
    if (e.type === 'selectstart') s.select = s.tap = true
    else if (e.type === 'selectend') s.select = false
    else s.squeeze = e.type === 'squeezestart'
  }
  function cancel(s) {
    if (active === s) active = null
    s.blocked = s.pressed || s.guard
    s.valid = s.tap = s.hand.held = false
    s.hand.strength = 0
    s.hand.velocity.setScalar(0)
    s.follow.setScalar(0)
    s.swing.setScalar(0)
  }
  function interrupt() {
    for (const s of tracks.values()) cancel(s)
  }
  function reset() {
    for (const channel of channels) session?.removeEventListener?.(channel, event)
    session?.removeEventListener?.('end', reset)
    session?.removeEventListener?.('visibilitychange', interrupt)
    reference?.removeEventListener?.('reset', interrupt)
    tracks.clear()
    session = reference = active = null
    last = -Infinity
  }

  function locate(frame, s, space, dt) {
    const h = s.hand,
      source = h.source
    const ray = frame.getPose(source.targetRaySpace, space)
    const grip = source.gripSpace ? frame.getPose(source.gripSpace, space) : ray
    if (!ray || !grip) return false
    position.copy(grip.transform.position)
    orientation.copy(ray.transform.orientation)
    if (!Number.isFinite(position.lengthSq()) || !(orientation.lengthSq() > 0.01)) return false
    aim.copy(axis).applyQuaternion(orientation.normalize())
    if (s.valid && dt > 0) {
      delta.subVectors(position, h.position)
      // Reacquisition and origin jumps are not throws.
      if (delta.length() > 0.065 + dt * 9) return false
      delta.divideScalar(dt)
      h.velocity.lerp(delta, 1 - Math.exp(-dt / 0.038))
      if (active === s) {
        turn.subVectors(aim, h.direction).multiplyScalar(tipLength / dt)
        delta.add(turn).clampLength(0, 6)
        s.swing.lerp(delta, 1 - Math.exp(-dt / 0.036))
        // Preserve a short follow-through across trigger release latency.
        s.follow.multiplyScalar(Math.exp(-dt / 0.095))
        if (s.swing.lengthSq() > s.follow.lengthSq() || s.swing.dot(s.follow) < 0) s.follow.copy(s.swing)
        const retraction = delta.subVectors(s.start, position).dot(s.axis)
        s.pull = Math.max(s.pull, unit((retraction - 0.025) / 0.26))
      }
    }
    h.position.copy(position)
    h.direction.copy(aim)
    s.valid = true
    return true
  }

  // Hands are live read-only samples. The release owns snapshots of its
  // vectors so a later frame cannot change a projectile already in flight.
  function sample(frame, next, space, now) {
    if (session !== next || reference !== space) {
      reset()
      session = next
      reference = space
      for (const channel of channels) session.addEventListener?.(channel, event)
      session.addEventListener?.('end', reset)
      session.addEventListener?.('visibilitychange', interrupt)
      reference?.addEventListener?.('reset', interrupt)
    }
    const dt = now - last
    const stale = Number.isFinite(last) && (dt < 0 || dt > 0.25)
    last = now
    const obscured =
      session.visibilityState === 'hidden' || session.visibilityState === 'visible-blurred'
    const hands = []
    let released = null,
      advance = false,
      ward = false
    for (const s of tracks.values()) s.seen = false
    for (const source of session.inputSources) {
      if (!source.targetRaySpace) continue
      const s = state(source),
        h = s.hand
      s.seen = true
      const buttons = source.gamepad?.buttons
      // Touch A and B live on the right XR input source. Combine with
      // trigger/grip before edge detection so one throw cannot fire twice.
      const a =
        source.handedness === 'right' && source.gamepad?.mapping === 'xr-standard'
          ? rookButtons(source.gamepad, 'right')
          : -1
      const face = a >= 0 && down(buttons[a], s.pressed)
      const pressed = face || (buttons?.[0] ? down(buttons[0], s.pressed) : s.select)
      const start = !s.pressed && (pressed || (!buttons?.[0] && s.tap))
      s.tap = false
      s.pressed = pressed
      s.guard =
        (a >= 0 && down(buttons[a + 1], s.guard)) ||
        (buttons?.[1] ? down(buttons[1], s.guard) : s.squeeze)
      if (obscured || stale || !locate(frame, s, space, dt)) {
        cancel(s)
        continue
      }
      hands.push(h)
      // A hand returning with a button down must be relaxed before rearming.
      if (s.blocked) {
        if (!pressed && !s.guard) s.blocked = false
        continue
      }
      h.held = pressed
      if (start && !active && !released) {
        active = s
        h.assisted = face
        advance = true
        s.began = now
        s.start.copy(h.position)
        s.axis.copy(h.direction)
        s.pull = 0
        s.swing.setScalar(0)
        s.follow.setScalar(0)
      }
      if (s.guard || (pressed && s !== active)) ward = true
      if (active === s && !pressed) {
        released = throwFlock(s, now)
        active = null
      }
      h.strength = s === active ? power(s, now) : 0
    }
    for (const [source, s] of tracks)
      if (!s.seen) {
        cancel(s)
        tracks.delete(source)
      }
    return { hands, active: active?.hand ?? null, released, ward, advance }
  }
  return { sample, reset }
}
