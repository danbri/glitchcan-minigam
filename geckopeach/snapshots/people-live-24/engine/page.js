// What the pages of Geckospeach share: the start of the sound, messages, dials, clips.

export const $ = (id) => document.getElementById(id)
const all = (s) => Array.from(document.querySelectorAll(s))

// iOS wants the audio context made and started in the press itself, not after a load.
// Without 'playback', the ring switch of an iPhone mutes the voice (iOS 17 and later know audioSession).
export function newContext(sampleRate) {
  try { navigator.audioSession.type = 'playback' } catch {}
  let c
  try {
    c = new AudioContext({ latencyHint: 'interactive', sampleRate })
  } catch (e) {
    c = new AudioContext({ latencyHint: 'interactive' })
  }
  c.resume()
  return c
}

// One state, two texts. show() writes for the eye, in #state, which is not a live region. tell() also makes a screen reader say it (#live).
// A screen reader and our voice at the same time cannot be understood: so tell() only before the sound and after it, show() during it.
let later = 0
export function show(text) {
  clearTimeout(later)
  $('state').textContent = text
}
// `after`: 300 ms at the end of the sound, because its last part is still on its way to the loudspeaker.
export function tell(text, after = 50) {
  show(text)
  $('live').textContent = '' // so that the same text again is also said
  later = setTimeout(() => ($('live').textContent = text), after)
}
// A fault, in words, next to the text field. '' takes it away.
export function complain(text) {
  $('error').textContent = text
  if (text) $('text').setAttribute('aria-invalid', 'true')
  else $('text').removeAttribute('aria-invalid')
}

// Rate and pitch: a slider with its value in words, two buttons, one button that puts both back. `silent()`: may a screen reader speak now?
export function dials(silent) {
  const words = (k) => `${+$(k).value} times normal ${k === 'rate' ? 'speed' : 'pitch'}`
  const write = (k) => {
    $(k + '-out').textContent = (+$(k).value).toFixed(2)
    $(k).setAttribute('aria-valuetext', words(k))
  }
  const say = (text) => silent() && tell(text)
  for (const k of ['rate', 'pitch']) {
    $(k).oninput = () => write(k)
    write(k)
  }
  for (const b of all('[data-dial]')) b.onclick = () => {
    const k = b.dataset.dial
    if (b.dataset.step > 0) $(k).stepUp()
    else $(k).stepDown()
    write(k)
    say(words(k) + ($(k).value === (b.dataset.step > 0 ? $(k).max : $(k).min) ? ', the limit' : ''))
  }
  $('reset').onclick = () => {
    for (const k of ['rate', 'pitch']) {
      $(k).value = $(k).defaultValue
      write(k)
    }
    say(`${words('rate')}, ${words('pitch')}`)
  }
}

// Clips: each link <a class="clip"> to a sound file becomes a button that plays it on this page. One sound at a time: `quiet()` stops the live voice.
// The name of the button stays the same while it plays, so that a screen reader does not talk over the clip.
export function clips(quiet) {
  const audio = new Audio()
  let on = null
  const stop = () => {
    audio.pause()
    if (!on) return false
    on.classList.remove('on')
    on.removeAttribute('aria-describedby')
    on = null
    return true
  }
  const make = (a) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'clip'
    b.innerHTML = '<span><span class="hidden">Play: </span></span>'
    b.firstChild.append(a.textContent)
    b.onclick = () => {
      const same = b === on
      stop()
      quiet()
      if (same) return
      if (b.nextSibling && b.nextSibling.className === 'error') b.nextSibling.remove()
      on = b
      b.classList.add('on')
      b.setAttribute('aria-describedby', 'playing')
      audio.src = a.href
      audio.play().catch((e) => {
        if (e.name === 'AbortError') return // another press
        stop()
        const p = document.createElement('p')
        p.className = 'error'
        p.setAttribute('role', 'alert')
        b.after(p)
        p.textContent = 'This clip did not load. Check the connection and press again.'
      })
    }
    return b
  }
  audio.onended = stop
  const scan = (root) => root.querySelectorAll('a.clip').forEach((a) => a.replaceWith(make(a)))
  scan(document)
  return { stop, scan }
}

// Escape stops all sound. `stop()` returns true if there was one.
export const onEscape = (stop) => addEventListener('keydown', (e) => e.key === 'Escape' && stop() && e.preventDefault())
