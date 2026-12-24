// details.html: the live voices that are not on the homepage, the clips, and the parts that load when a person opens them.
import { $, newContext, show, tell, complain, dials, clips, onEscape } from './page.js'

// The network voices (src/net-player.js). `old`: the voice that sings for it, and speaks when it cannot.
const NET = { woman2: { name: 'Woman 2', old: 'woman' }, man2: { name: 'Man 2', old: 'man' } }
const chosen = () => NET[$('voice').value]
const older = () => (chosen() ? chosen().old : $('voice').value)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Two engines, each loaded at the first press that needs it. A promise that fails is made again at the next press.
const contexts = {}
const engines = {}
const promises = {}
function engine(kind, rate, make) {
  const c = (contexts[kind] = contexts[kind] || newContext(rate))
  if (c.state !== 'running') c.resume()
  promises[kind] = promises[kind] || make(c).then((e) => (engines[kind] = e)).catch((e) => {
    promises[kind] = null
    throw e
  })
  return promises[kind]
}
const oldEngine = () => engine('old', undefined, async (context) => {
  const { GeckoPeach } = await import('./src/geckopeach.js')
  return GeckoPeach.create({ context, voice: older(), backend: $('backend').value })
})
let crash = null
const netEngine = () => engine('net', 48000, async (context) => {
  const { NetVoice } = await import('./src/net-player.js?v=20261224reading')
  const v = await NetVoice.create({ context, voice: $('voice').value })
  v.node.onprocessorerror = () => {
    crash = new Error('the audio thread stopped')
    engines.net = promises.net = null
    v.finish()
  }
  return v
})

let press = 0 // a new press, Stop or a change of voice cancels a press that still waits for a load
let busy = false
function quiet() {
  press++
  busy = false
  for (const k in engines) if (engines[k]) engines[k].stop()
}
const player = clips(quiet)

async function pressed(run) {
  player.stop()
  quiet()
  const mine = press
  const here = () => mine === press
  complain('')
  busy = true
  let told = 0
  const slow = setTimeout(() => {
    told = Date.now()
    tell('The voice loads.')
  }, 700)
  // After a load: false if another press came. A screen reader finishes its words first.
  const loaded = async () => {
    clearTimeout(slow)
    if (told) await wait(told + 1200 - Date.now())
    return here()
  }
  try {
    if ((await run(loaded, here)) !== false && here()) tell('Finished.', 300)
  } catch (e) {
    console.warn('Geckospeach:', e)
    if (here()) {
      show('')
      complain(`The voice cannot start now. Press again to try again. The clips on this page work without it. Reason: ${e.message.split(/:? http/)[0]}.`)
    }
  } finally {
    clearTimeout(slow)
    if (here()) busy = false
  }
}

