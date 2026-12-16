const el = id => document.getElementById(id)
let eye = 'right', frame = 0, timer = null, paused = false
const get = async name => {
  const response = await fetch(name + '.json')
  if (!response.ok) throw Error(name + ' could not load')
  return response.json()
}
try {
  const data = await Promise.all(['film-before', 'film-after'].map(get))
  const { columns, rows } = data[0].setup.film
  const last = rows * columns - 2
  const traces = () => data.map(d => d.frames.find(f => f.eye === (eye === 'left' ? -1 : 1)))
  function select(which) {
    eye = which
    for (const id of ['left', 'right']) el(id).setAttribute('aria-pressed', String(id === eye))
    el('old').src = 'before-' + eye + '.png'
    el('new').src = 'after-' + eye + '.png'
    const pair = traces()
    let graph = '<rect id="marker" width="20" height="175" fill="#32525b"/>'
    for (let i = 0; i < rows * columns; i++) for (let j = 0; j < 2; j++) {
      const h = pair[j].trace[i].changed / 4
      graph += '<rect x="' + (20 * i + 2 + 8 * j) + '" y="' + (175 - h) +
        '" width="7" height="' + h + '" fill="' + (j ? '#68d4cd' : '#ff8769') + '"/>'
    }
    el('plot').innerHTML = graph
    show(frame)
  }
  function show(at) {
    frame = Math.min(last, Math.max(-1, at))
    const i = frame + 1, x = i % columns, y = Math.floor(i / columns)
    const pair = traces()
    for (const [j, role] of ['old', 'new'].entries()) {
      const image = el(role), f = pair[j].trace[i]
      image.style.left = -100 * x + '%'
      image.style.top = -100 * y + '%'
      el(role + 'Count').textContent = f.changed + ' px'
      el(role + 'Cost').textContent = f.draws + ' draws · ' + f.triangles + ' triangles'
    }
    const f = pair[1].trace[i]
    el('scrub').value = frame
    el('marker').setAttribute('x', i * 20)
    el('frame').textContent = frame
    el('time').textContent = Math.round(frame * 1000 / data[0].setup.hz) + ' ms'
    el('delta').textContent = pair[0].trace[i].changed
    el('now').textContent = f.changed
    el('headline').textContent = frame < 0 ? 'A quiet start' : frame === 0 ? 'Both suits at once' :
      frame === 1 ? 'The flash recedes' : frame === last ? 'One suit again' : 'Between surfaces'
    el('note').textContent = frame < 0 ? 'Both views show the same middle level of detail. Step forward once to request the close model.' :
      frame === 0 ? 'At zero progress the old renderer drew both models fully. The new one holds the original view until the first visible step.' :
      frame === 1 ? 'In the original, ' + pair[0].reverted + ' pixels returned close to their starting colour. Both versions now show the same image.' :
      frame === last ? 'The fade takes 0.35 seconds. Once the close model takes over, both renders match exactly.' :
      f.missing + ' of ' + f.common + ' pixels covered at both ends now match the background. The two surfaces still leave small gaps during the blend.'
  }
  function stop() {
    clearInterval(timer)
    timer = null
    paused = false
    el('play').textContent = 'Play at 6 fps'
  }
  function seek(at) { stop(); show(at) }
  el('play').onclick = () => {
    if (timer) {
      stop()
      paused = true
      el('play').textContent = 'Resume'
      return
    }
    if (!paused) show(-1)
    el('play').textContent = 'Pause'
    timer = setInterval(() => { show(frame + 1); if (frame === last) stop() }, 1000 / 6)
  }
  el('prev').onclick = () => seek(frame - 1)
  el('next').onclick = () => seek(frame + 1)
  el('middle').onclick = () => seek(13)
  el('start').onclick = () => seek(0)
  el('scrub').oninput = e => seek(Number(e.target.value))
  el('plot').onclick = e => {
    const r = el('plot').getBoundingClientRect()
    seek(Math.floor((e.clientX - r.left) * rows * columns / r.width) - 1)
  }
  for (const id of ['left', 'right']) el(id).onclick = () => select(id)
  select(eye)
  el('play').disabled = false
} catch (error) {
  el('headline').textContent = 'Could not load the film'
  el('note').textContent = 'Refresh this page to try again.'
  console.error(error)
}
