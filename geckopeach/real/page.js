// The behaviour of a one-minute listening test: ../real.html and ../which.html have the same ids and buttons.
// run({ code: the module code.js of the test, folder: where the clips are, key: name in sessionStorage })
import { ANSWERS } from './shared.js?v=1'

const $ = (id) => document.getElementById(id)
const all = (s) => [...document.querySelectorAll(s)]

export function run({ code: { CLIPS, KINDS, encode, lines, orderOf, tally }, folder, key: KEY }) {
  // The visit stays in this tab only, so that a reload or a change to another app does not lose the answers.
  const newVisit = () => ({ visit: crypto.getRandomValues(new Uint16Array(1))[0], answers: CLIPS.map(() => 0), at: 0, screen: 'start', device: 0, calm: false })
  let v = null
  try {
    v = JSON.parse(sessionStorage.getItem(KEY))
  } catch {}
  if (!v) v = newVisit()
  let order = orderOf(v.visit)
  function save() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(v))
    } catch {}
  }
  let since = 0 // time of the last change of the screen: the second tap of a double tap does nothing
  const early = () => performance.now() - since < 350

  // One sound element for all clips. Sound starts only in a tap: iOS wants it so.
  const sound = new Audio()
  sound.preload = 'auto'
  let heard = false // played up to the silence at the end
  let fault = false
  let wanted = false // a play was asked for and is not over
  const look = () => {
    if (v.screen !== 'test') return
    if (sound.ended || (sound.duration && sound.currentTime > sound.duration - 0.31)) heard = true
    if (sound.ended) {
      if (wanted && v.calm) say(now() ? 'Played.' : 'Played. Now give your answer.')
      wanted = false
    }
    show()
  }
  for (const e of ['timeupdate', 'pause', 'ended', 'playing', 'waiting', 'error']) sound.addEventListener(e, look)
  // For a screen reader, only while no clip sounds: two voices at the same time cannot be understood.
  let later = 0
  function say(text) {
    clearTimeout(later)
    $('live').textContent = ''
    later = setTimeout(() => ($('live').textContent = text), 300)
  }
  function hush() {
    clearTimeout(later)
    $('live').textContent = ''
    sound.pause()
    wanted = false
  }
  function start(done) {
    hush()
    wanted = true
    fault = false
    if (sound.error) sound.load()
    if (sound.readyState > 0) sound.currentTime = 0
    sound.play().then(done, (e) => {
      if (e.name === 'AbortError') return // another tap
      wanted = false
      fault = true
      done()
      say('The sound did not start. Check the connection and press Play again.')
    })
  }
  const clip = () => order[v.at]
  const now = () => v.answers[clip()]
  const load = (i) => {
    sound.src = folder + CLIPS[i].file
    sound.load()
  }

  function show() {
    const on = wanted && !sound.paused && !sound.ended && !sound.error
    $('play').classList.toggle('on', on)
    const ready = heard || now() > 0
    for (const b of all('[data-answer]')) {
      b.setAttribute('aria-disabled', String(!ready))
      b.setAttribute('aria-pressed', String(now() === +b.dataset.answer))
    }
    const hint = fault ? 'The sound did not start. Check the connection and press Play again.'
      : on ? (sound.readyState > 2 ? 'Playing.' : 'Loading.')
        : now() ? `Your answer was: ${ANSWERS[now()]}. Tap one to go on.`
          : heard ? 'What do you hear?' : 'Press Play and listen to the end.'
    if ($('hint').textContent !== hint) $('hint').textContent = hint
  }
  function go(screen, at = v.at) {
    hush()
    v.screen = screen
    v.at = at
    save()
    draw()
  }
  function draw(focus = true) {
    since = performance.now()
    for (const id of ['start', 'test', 'device', 'end']) $(id).hidden = v.screen !== id
    $('record').hidden = v.screen !== 'end' // the record holds the key
    if (v.screen === 'test') {
      $('count').textContent = `Clip ${v.at + 1} of ${order.length}`
      $('bar').value = v.at
      $('back').disabled = v.at === 0
      $('stop').disabled = v.answers.every((a) => a === 0)
      heard = false
      fault = false
      load(clip())
      show()
      const next = order[v.at + 1]
      if (next !== undefined) fetch(folder + CLIPS[next].file).catch(() => {}) // so that the browser has it
    }
    $('more').hidden = v.answers.every((a) => a > 0)
    if (v.screen === 'end') result()
    scrollTo(0, 0)
    // Without automatic sound a screen reader says the new number. With it the focus stays on the answers, so nothing speaks over the clip.
    if (focus && v.screen !== 'start' && (v.calm || v.screen !== 'test')) document.querySelector(`#${v.screen} h1`).focus({ preventScroll: true })
  }

  function result() {
    $('code').value = encode(v)
    const t = tally(v.answers)
    $('meaning').textContent = ''
    for (const x of v.answers.some((a) => a === 0) ? [{ text: 'You stopped early, so there is no result yet. The code holds the answers that you gave.' }] : lines(t)) {
      const p = document.createElement('p')
      p.textContent = x.text
      $('meaning').append(p)
    }
    $('steps').textContent = ''
    for (const k of KINDS) {
      const li = document.createElement('li')
      const got = document.createElement('span')
      got.className = 'got'
      got.textContent = `You said: ${t[k.id].answers.map((a) => ANSWERS[a]).join(', ')}.`
      li.append(k.says, got)
      $('steps').append(li)
    }
    const box = $('clips')
    box.textContent = ''
    order.forEach((i, k) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'again'
      b.textContent = `Clip ${k + 1}, "${CLIPS[i].text}", was ${KINDS.find((x) => x.id === CLIPS[i].kind).what}. You said: ${ANSWERS[v.answers[i]]}.`
      b.onclick = () => {
        load(i)
        start(() => {})
      }
      box.append(b)
    })
  }

  const begin = (calm) => () => {
    v.calm = calm
    go('test', 0)
    if (!calm) start(show)
  }
  $('begin').onclick = begin(false)
  $('calm').onclick = begin(true)
  $('play').onclick = () => {
    start(show)
    show()
  }
  for (const b of all('[data-answer]')) b.onclick = () => {
    if (early() || b.getAttribute('aria-disabled') === 'true') return
    v.answers[clip()] = +b.dataset.answer
    // After Back the test goes on with the next clip, also if it has an answer.
    if (v.at + 1 < order.length) {
      go('test', v.at + 1)
      if (!v.calm) start(show)
    } else go('device')
  }
  $('back').onclick = () => early() || go('test', v.at - 1)
  // Stop early: the code holds the answers up to here. Before the answers are shown, the listener can go on.
  $('stop').onclick = () => early() || go('device')
  $('more').onclick = () => early() || go('test', order.findIndex((i) => v.answers[i] === 0))
  for (const b of all('[data-device]')) b.onclick = () => {
    if (early()) return
    v.device = +b.dataset.device
    go('end')
  }
  $('again').onclick = () => {
    v = newVisit()
    order = orderOf(v.visit)
    go('start')
  }
  $('code').onfocus = () => $('code').select()
  $('copy').onclick = async () => {
    hush()
    let ok = false
    try {
      await navigator.clipboard.writeText($('code').value)
      ok = true
    } catch {
      $('code').focus()
      $('code').setSelectionRange(0, 99)
      try {
        ok = document.execCommand('copy')
      } catch {}
    }
    $('copy').textContent = ok ? 'Copied' : 'Copy did not work'
    say(ok ? 'Copied. Now paste it in a message.' : 'The copy did not work. The code is selected: copy it by hand.')
    setTimeout(() => ($('copy').textContent = 'Copy'), 4000)
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sound.paused) hush(), v.screen === 'test' && show()
  })

  draw(false)
}
