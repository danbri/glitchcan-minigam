// The graph and camera consume PointerEvents. Intercept page gestures at
// touchstart, before WebKit hands a two-finger gesture to the browser.
if (navigator.maxTouchPoints || matchMedia('(any-pointer: coarse)').matches) {
  const cancel = (event) => {
    if (event.cancelable) event.preventDefault()
    event.stopPropagation()
  }
  const options = { capture: true, passive: false }
  for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
    window.addEventListener(type, cancel, options)
  for (const type of ['touchstart', 'touchmove'])
    window.addEventListener(
      type,
      (event) => {
        if (
          event.touches.length > 1 ||
          (event.type === 'touchmove' &&
            event.target.closest?.('canvas, .ne-board, [data-scrub], [data-literal]'))
        )
          cancel(event)
      },
      options,
    )
  // If a browser still magnifies the visual viewport (including a page
  // restored already zoomed), keep the fixed UI and top-layer dialog inside it.
  const viewport = window.visualViewport
  if (viewport) {
    const root = document.documentElement
    const fit = () => {
      const scale = viewport.scale
      const zoomed = Number.isFinite(scale) && scale > 1.01
      root.classList.toggle('page-magnified', zoomed)
      if (!zoomed) return
      const style = root.style
      style.setProperty('--visible-width', Math.floor(viewport.width * scale) + 'px')
      style.setProperty('--visible-height', Math.floor(viewport.height * scale) + 'px')
      style.setProperty(
        '--visible-transform',
        'translate(' + viewport.offsetLeft + 'px,' + viewport.offsetTop + 'px) scale(' + 1 / scale + ')',
      )
    }
    for (const type of ['resize', 'scroll']) viewport.addEventListener(type, fit)
    window.addEventListener('pageshow', fit)
    fit()
  }
  window.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey && event.cancelable) event.preventDefault()
    },
    options,
  )
}
