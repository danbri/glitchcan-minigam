import { createElement, AudioLines, PenLine, Play, Square, Volume2, VolumeX, X } from 'lucide'
import './portrait.css'

const examples = {
  'Garden gate':
    '[curious] Is that a *carrot*? [ears] [pause:350] [happy] Oh, hello! [nod] I’m Bramble.',
  'The night train':
    '[sleepy] I was fast asleep. [ears] [surprised] Then the night train went *whoosh*! [look:left] [pause:400] [curious] Did you see it?',
  'The orchard':
    '[thinking] There were three apples here. [look:down] [pause:350] [sad] Now there’s one. [look:camera] [happy] Shall we share it?',
  'The great escape':
    '[angry] Someone left the gate open! [shake] [pause:300] [curious] Was it me? [pause:500] [happy] [bounce] It was *me*!',
}
const cues = {
  Expression: ['curious', 'happy', 'angry', 'sad', 'surprised', 'thinking', 'sleepy', 'neutral'],
  Gesture: ['nod', 'shake', 'tilt', 'blink', 'ears', 'bounce', 'lookaway'],
  Gaze: ['look:left', 'look:right', 'look:up', 'look:down', 'look:camera'],
  Timing: ['pause:350', 'rate:1.2', 'rate:1'],
}
const icon = (glyph) => createElement(glyph, { 'aria-hidden': true })

