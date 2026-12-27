// Task 'dance': Ana dances to sound that she hears. Ears, sense of the beat, network and body are rummage/dance-page as WebAssembly (the code of the
// practice). Layout of its state: function d_state there. Record: docs/people-body/dance.md.
import { RESTING } from '../../../docs/studies/faces/expressions.js'
import { dancingFace } from './dance-face.js'
import { dancingHands } from './dance-hands.js'
import { networks, solvers } from './files.js'
import { SOURCES, STYLES, SURPRISES, dancerSound, strip } from './sound.js'
const NB = 17, NM = 62, LINKS = 24, ACT = 228, HITS = 290, STYLE = 450, SIZE = 460

export async function dance(who, { anatomical = false } = {}) {
  const paths = anatomical ? await import('./skill-paths.js') : null
  const solver = paths ? new URL('../../../docs/studies/dance/dance-paths.wasm', import.meta.url).href : solvers.dance
  const load = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The dance did not load.'); return r.arrayBuffer() }
  const [code, net, songs] = await Promise.all([load(solver), load(paths?.policies.dance ?? networks.dance), load(solvers.tune)]), [w, m] = (await Promise.all([code, songs].map((c) => WebAssembly.instantiate(c, {})))).map((x) => x.instance.exports)
  const fetchState = () => { const at = w.d_state(); return paths ? paths.sample(w, at, SIZE) : new Float32Array(w.memory.buffer, at, SIZE).slice() } // the call can move the memory
  { const room = w.d_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)) }
  if (!w.d_learned()) throw Error('The network does not fit the body.')
  let at = 0, seed = 1, before, last, shown, owed = 0, replay = null
  const tape = [], rate = 30 / Math.sqrt(who.len)
  const fresh = () => { w.d_new(seed++); paths?.tune(w, 'dance'); before = last = shown = fetchState(); owed = 0; tape.length = 0; replay = null }
  w.d_who(0); w.d_new(seed); fresh()
  const rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.d_rest(b, k))), hands = dancingHands(rest), face = dancingFace(RESTING[who.name])
  const sound = dancerSound(w, fetchState, m) // the state now, not the one after her last step: on a slow page many blocks of sound come between two steps
  const step = () => { before = last; w.d_step(0); last = fetchState(); tape.push(last); if (tape.length > 240) tape.shift() }
  const blend = (a, b, t) => { shown = b.slice(); for (let i = LINKS; i < HITS; i++) shown[i] = a[i] + (b[i] - a[i]) * t }
  const again = () => { if (replay) sound.awake(true); fresh() }
  return {
    name: 'dance', sound,
    rest,
    get network() { return paths?.network(shown, SIZE) },
    get links() { return shown.subarray(LINKS, ACT) },
    get muscles() { return shown.subarray(ACT, ACT + NM) },
    /** Relaxed hand forms for the picture (dance-hands.js). */
    get fingers() { return hands.fingers(this.links) },
    get contacts() { return Array.from({ length: last[2] }, (_, i) => Array.from(last.subarray(HITS + 4 * i, HITS + 4 * i + 4))) },
    get fallen() { return shown[1] > 0 },
    /** The beat that she feels: place in the beat 0 to 1, beats a second, how sure. */
    get beat() { return { at: shown[4] - Math.floor(shown[4]), speed: shown[5], sure: shown[6] } },
    get signals() { return { act: this.muscles, look: this.fallen ? null : face.look, pop: 0, down: this.fallen } },
    ownHead: true, // the dance moves the head; it does not turn to the viewer
    get says() { return this.status + (paths ? ' · 84 paths · WASM' : '') },
    get status() {
      if (!last[3]) return 'The calculation failed'
      if (last[1]) return 'She fell'
      if (replay) return 'Slow replay'
      if (sound.note) return sound.note
      if (!sound.on && !this.fed) return 'Waits for sound'
      return last[6] > 0.35 ? 'Dances, ' + Math.round(60 * last[5]) + ' BPM' : last[7] > 0.12 ? 'Listens for a beat' : 'Hears silence'
    },
    /** Her face (dance-face.js): a light smile while she is sure of the beat, attention while there is sound and no beat yet. Made by hand, not learned. */
    get resting() { return face.resting },
    get mood() { return face.mood },
    advance(dt) {
      hands.settle(replay ? dt / 4 : dt, shown.subarray(STYLE, SIZE))
      const heard = (sound.on || this.fed) && !replay && !last[1], sure = heard ? Math.min(1, Math.max(0, (last[6] - 0.35) / 0.45)) : 0
      let style = ''; for (let i = 0; i < 10; i++) style += w.d_liked(i).toFixed(2) // a new phrase of the music brings a new style
      face.step(dt, { sure, loud: last[7], heard: heard && last[7] > 0.12, style })
      const now = performance.now(); sound.longest = Math.max((sound.longest ?? 0) * 0.98, at ? Math.min(1, (now - at) / 1000) : 0); at = now // a slow page makes its music further ahead
      if (replay) { replay.at += dt * rate * 0.25; const i = Math.floor(replay.at); if (i + 1 < replay.tape.length) return blend(replay.tape[i], replay.tape[i + 1], replay.at - i); replay = null; sound.awake(true) }
      sound.listen(); owed += dt * rate; let n = Math.min(4, Math.floor(owed)); owed -= Math.floor(owed); while (n-- > 0) step(); blend(before, last, owed)
    },
    push(size, [x, z]) { if (replay) return; const l = Math.hypot(x, z) || 1; w.d_push((x / l) * size, (z / l) * size) },
    again,
    close() { sound.close() },
    awake(yes) { if (!replay) sound.awake(yes) },
    strip: (canvas) => strip(canvas, sound),
    actions: [
      { id: 'play', label: () => (sound.on ? 'Stop' : 'Start sound'), on: () => sound.on, run: () => { if (replay) { replay = null; sound.awake(true) } return sound.toggle() } },
      { id: 'music', label: () => 'New music', run: () => sound.next() },
    ],
    settings: [
      { id: 'source', label: 'Sound', choices: SOURCES, get: () => sound.from, set: (v) => sound.use(v) },
      { id: 'genre', label: 'Kind of music', choices: STYLES, get: () => String(sound.style), set: (v) => { sound.style = +v } },
      { id: 'made', text: 'She learned the dance by practice, first from a designed teacher. Her face, her hand forms, her reflexes and her sense of the beat are made by hand, not learned. Known faults: her knees stay a little too bent, and in some music she needs 15 seconds or more to find the beat.' },
      { id: 'wild', label: 'Surprises', choices: SURPRISES, get: () => String(sound.wild), set: (v) => { sound.wild = +v } },
      { id: 'file', label: 'Sound file', file: 'audio/*', set: (f) => sound.load(f) },
      { id: 'tempo', label: 'Tempo of the music', range: [60, 180, 1], get: () => sound.tempo, set: (v) => sound.setTempo(v) },
      { id: 'volume', label: 'Volume', range: [0, 1, 0.01], get: () => sound.volume, set: (v) => { sound.volume = v } },
      ...['Kick', 'Snare', 'Hat', 'Tom'].map((label, k) => ({ id: 'drum' + k, label, run: () => { if (sound.from !== 'pad') { sound.use('pad'); sound.toggle().then(() => sound.drum(k)) } else sound.drum(k) } })),
      { id: 'style', label: 'New style', run: () => w.d_style(Math.floor(Math.random() * 1e9)) },
      { id: 'shove', label: 'Push her', run: (ana) => ana.shove?.(14) },
      { id: 'replay', label: 'Slow replay', run: () => { if (tape.length > 20 && !replay) { replay = { tape: tape.slice(-180), at: 0 }; sound.awake(false) } } },
      { id: 'again', label: 'Stand up again', run: again },
    ],
    /** For tests: seconds of the music (or the test band) go to the ears without a loudspeaker. */
    feed(secs) { this.fed = true; for (let t = 0; t < secs; t += 1 / rate) { const n = Math.round(48000 / rate), sides = sound.make(n), s = Float32Array.from(sides[0], (x, i) => (x + (sides[1] ?? sides[0])[i]) / 2), q = w.d_in(n); new Float32Array(w.memory.buffer, q, n).set(s); w.d_hear(n); step() } shown = last; return { truth: sound.true(0), bpm: sound.true(1), beat: last[4], speed: last[5], sure: last[6], fell: last[1] } },
  }
}
