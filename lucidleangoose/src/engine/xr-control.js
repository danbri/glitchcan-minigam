// The toolbar's VR control (xr-ui.js), as pure functions: what the button shows in each state, and why VR cannot
// start in this browser. Unit tests: tests/xr-control.test.js. Record: docs/xr-everywhere-20261215.md.

/**
 * Why VR cannot start in this browser, or null when it can. state: 'none' (no navigator.xr: no WebXR, or a page not
 * served over https), 'unsupported' (navigator.xr, but isSessionSupported('immersive-vr') said no), 'checking' or
 * 'yes'. The "i" panel shows it (sources-panel.js); the disabled button carries it as its title.
 */
export function xrReason(state) {
  if (state === 'none')
    return 'This browser has no WebXR (navigator.xr), so the VR button is hidden. Open this page in a headset browser such as the Quest Browser; WebXR also needs https.'
  if (state === 'unsupported')
    return 'This browser has WebXR but reports no immersive-vr headset, so VR cannot start here. Connect a headset or open this page in the headset browser.'
  return null
}

/**
 * The button: { hidden, disabled, title, label }. Hidden only with no navigator.xr. ready: a world is loaded, or a
 * page over the scene (the multiverse map, the Lucid gallery) can hand over to VR. screen: VR starts on a
 * stationary screen (the Settings choice "VR start view").
 */
export function vrButton({ state, busy = false, immersive = false, ready = true, screen = false }) {
  const title = immersive
    ? 'Exit VR'
    : state === 'unsupported'
      ? 'VR not available: ' + xrReason(state)
      : !ready
        ? 'VR: wait for the scene to load'
        : screen
          ? 'Enter VR on a stationary screen'
          : 'Enter stereo VR'
  return {
    hidden: state === 'none',
    disabled: !!busy || state === 'unsupported' || (!immersive && !ready),
    title,
    label: immersive ? 'Exit' : 'VR',
  }
}

/**
 * Comfort in stereo (world-xr.js sceneMotion): the scene moved the camera by itself (a flight, a tour's glide, a
 * follow camera). No continuous motion of the person's origin: a fade to the camera's new place once it has been
 * still for settle ms, or every snap ms while it keeps moving. Drifts under drift metres are ignored.
 * driftM: metres from the origin's last place; stillMs: since the camera last moved; sinceSnapMs: since the last fade.
 */
export const COMFORT = Object.freeze({ drift: 0.25, settle: 250, snap: 2000, steer: 300, vignette: 0.6 })
export function comfortFade({ driftM, stillMs, sinceSnapMs }, c = COMFORT) {
  if (!(driftM >= c.drift)) return false
  return stillMs >= c.settle || sinceSnapMs >= c.snap
}
