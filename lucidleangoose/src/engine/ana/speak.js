// Task 'speak': she says a typed text. The voice is geckopeach/geckospeach.js, loaded from this site when the task starts: no copy of it is here. The voice says
// where its lips are in the sound that is heard now; speech-mouth.js makes the signal for her face from that. Mood: from task 'face'. Record: docs/ana-speaks-20261224.md.
import { face } from './face.js'
import { LONGEST, READY, breathAt, clean, follow, moodOf, mouthOf } from './speech-mouth.js'

/** Beside the app: <site>/lucidleangoose/app/ and <site>/geckopeach/. */
const VOICE = '../../geckopeach/geckospeach.js'
export const SENTENCES = ['Hello. My name is Ana, and I live in your browser.', 'My mum put the bread in the bag by the back door.', 'Who moved the blue moon?', 'Maybe we can meet at the pub about half past seven.']
const IDLE = 'Ready to speak'

/** The pitch at the time t (s) of a score, from the times at which the vocal folds shut; 0 where they do not. */
export function hertz(closings, t) {
  if (!closings?.length || !(t >= 0)) return 0; let a = 0, b = closings.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (closings[m] <= t) a = m; else b = m - 1 }
  const long = closings[a + 1] - closings[a]; return closings[a] <= t && long > 0 && long < 0.025 && t - closings[a] < 0.03 ? 1 / long : 0
}
/** options: { say: the text at the start, keep(text): the address keeps it, load(): the class Geckospeach, for tests }. */
export async function speak(who, { say = '', keep, load = () => import(/* @vite-ignore */ new URL(VOICE, document.baseURI).href).then((m) => m.Geckospeach), ...options } = {}) {
  const body = await face(who, options), mood = body.settings.find((s) => s.id === 'expression')
  let text = clean(say) || SENTENCES[0], says = IDLE, turn = 0, context = null, voice = null, engine = null, spoken = null
  let mouth = null, brows = 0, air = 0, own = 0, before = 0
  // The files come before the first tap, so that she answers it soon. A fault here is said at the tap.
  const files = () => (engine ??= load().then(async (G) => { await G.preload(); return G }).catch((e) => { engine = null; throw e }))
  files().catch(() => {})

  /** No sound any more, and no audio thread. */
  function stop() {
    turn++; voice?.stop(); voice = null; context?.close().catch(() => {}); context = null; says = IDLE
  }
  async function start(ana) {
    stop(); text = clean(text); if (!text) { says = 'Write a text first'; return }
    const mine = turn; keep?.(text); mouth = { ...READY, jaw: ana?.face?.head.face.jaw.open ?? 0 }
    // In the tap: later the phone gives no sound.
    try { context = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 }) } catch { context = new AudioContext({ latencyHint: 'interactive' }) }
    const here = context, resumed = here.resume(); says = 'Loading the voice'
    try {
      const G = await files(); if (mine !== turn) return
      const v = await G.create({ context: here, rate: 1.3, pitch: 0.8 }); if (mine !== turn) return
      await Promise.race([resumed, new Promise((done) => setTimeout(done, 1000))]); if (mine !== turn) return
      if (here.state !== 'running') { stop(); says = 'Tap Say to hear her'; return }
      voice = v; says = 'Speaking'; spoken = v.score(text); await v.play(spoken); if (mine !== turn) return
      setTimeout(() => mine === turn && stop(), 500) // the last sound is still on its way to the loudspeaker
    } catch (e) { if (mine !== turn) return; console.error(e); stop(); says = 'The voice did not load. She cannot speak here' }
  }

  const more = {
    name: 'speak',
    /** Is the sound on, or on its way? A screen reader says nothing over it (ana-controls.js). */
    get speaking() { return !!context },
    get quiet() { return !!voice },
    /** For the muscles of the voice (voice-pose.js): at(s) as in speech-mouth.js, and the pitch that is heard now, Hz; null: no sound. */
    get voice() { if (!voice) return null; const clock = voice.heard(); return { at: (s) => voice.mouth(s, clock), hz: hertz(spoken?.closings, voice.mouth(0, clock)?.t) } },
    get mood() { return { mouth } },
    /** The mood, and the brows go up a very little with a strong syllable. */
    get expression() { const set = moodOf(body.expression, mouth), up = ([a, b]) => [a + brows, b + brows], both = (v = 0) => (Array.isArray(v) ? v : [v, v]); return brows > 0.002 ? { ...set, frontalisInner: up(both(set.frontalisInner)), frontalisOuter: up(both(set.frontalisOuter)) } : set },
    get says() { const s = body.says; return ['She fell', 'The calculation failed'].includes(s) ? s : says },
    note: 'She speaks with a man\'s voice: it is the only good voice that we have today.',
    advance(dt) {
      body.advance(dt)
      const now = performance.now() / 1000, real = Math.min(0.1, now - before), clock = voice?.heard(), known = new Map(), at = (s) => { const k = Math.round(s * 1e5); let v = known.get(k); if (v === undefined) known.set(k, (v = voice.mouth(s, clock))); return v }, m = voice && at(0); before = now // the sound keeps its own time, also when the picture is slow
      const next = m ? mouthOf(at) : context ? READY : null
      mouth = next && follow(mouth, next, real)
      brows += ((m?.strong ? 0.12 : 0) - brows) * (1 - Math.exp(-real / 0.09))
      own += ((context ? 1 : 0) - own) * (1 - Math.exp(-real / 0.3)); air = breathAt(air, m, real)
    },
    /** Her chest: in before a sentence and in a pause, out while she speaks. air: her usual breath now (actor.js). */
    breathe: (usual) => { if (own < 0.01) { air = usual; return usual } return usual + (air - usual) * own },
    awake(yes) { body.awake?.(yes); if (yes) context?.resume(); else context?.suspend() },
    close() { stop(); body.close?.() },
    actions: [{ id: 'say', label: () => (context ? 'Stop' : 'Say'), run: (ana) => { if (context) stop(); else start(ana) } }],
    settings: [
      { id: 'text', label: 'Text', main: true, write: LONGEST, get: () => text, set: (v) => { text = String(v).slice(0, LONGEST) }, enter: (ana) => start(ana) },
      { id: 'sentence', label: 'Ready sentences', choices: [['', 'Own text'], ...SENTENCES.map((s) => [s, s])], get: () => (SENTENCES.includes(text) ? text : ''), set: (v) => { if (v) { text = v; keep?.(v) } } },
      { ...mood, main: false },
    ],
  }
  return Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(body), ...Object.getOwnPropertyDescriptors(more) })
}
