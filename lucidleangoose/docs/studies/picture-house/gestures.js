// Leave taps, one-finger scrolling and the canvas pointer stream intact.
for (const type of ['touchstart','touchmove','gesturestart','gesturechange','gestureend','wheel']) {
  document.addEventListener(type, event => {
    if (event.type === 'wheel' ? event.ctrlKey : !event.touches || event.touches.length > 1) {
      if (event.cancelable) event.preventDefault()
    }
  }, {capture:true, passive:false})
}

// Keep the native button click, including keyboard and assistive activation.
// Handle labels and SVG icons inside controls, including those added later.
for (const type of ['selectstart','contextmenu','dragstart']) {
  document.addEventListener(type, event => {
    const target = event.target
    if (target.isContentEditable || target.closest?.('input, textarea, select, a[href]')) return
    if (target.closest?.('button, [role="button"], canvas')) event.preventDefault()
  }, {capture:true})
}
