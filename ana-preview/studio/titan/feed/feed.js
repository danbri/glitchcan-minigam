// The standalone comms viewer and the in-world visor share one cast and GPU rig.
const AU = { ctx: null }
document.querySelector('#viewer').appendChild(headPanel())
;(async () => {
  const query = new URLSearchParams(location.search)
  const speaker = document.querySelector('#speaker'),
    line = document.querySelector('#line')
  const play = document.querySelector('#play'),
    next = document.querySelector('#next')
  const quote = document.querySelector('#quote'),
    status = document.querySelector('#activity')
  const audio = new Audio()
  const lines = await (await fetch('lines.json')).json()
  const keys = Object.keys(lines)
  const speakers = Object.keys(HEAD_CAST)
  for (const key of speakers) speaker.add(new Option(HEAD_CAST[key].name, key))
  const initial = keys.includes(query.get('line')) ? query.get('line') : 'mags-3'
  let deviceReady = false
  async function setup() {
    try {
      const adapter = await navigator.gpu?.requestAdapter()
      if (!adapter) throw new Error('No WebGPU adapter')
      HEADS.device = await adapter.requestDevice()
      HEADS.device.lost.then(() => {
        HEADS.fail = true
        status.textContent = 'Audio only'
      })
      deviceReady = true
      status.textContent = ''
    } catch {
      status.textContent = 'Audio only'
    }
  }
  const device = setup()
  let loadToken = 0
  async function tune(key) {
    const token = ++loadToken
    audio.pause()
    speaker.value = key.split('-')[0]
    line.replaceChildren()
    const options = keys.filter((k) => k.startsWith(speaker.value + '-'))
    options.forEach((k, i) => line.add(new Option(i + 1 + ' of ' + options.length, k)))
    line.value = key
    const { dir, line: text, mood } = lines[key]
    quote.textContent = text
    audio.src = '../audio/' + dir + '/' + key + '.mp3'
    play.textContent = 'Play line'
    play.disabled = next.disabled = false
    const q = new URLSearchParams({ line: key })
    const requestedMood = query.get('mood')
    if (Object.hasOwn(HEAD_MOODS, requestedMood)) q.set('mood', requestedMood)
    history.replaceState(null, '', '?' + q)
    await device
    if (!deviceReady || token !== loadToken) return
    const who = speaker.value
    status.textContent = 'Tuning in…'
    try {
      await headAvatar(who)
      if (token !== loadToken) return
      headSay(audio.src, audio, { text, mood: q.get('mood') || mood })
      status.textContent = ''
    } catch {
      if (token === loadToken) {
        headHide()
        status.textContent = 'Audio only'
      }
    }
  }
  speaker.onchange = () => tune(keys.find((k) => k.startsWith(speaker.value + '-')))
  line.onchange = () => tune(line.value)
  next.onclick = () => tune(keys[(keys.indexOf(line.value) + 1) % keys.length])
  play.onclick = async () => {
    if (!audio.paused) {
      audio.pause()
      return
    }
    try {
      await audio.play()
    } catch {
      status.textContent = 'Recording unavailable'
    }
  }
  audio.onplaying = () => {
    play.textContent = 'Pause'
  }
  audio.onpause = () => {
    play.textContent = audio.ended ? 'Replay' : audio.currentTime ? 'Resume' : 'Play line'
  }
  audio.onended = () => {
    play.textContent = 'Replay'
  }
  document.addEventListener('visibilitychange', () => {
    HEADS.paused = document.hidden
    if (document.hidden) audio.pause()
  })
  window.addEventListener('pagehide', () => audio.pause())
  window.__feed = {
    HEADS,
    audio,
    get clip() {
      return audio.src
    },
    done: () => audio.ended,
  }
  await tune(initial)
})().catch(() => {
  document.querySelector('#activity').textContent = 'Could not load the cast'
})