async function say(e) {
  const score = e.score($('text').value, { rate: +$('rate').value, pitch: +$('pitch').value })
  if (!score.segments.some((s) => s.p !== '_')) {
    show('')
    complain('This voice found no English words in the text.')
    return false
  }
  const end = e.ctx.currentTime + score.duration
  await e.play(score)
  return end
}
// The older engine can report the end before the sound ends: look at the clock too.
async function sounded(e, end, here) {
  while (here() && e.ctx.currentTime < end) await wait(100)
}
async function speakOld(loaded, here, why) {
  const e = await oldEngine()
  await e.lexiconReady.catch(() => {}) // then the letter rules speak
  if (!(await loaded())) return false
  if (why) {
    tell(why)
    await wait(3500) // time to hear or read it
    if (!here()) return false
  }
  e.setVoice(older())
  e.setBackend($('backend').value)
  show(why || 'The voice speaks.')
  const end = await say(e)
  if (end === false) return false
  await sounded(e, end, here)
}
$('speak').onclick = () => {
  if (!/\S/.test($('text').value)) return complain('There is no text. Write some words in the field, then press Speak.')
  pressed(async (loaded, here) => {
    const net = chosen()
    if (!net) return speakOld(loaded, here)
    const id = $('voice').value
    try {
      crash = null
      const e = await netEngine()
      await e.lexiconReady
      await e.setVoice(id)
      if (!(await loaded())) return false
      show('The voice speaks.')
      const end = await say(e)
      if (crash) throw crash
      return end
    } catch (e) {
      if (!here()) return false
      console.warn('network voice:', e)
      return speakOld(loaded, here, `${net.name} cannot speak now (${e.message.split(/:? http/)[0]}). The older ${net.old} speaks.`)
    }
  })
}
$('sing').onclick = () => pressed(async (loaded, here) => {
  const e = await oldEngine()
  await e.lexiconReady.catch(() => {})
  if (!(await loaded())) return false
  e.setVoice(older())
  e.setBackend($('backend').value)
  show(chosen() ? `The older ${older()} sings.` : 'The voice sings.')
  const down = /^man/.test(older()) ? 12 : 0
  const tune = [['twin', 60], ['kle', 60], ['twin', 67], ['kle', 67], ['lit', 69], ['tle', 69], ['star', 67, 2], ['how', 65], ['i', 65], ['won', 64], ['der', 64], ['what', 62], ['you', 62], ['are', 60, 2]]
    .map(([lyric, midi, beats = 1]) => ({ lyric, midi: midi - down, beats }))
  const end = e.ctx.currentTime + (tune.reduce((s, n) => s + n.beats, 0) * 60) / 96
  await e.sing(tune, { bpm: 96 })
  await sounded(e, end, here)
})
function stop() {
  const clip = player.stop()
  if (!busy) return clip
  quiet()
  tell('Stopped.', 300)
  return true
}
$('stop').onclick = stop
onEscape(stop)
dials(() => !busy)
$('voice').onchange = () => {
  if (busy) stop()
  $('backend').disabled = !!chosen() // for the older voices only
}
$('backend').onchange = () => busy && stop()
const wanted = /[?&]voice=(\w+)/.exec(location.search)
if (wanted && Array.from($('voice').options).some((o) => o.value === wanted[1])) $('voice').value = wanted[1]
$('voice').onchange()

// The parts that load when a person opens them.
const when = (id, load) => $(id).addEventListener('toggle', () => load().catch((e) => {
  $(id).lastElementChild.textContent = 'This part did not load: ' + e.message
}), { once: true })
when('chart-box', async () => {
  const { mountWerChart } = await import('./wer-chart.js')
  await mountWerChart($('chart'))
})
when('best-box', async () => {
  const r = await fetch('bench/showcase/showcase.json', { cache: 'no-cache' })
  if (!r.ok) throw new Error(r.status)
  const sc = await r.json()
  const add = (tag, text, more) => {
    const e = Object.assign(document.createElement(tag), more)
    e.textContent = text
    $('sentences').append(e)
  }
  $('sentences').textContent = ''
  add('p', `Engine ${sc.engine} of ${sc.date}. Recognisers: Parakeet-TDT and Whisper small.en.`)
  for (const v of ['man', 'woman']) {
    add('h3', `The older ${v}: ${sc.voices[v].right} of ${sc.voices[v].n} sentences`)
    for (const s of sc.voices[v].sentences) add('a', s.text, { className: 'clip', href: s.src })
  }
  player.scan($('sentences'))
})

// A link to a part of this page opens the box in that part. The old addresses #best, #progress, #prosody ... are ids here.
function open() {
  const part = /^#[\w-]+$/.test(location.hash) && $(location.hash.slice(1))
  if (!part) return
  let box = /^#(best|progress|prosody)$/.test(location.hash) && part.querySelector('details')
  if (/^#(source|spectrum|bandwidth)$/.test(location.hash)) for (box = part; box.tagName !== 'DETAILS';) box = box.nextElementSibling
  if (box) box.open = true
  part.scrollIntoView()
}
addEventListener('hashchange', open)
open()
