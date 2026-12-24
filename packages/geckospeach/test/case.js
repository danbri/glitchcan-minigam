// The page of each test case. `geckospeach` comes from the bundler, from a CDN address or from the same origin.
import { createVoice, synthesize, voices } from '@foafos/geckospeach'
import { record, compare } from './page.js'

const TEXT = 'Hello there. She sells sea shells.'
document.body.innerHTML = '<button>Speak</button>'
window.errors = []
document.querySelector('button').onclick = async () => {
  const out = []
  try {
    const q = new URLSearchParams(location.search)
    const made = createVoice({ workletUrl: q.get('worklet') || undefined })
    const v = await made
    out.push({ state: v.context.state, rate: v.context.sampleRate })
    for (const { id, rate, pitch } of voices) {
      await v.setVoice(id)
      if (v.rate !== rate || v.pitch !== pitch) throw new Error(`start values of ${id}: ${v.rate} ${v.pitch}`)
      const y = await record(v.context, v.output, () => v.speak(TEXT))
      out.push({ id, gaps: v.gaps, ...compare(y, (await synthesize(TEXT, { voice: id })).samples, 1.12) })
    }
    if (q.has('stop')) {
      const t = performance.now()
      setTimeout(() => v.stop(), 600)
      await v.speak('This is a long sentence that must stop before its end, and nothing after it is heard.')
      out.push({ stopped: performance.now() - t })
      const second = await createVoice({ context: v.context, voice: 'woman2', rate: 1.4 })
      await second.speak('One more.')
      if (second.rate !== 1.4 || second.pitch !== 1) throw new Error('rate from the caller')
      await second.setVoice('man3')
      if (second.rate !== 1.4 || second.pitch !== 0.8) throw new Error('the rate of the caller stays, the pitch follows the voice')
      second.rate = undefined
      if (second.rate !== 1.3) throw new Error('undefined gives the start value')
      out.push({ second: second.voice })
    }
    await v.close()
    out.push({ closed: v.context.state })
    await v.close()
    if ((await v.speak(TEXT).catch((e) => e.message)) !== 'geckospeach: this voice is closed') throw new Error('speak() after close()')
  } catch (e) {
    out.push({ error: String(e && e.stack) })
  }
  window.result = out
}
