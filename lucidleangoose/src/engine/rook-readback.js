// Some XR compositors reject WebGPU canvases as WebGL texture sources.
// Render a bounded pair of WebGPU textures and map them together, then upload
// their bytes during the next XR callback. Don't block the browser on a fence
// or let a second pair queue behind the first on a saturated mobile GPU.
export function stereoReadback(device, format, timing = null) {
  let pair = [],
    pending = false,
    ready = false,
    stale = false,
    failure,
    disposed = false

  function target(viewport, factor) {
    // A single 16:9 panel costs less than two eyes. Keep all its pixels even
    // when the browser requires CPU transfer, and align the row once here.
    const scale = viewport.panel
      ? 1
      : factor * Math.min(0.75, 704 / Math.max(viewport.width, viewport.height))
    // Align the source width to a full copy row (64 RGBA pixels = 256 bytes).
    // Projection comes from the headset, so the compositor viewport restores
    // the exact optical aspect ratio without a CPU crop or a row repack.
    const width = Math.ceil((viewport.width * scale) / 64) * 64
    const height = Math.max(1, Math.round(viewport.height * scale))
    const texture = device.createTexture({
      label: 'Lucid Goose XR eye',
      size: [width, height],
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    const buffer = device.createBuffer({
      label: 'Lucid Goose XR transfer',
      size: width * height * 4,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    return { texture, buffer, width, height }
  }
  function release() {
    for (const eye of pair) {
      eye.texture.destroy()
      eye.buffer.destroy()
    }
    pair = []
    ready = false
  }
  // Drain newly completed images even on a tick with no scene submission.
  function consume(views, viewports, present) {
    if (failure) throw failure
    if (pending || disposed || !views.length) return false
    if (stale || pair.length !== views.length || views.some((view, i) => pair[i].eye !== view.eye)) {
      release()
      stale = false
    }
    if (ready) {
      for (let i = 0; i < pair.length; i++) {
        const eye = pair[i]
        const bytes = new Uint8Array(eye.buffer.getMappedRange())
        present(eye, viewports[i], bytes)
        eye.buffer.unmap()
      }
      ready = false
      return true
    }
    return false
  }
  function render(views, viewports, draw, present, factor = 1) {
    if (present) consume(views, viewports, present)
    if (pending || disposed || !views.length || !draw) return false
    // A runtime can change viewport sizes at any time. Present the completed
    // pair scaled to the current viewports before resizing the next pair.
    if (
      pair.some(
        (eye, i) =>
          eye.w !== viewports[i].width || eye.h !== viewports[i].height || eye.factor !== factor,
      )
    )
      release()
    if (!pair.length) {
      for (const [i, view] of views.entries()) {
        const p = viewports[i]
        pair.push({ ...target(p, factor), factor, eye: view.eye, w: p.width, h: p.height })
      }
    }
    const encoder = device.createCommandEncoder()
    for (const [i, view] of views.entries()) {
      const eye = pair[i]
      draw(view, eye)
      encoder.copyTextureToBuffer(
        { texture: eye.texture },
        { buffer: eye.buffer, bytesPerRow: eye.width * 4 },
        [eye.width, eye.height],
      )
    }
    device.queue.submit([encoder.finish()])
    pending = true
    const submitted = performance.now()
    Promise.all(pair.map((eye) => eye.buffer.mapAsync(GPUMapMode.READ)))
      .then(() => {
        ready = true
        // Submit to mapped: GPU work plus the transfer, as seen by the page.
        timing?.channel('headset').readback.add(performance.now() - submitted)
      })
      .catch((error) => {
        if (!disposed) failure = error
      })
      .finally(() => {
        pending = false
      })
    return true
  }
  return {
    render,
    consume,
    get pending() {
      return pending
    },
    reset() {
      // Finish any pending map safely but never show a pre-reset pose.
      stale = true
    },
    dispose() {
      disposed = true
      release()
    },
  }
}
