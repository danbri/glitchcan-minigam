import assert from 'node:assert/strict'
import test from 'node:test'
import { Speaker } from '../src/engine/speaker.js'

test('Text streams preserve split words, tags, pauses and emphasis', () => {
  const spoken = []
  const s = new Speaker()
  s.addEventListener('word', (e) => spoken.push(e.detail))
  s.append('[hap').append('py] *Bram').append('ble* the donk').append('ey! [pause:450][sad] Oh').end()
  assert.equal(s.emotion, 'happy')
  assert.equal(s.caption, 'Bramble the donkey!')
  assert.equal(s.speaking, true)
  const whole = new Speaker().say('[happy] *Bramble* the donkey! [pause:450][sad] Oh')
  assert.equal(s.backlog, whole.backlog)
  s.update(s.backlog - 0.3)
  assert.equal(s.emotion, 'happy')
  assert.ok(s.pose.jaw < 0.05)
  s.update(0.1)
  assert.equal(s.emotion, 'sad')
  assert.equal(s.caption, 'Oh')
  s.update(0.25)
  assert.equal(s.caption, '')
  assert.equal(s.speaking, false)
  assert.deepEqual(
    spoken.map((x) => x.text),
    ['Bramble', 'the', 'donkey', 'Oh'],
  )
  assert.equal(spoken[0].emphasis, true)
  assert.ok(spoken.slice(1).every((x) => !x.emphasis))
})

test('Visemes are distinct, close the jaw and settle on stop', () => {
  const say = (t) => new Speaker().say(t).update(0.13)
  assert.ok(say('ah').jaw > 0.68)
  assert.ok(say('ee').wide > 0.7)
  assert.ok(say('oo').round > 0.85)
  const p = say('m')
  assert.ok(p.jaw < 0.03 && p.press > 0.84)
  const s = new Speaker().say('Donkeys bray')
  s.update(0.2)
  s.stop()
  assert.equal(s.caption, '')
  assert.equal(s.speaking, false)
  assert.equal(s.pose.jaw, 0)
  assert.ok(new Speaker().say('[rate:2] donkeys').backlog < new Speaker().say('donkeys').backlog)
})

test('Face motion remains bounded and responds to a gaze target and gesture tags', () => {
  const s = new Speaker().look(1, 0.7).say('[blink][happy][ears] Hello [nod] friend!')
  const p = s.update(0.09)
  assert.ok(p.blink > 0.94)
  s.update(0.1)
  assert.ok(p.lookX > 0.8 && p.lookY > 0.6 && p.headTurn[1] > 9)
  assert.ok(Math.abs(p.earLeft - p.earRight) > 0.3)
  for (let i = 0; i < 240; i++) {
    if (i % 50 === 0) s.gesture('shake')
    s.update(1 / 60)
    for (const [name, v] of Object.entries(p)) {
      if (name === 'headTurn') {
        assert.ok(v.every((x) => Number.isFinite(x) && Math.abs(x) <= 32))
        continue
      }
      const signed = /^(look|ear|breath)/.test(name)
      assert.ok(v >= (signed ? -1 : 0) && v <= 1, name)
    }
  }
  assert.ok(p.smile > 0.75)
  assert.throws(() => s.update(NaN), RangeError)
})

test('A missing voice or a voice failure always leaves a working silent performance', (t) => {
  const globals = ['speechSynthesis', 'SpeechSynthesisUtterance']
  const saved = globals.map((k) => Object.getOwnPropertyDescriptor(globalThis, k))
  t.after(() =>
    globals.forEach((k, i) => {
      if (saved[i]) Object.defineProperty(globalThis, k, saved[i])
      else delete globalThis[k]
    }),
  )
  const set = (k, value) => Object.defineProperty(globalThis, k, { configurable: true, value })
  set('speechSynthesis', undefined)
  const s = new Speaker().say('Ahoy', { audio: true })
  assert.equal(s.audioStatus, 'unavailable')
  assert.ok(s.update(0.07).jaw > 0.55)
  const events = []
  let voice
  set(
    'SpeechSynthesisUtterance',
    class {
      constructor(text) {
        this.text = text
      }
    },
  )
  set('speechSynthesis', {
    speak(line) {
      voice = line
    },
    pause() {
      events.push('pause')
    },
    resume() {
      events.push('resume')
    },
    cancel() {
      events.push('cancel')
    },
  })
  s.say('[curious] I *like* apples!', { audio: true })
  assert.equal(voice.text, 'I like apples!')
  voice.onstart()
  assert.equal(s.audioStatus, 'active')
  voice.onboundary({ name: 'word', charIndex: 2 })
  const prior = structuredClone(s.update(0.14))
  s.pause()
  assert.deepEqual(s.update(0.5), prior)
  s.resume()
  const old = voice
  s.say('Another sentence', { audio: true })
  assert.deepEqual(events, ['pause', 'resume', 'cancel'])
  old.onend()
  assert.equal(s.audioStatus, 'pending')
  voice.onerror()
  assert.equal(s.audioStatus, 'failed')
  s.update(3)
  assert.equal(s.speaking, false)
  s.say('A blocked voice', { audio: true })
  s.update(4)
  assert.equal(s.audioStatus, 'failed')
  assert.equal(s.speaking, false)
  s.say('The mouth keeps moving', { audio: true })
  voice.onstart()
  s.update(0.18)
  const remaining = s.backlog
  s.mute()
  assert.equal(s.audioStatus, 'off')
  assert.equal(s.backlog, remaining)
  s.update(0.2)
  assert.ok(s.speaking && s.backlog < remaining)
  s.say('[look:left] Boo!', { audio: true }).dispose()
  assert.equal(s.speaking, false)
  assert.equal(events.at(-1), 'cancel')
})
