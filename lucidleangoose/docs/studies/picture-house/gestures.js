// Leave taps, one-finger scrolling and the canvas pointer stream intact.
for (const type of ['touchstart','touchmove','gesturestart','gesturechange','gestureend','wheel']) {
  document.addEventListener(type, event => {
    if (event.type === 'wheel' ? event.ctrlKey : !event.touches || event.touches.length > 1) {
      if (event.cancelable) event.preventDefault()
    }
  }, {capture:true, passive:false})
}
