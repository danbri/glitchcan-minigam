// Stop while the audio thread waits for the network: the text must end, and the next text must start.
//   node geckopeach/research/lab-20261224/stop-in-gap.mjs [other src folder]
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const src = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/').href : new URL('../../src/', import.meta.url).href
const at = (f) => import(src + f)
let P = null, port = null
globalThis.sampleRate = 48000
globalThis.currentTime = 0
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port = { sent: [], postMessage(m) { this.sent.push(m) } } } }
globalThis.registerProcessor = (_, C) => (P = C)
await at('net-worklet.js')
const [{ VOICES, vowelsFor }, { NetModel, NetScore }, { Prosody }, { timedSentences }, { textToPhrases, loadLexicon }] = await Promise.all(['voices.js', 'net-voice.js', 'prosody.js', 'net-timing.js', 'g2p.js'].map(at))
const rd = (f) => readFileSync(new URL('../../data/' + f, import.meta.url))
loadLexicon(rd('cmudict.txt').toString())
const b = rd('net-voices.bin'), V = VOICES.man, M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 'man')
const t = timedSentences(new Prosody(JSON.parse(rd('prosody-man.json'))), textToPhrases('The corner shop closes at half past five.'), V, vowelsFor(JSON.parse(rd('vowels.json')), V), M.reading({}))
const node = new P({ processorOptions: { voice: V } })
const send = (data) => port.onmessage({ data })
const run = (n) => { let e = 0; for (let i = 0; i < n; i++) { const o = new Float32Array(128); node.process([], [[o]]); for (const v of o) e = Math.max(e, Math.abs(v)) } return e }
const play = (id, pieces) => { const S = new NetScore(M, t.sentences, t.total, t.gci, 48000); send({ type: 'play', id, c: S.empty(), names: S.names, total: S.total ?? S.n }); for (let i = 0, q; i < pieces && (q = S.next(50)); i++) send({ type: 'piece', id, q }) }
play(1, 1) // one piece only: the voice comes to a gap
run(2000)
send({ type: 'stop' })
run(20)
const ended = port.sent.some((m) => m.type === 'ended' && m.id === 1)
play(2, 1e9)
const peak = run(400)
console.log(ended && peak > 0.01 ? 'ok' : 'FAULT', `ended after Stop in a gap: ${ended}; the next text sounds: peak ${peak.toFixed(3)}`)
process.exit(ended && peak > 0.01 ? 0 : 1)