export function portrait(player, report) {
  const find = (selector) => document.querySelector(selector)
  const actions = document.createElement('div')
  actions.id = 'portrait-actions'
  actions.hidden = true
  actions.innerHTML = `
    <button class="glass" id="portrait-edit" aria-haspopup="dialog" aria-controls="portrait-dialog">Write a line</button>
    <button class="glass" id="portrait-play"></button>
    <button class="glass" id="portrait-sound" aria-pressed="false"></button>`
  find('footer .title').append(actions)
  const subtitle = document.createElement('div')
  subtitle.id = 'portrait-caption'
  subtitle.hidden = true
  subtitle.setAttribute('aria-live', 'polite')
  subtitle.setAttribute('aria-atomic', 'true')
  find('#scene-footer').append(subtitle)
  const dialog = document.createElement('dialog')
  dialog.id = 'portrait-dialog'
  dialog.setAttribute('aria-labelledby', 'portrait-heading')
  dialog.innerHTML = `
    <form>
      <div class="portrait-row">
        <h2 id="portrait-heading">Bramble’s lines</h2>
        <button type="button" id="portrait-close" aria-label="Close"></button>
      </div>
      <div class="portrait-row">
        <label for="portrait-line">Dialogue</label>
        <select id="portrait-examples" aria-label="Load an example">
          <option value="">Examples</option>
        </select>
      </div>
      <textarea id="portrait-line" maxlength="2000" rows="4" placeholder="What should Bramble say?" required></textarea>
      <div class="portrait-cues">
        <select id="portrait-tags" aria-label="Insert a tag">
          <option value="">+ Tag</option>
        </select>
        <button type="button" data-cue="happy">Happy</button>
        <button type="button" data-cue="nod">Nod</button>
        <button type="button" data-cue="ears">Ears</button>
        <button type="button" data-cue="pause:350">Pause</button>
      </div>
      <p>Insert a tag at the cursor or use *asterisks* to stress a word. Pauses are in milliseconds.</p>
      <label class="portrait-row">Follow pointer<input type="checkbox" id="portrait-follow" checked></label>
      <label class="portrait-row">Browser voice<input type="checkbox" id="portrait-audio"></label>
      <p id="portrait-note"></p>
      <div class="portrait-row portrait-submit">
        <label>Rate <select id="portrait-rate">
          <option value="0.75">0.75×</option><option value="1" selected>1×</option>
          <option value="1.25">1.25×</option><option value="1.5">1.5×</option>
        </select></label>
        <button id="portrait-say" type="submit">Speak</button>
      </div>
    </form>`
  document.body.append(dialog)
  const edit = find('#portrait-edit'),
    play = find('#portrait-play'),
    sound = find('#portrait-sound')
  const line = find('#portrait-line'),
    example = find('#portrait-examples'),
    tags = find('#portrait-tags')
  const audio = find('#portrait-audio'),
    follow = find('#portrait-follow'),
    rate = find('#portrait-rate')
  const note = find('#portrait-note'),
    submit = find('#portrait-say'),
    place = find('#place')
  const close = find('#portrait-close')
  close.append(icon(X))
  edit.prepend(icon(PenLine))
  submit.prepend(icon(Play))
  find('#portrait-heading').prepend(icon(AudioLines))
  for (const name of Object.keys(examples)) example.add(new Option(name, name))
  for (const [name, items] of Object.entries(cues)) {
    const group = document.createElement('optgroup')
    group.label = name
    for (const tag of items) group.append(new Option('[' + tag + ']', tag))
    tags.append(group)
  }
  line.value = examples['Garden gate']
  line.oninput = () => {
    submit.disabled = !line.value.trim()
  }
  example.onchange = () => {
    if (!example.value) return
    line.value = examples[example.value]
    example.value = ''
    line.oninput()
  }
  function insert(tag) {
    if (!tag) return
    const start = line.selectionStart
    const prefix = start && !/\s/.test(line.value[start - 1]) ? ' ' : ''
    line.setRangeText(prefix + '[' + tag + '] ', start, start, 'end')
    line.focus()
    line.oninput()
  }
  tags.onchange = () => {
    insert(tags.value)
    tags.value = ''
  }
  for (const btn of dialog.querySelectorAll('[data-cue]')) btn.onclick = () => insert(btn.dataset.cue)

  let speaker,
    audible = false,
    tracking = true,
    speed = 1,
    text = line.value
  let playing,
    held = false,
    unavailable = false
  function action(button, glyph, label) {
    button.replaceChildren(icon(glyph))
    button.title = label
    button.setAttribute('aria-label', label)
  }
  function setAudio(value) {
    audible = value
    if (value) unavailable = false
    sound.setAttribute('aria-pressed', String(value))
    action(sound, value ? Volume2 : VolumeX, value ? 'Mute voice' : 'Play with browser voice')
  }
  function mute() {
    if (speaker && !speaker.paused) {
      held = true
      speaker.pause()
    }
  }
  function sync() {
    if (!speaker) return
    if (player.paused || player.suspended || document.hidden || dialog.open) mute()
    else if (held) {
      held = false
      speaker.resume()
    }
  }
  function update() {
    if (!speaker) return
    sync()
    if (playing !== speaker.speaking) {
      playing = speaker.speaking
      action(play, playing ? Square : Play, playing ? 'Stop line' : 'Play line')
    }
    if (audible && ['failed', 'unavailable'].includes(speaker.audioStatus)) {
      unavailable = true
      setAudio(false)
      sound.title = 'Browser voice unavailable. Try again'
    }
    const state = unavailable && playing ? 'Voice unavailable' : speaker.emotion
    if (place.textContent !== state) place.textContent = state
    if (subtitle.textContent !== speaker.caption) {
      subtitle.textContent = speaker.caption
      subtitle.hidden = !speaker.caption
    }
  }
  function speak() {
    if (!speaker) return
    if (player.paused) find('#play').click()
    held = false
    try {
      speaker.say(text, { audio: audible, rate: speed })
      if (speaker.paused) speaker.resume()
      update()
    } catch (error) {
      report(error)
    }
  }
  edit.onclick = () => {
    audio.checked = audible
    rate.value = String(speed)
    follow.checked = tracking
    note.textContent = unavailable
      ? 'Voice unavailable. Captions and facial animation still work.'
      : 'Optional speech uses your browser’s voice. Captions stay on.'
    dialog.showModal()
    sync()
  }
  close.onclick = () => dialog.close()
  dialog.onclose = sync
  dialog.onkeydown = (event) => {
    // Keep the world shortcuts out of the text editor.
    event.stopPropagation()
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit.click()
  }
  dialog.querySelector('form').onsubmit = (event) => {
    event.preventDefault()
    if (!speaker || !line.value.trim()) return
    text = line.value.trim()
    speed = Number(rate.value)
    tracking = follow.checked
    if (!tracking) speaker.look(0, 0)
    setAudio(audio.checked)
    dialog.close()
    speak()
  }
  play.onclick = () => {
    if (speaker?.speaking) {
      speaker.stop()
      update()
    } else speak()
  }
  sound.onclick = () => {
    setAudio(!audible)
    if (audible) speak()
    else speaker?.mute()
  }
  function look(event) {
    if (!speaker || !tracking || player.suspended || dialog.open || !event.isPrimary) return
    if (event.buttons && event.type === 'pointermove') return
    const rect = player.canvas.getBoundingClientRect()
    speaker.look(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (event.clientY - rect.top)) / rect.height,
    )
  }
  player.canvas.addEventListener('pointermove', look)
  player.canvas.addEventListener('pointerdown', look)
  document.addEventListener('visibilitychange', sync)
  return {
    set(next) {
      if (speaker !== next) speaker?.stop()
      speaker = next
      if (dialog.open) dialog.close()
      actions.hidden = !next
      held = false
      document.body.classList.toggle('portrait-world', !!next)
      subtitle.textContent = ''
      subtitle.hidden = true
      playing = undefined
      unavailable = false
      setAudio(false)
      update()
    },
    mute,
    update,
  }
}
