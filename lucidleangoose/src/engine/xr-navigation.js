// Navigation belongs to the headset session. Don't feed a menu confirmation
// into the next scene as a cast, or repeat a button held through tracking loss.
const pressed = (b) => !!b?.pressed || b?.value > 0.55
export function tourControls() {
  let previous = null,
    direction = 0,
    next = 0,
    since = 0
  return {
    reset() {
      previous = null
      direction = 0
    },
    sample(sources, ms, menu) {
      let left, right
      for (const src of sources) {
        const pad = src.gamepad
        if (!pad || pad.connected === false) continue
        if (src.handedness === 'left') left = pad
        else right = pad
      }
      const flags =
        Number(pressed(left?.buttons[4])) |
        (Number(pressed(left?.buttons[5])) << 1) |
        (Number(pressed(right?.buttons[4])) << 2) |
        (Number(pressed(right?.buttons[5])) << 3) |
        (Number(pressed(right?.buttons[0])) << 4) |
        (Number(pressed(right?.buttons[3])) << 5)
      const edge = previous === null ? 0 : flags & ~previous
      previous = flags
      const { items, open } = menu
      if (edge & 1 || (edge & 8 && open)) {
        direction = 0
        menu.open = !open
        menu.selected = Math.max(0, menu.current)
        return open ? 'close' : 'open'
      }
      if (edge & 2) return 'mode'
      if (!open) {
        if (edge & 32) return 'recenter'
        if (edge & 20) return 'act'
        if (edge & 8) return 'back'
        return
      }
      if (edge & 20) return menu.selected === menu.current ? 'close' : 'visit'
      const axes = left?.axes ?? []
      const x = axes[2] ?? axes[0] ?? 0
      const y = axes[3] ?? axes[1] ?? 0
      const push = Math.abs(x) > Math.abs(y) ? x : y
      const dir = Math.abs(push) > (direction ? 0.34 : 0.61) ? Math.sign(push) : 0
      if (dir && (dir !== direction || ms >= next)) {
        const repeat = dir === direction
        if (!repeat) since = ms
        next = ms + (!repeat ? 385 : ms - since < 1200 ? 160 : 82)
        direction = dir
        menu.selected = (menu.selected + items.length + dir) % items.length
        return 'move'
      }
      direction = dir
    },
  }
}

// Count actual headset callbacks separately from scene work. On standalone
// hardware leave room for the compositor between expensive scene submissions.
export function xrPacing(headset, screen, hz = 72) {
  let submitted = -Infinity,
    start = null,
    frames = 0,
    ticks = 0
  let scale = 1,
    slow = 0,
    fast = 0
  const period = headset ? ((screen ? 2 : 1) * 1000) / hz : 0
  return {
    fps: 0,
    tracking: 0,
    reset() {
      submitted = -Infinity
      start = null
      frames = ticks = slow = fast = 0
    },
    tick(time) {
      if (start == null) start = time
      const elapsed = time - start
      if (elapsed >= 999) {
        this.fps = Math.round((frames * 1000) / elapsed)
        this.tracking = Math.round((ticks * 1000) / elapsed)
        ticks = frames = 0
        start = time
        if (headset && !screen) {
          slow = this.fps < hz * 0.43 ? slow + 1 : 0
          fast = this.fps >= hz * 0.82 ? fast + 1 : 0
          if (slow >= 2 && scale > 0.8) {
            scale = 0.8
            slow = fast = 0
          }
          if (fast >= 5 && scale < 1) {
            scale = 1
            slow = fast = 0
          }
        }
      }
      ticks++
      return time - submitted >= period - 1.6
    },
    submit(time) {
      submitted = time
      frames++
    },
    get scale() {
      return scale
    },
  }
}
