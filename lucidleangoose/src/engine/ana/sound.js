// Sound for a dancer: music composed in code while it plays (tune.wasm, rummage/tune-page, docs/people-body/dance-music.md), the test band of the practice, the
// microphone, a file or drums. The ears (WebAssembly, rummage/dance-page) get each sound at the moment when the person
// can hear it. Nothing is stored or sent. Method: docs/people-body/dance.md. The caller gives the exports of dance.wasm and of tune.wasm.
import tapURL from '../../../docs/studies/dance/tap.js?url&no-inline'

const FAMILIES = [0, 6, 3, 1, 4, 7, 2, 5, 9, 10, 8, 11, 12]
/** Styles of the music: the numbers of STYLES in rummage/src/d3/book.rs. -1: another style for each song. */
export const STYLES = [['-1', 'All'], ['0', 'House'], ['1', 'Funk'], ['2', 'Disco'], ['3', 'Dembow'], ['4', 'Hip-hop'], ['5', 'Twelve-eight'], ['6', 'Drum and bass']]
export const SURPRISES = [['0', 'None'], ['0.2', 'Some'], ['0.7', 'Many']]
export const SOURCES = [['tune', 'Music'], ['band', 'Test band'], ['mic', 'Microphone'], ['file', 'Sound file'], ['pad', 'Drums']]

export function dancerSound(w, state, m) {
  let ctx, tap, gain, on = false, busy = false, blocks = [], source, stream, song, made = 0, truth = [], music = 1, style = -1, wild = 0.2, late = 0, lag = 0, speaker = 0, volume = 0.6
  const drums = [], first = Math.floor(Math.random() * 1e6)
  const ahead = new Set() // blocks that wait or play
  let songs = 0, asked = null // the tempo of the slider, for this song only
  /** The two sources that are made here have the same truth: beats so far, beats a minute, -, it plays. */
  const ours = () => s.from === 'tune' || s.from === 'band', truly = (k) => (s.from === 'tune' ? m.t_truth(k) : w.b_truth(k))
  const s = {
    from: 'tune', note: '', tempo: 112, history: [],
    get on() { return on }, get delay() { return lag + late }, get truth() { return truth }, get now() { return on ? audible() : (s.history.at(-1)?.[0] ?? 0) },
    async toggle() { return on ? s.stop() : start() },
    stop() {
      on = false
      try { source?.stop?.() } catch { /* it did not start */ }
      source?.disconnect(); source = null; for (const b of ahead) { b.stop(); b.disconnect() } ahead.clear(); stream?.getTracks().forEach((t) => t.stop()); stream = null; blocks = []; truth = []; made = 0; s.note = ''
      if (ctx?.state === 'running') ctx.suspend()
    },
    close() { s.stop(); ctx?.close(); ctx = null },
    use(name) { s.stop(); s.from = name },
    set volume(v) { volume = v; if (ctx) loud() },
    get volume() { return volume },
    setTempo(v) { s.tempo = v; if (s.from === 'tune') { asked = v; m.t_set(0, v) } else w.b_set(0, v) },
    get style() { return style },
    set style(v) { style = v; asked = null; if (s.from !== 'tune') s.use('tune'); if (on) m.t_go(style); else s.tune() },
    get wild() { return wild },
    set wild(v) { wild = v; m.t_set(2, v) },
    /** A new song. While music plays, it comes at the next bar. */
    next() { if (s.from === 'band') return s.band(true); asked = null; if (s.from !== 'tune') s.use('tune'); if (on) m.t_go(style); else s.tune() },
    tune() { s.song = s.wanted ?? first + songs++; s.tempo = Math.round(m.t_new(ctx?.sampleRate ?? 48000, style, s.song)); m.t_set(2, wild); if (asked) s.setTempo(asked) },
    /** The number of the song that the last start made: rummage/tune-page/heard.cjs makes the same music again. */
    song: first, wanted: null, // wanted: the number for the next start, for tests
    true: truly,
    /** n samples for each side, from the source that plays. */
    make(n) { if (s.from !== 'tune') { const p = w.b_play(n); return [new Float32Array(w.memory.buffer, p, n)] } const p = m.t_play(n); return [new Float32Array(m.memory.buffer, p, n), new Float32Array(m.memory.buffer, p + 4 * n, n)] },
    /** Another piece of music, or the same with a new sample rate. */
    band(next) { if (next) music++; const bpm = w.b_new(ctx?.sampleRate ?? 48000, FAMILIES[music % FAMILIES.length], 700 + music); if (next || s.tempo == null) s.tempo = Math.round(bpm); w.b_set(0, s.tempo) },
    async load(file) { s.stop(); s.from = 'file'; s.note = 'Reading the file'; try { await audio(); song = await ctx.decodeAudioData(await file.arrayBuffer()); ctx.suspend(); s.note = '' } catch { song = null; s.note = 'This browser cannot read this file' } },
    drum(k) {
      if (!on) return
      if (!drums[k]) { const n = Math.floor(ctx.sampleRate * 0.4), p = w.b_drum(ctx.sampleRate, k, n); (drums[k] = ctx.createBuffer(1, n, ctx.sampleRate)).copyToChannel(new Float32Array(w.memory.buffer, p, n), 0) }
      play(drums[k])
    },
    /** Give the ears all sound that can be heard now. Call it once for each picture. */
    listen() {
      if (!on) return
      schedule()
      const a = audible(), room = 1 / 60, rate = ctx.sampleRate; let end = 0
      while (blocks.length && blocks[0].at + blocks[0].sound.length / rate <= a + room) { const { at, sound } = blocks.shift(), p = w.d_in(sound.length); new Float32Array(w.memory.buffer, p, sound.length).set(sound); w.d_hear(sound.length); end = at + sound.length / rate; keep(end) }
      if (end) { lag += (Math.max(-0.02, a + room - end) - lag) * 0.03; w.d_late(lag + late) }
    },
    /** The page is hidden: no sound. true: go on. */
    awake(yes) { if (!on) return; if (!yes) { if (s.from === 'mic') s.stop(); else ctx.suspend() } else ctx.resume() },
  }
  /** The time (audio clock) of the sound that leaves the loudspeaker now. */
  function audible() {
    if (!ctx) return 0
    if (s.from === 'mic') return ctx.currentTime
    const t = ctx.getOutputTimestamp?.(); let a = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0)
    if (t && t.contextTime > 0 && t.performanceTime > 0) { const b = t.contextTime + (performance.now() - t.performanceTime) / 1000; if (Math.abs(b - ctx.currentTime) < 0.6) a = Math.min(b, ctx.currentTime) }
    speaker += (ctx.currentTime - a - speaker) * 0.05; return a
  }
  async function audio() {
    if (ctx) return ctx.resume()
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); await Promise.race([ctx.resume(), new Promise((f) => setTimeout(f, 500))]); await ctx.audioWorklet.addModule(tapURL)
    tap = new AudioWorkletNode(ctx, 'tap', { outputChannelCount: [2] }); gain = ctx.createGain(); tap.connect(gain).connect(ctx.destination); tap.port.onmessage = (e) => { if (on && !ours()) blocks.push(e.data) }; w.d_ears(ctx.sampleRate); loud()
  }
  // the music is already near full level, so its gain stays under 1
  const loud = () => gain?.gain.setTargetAtTime(s.from === 'mic' ? 0 : s.from === 'tune' ? volume : volume * volume * 1.6, ctx.currentTime, 0.02)
  function play(buffer, at) { const b = ctx.createBufferSource(); b.buffer = buffer; b.connect(tap); b.start(at); ahead.add(b); b.onended = () => { b.disconnect(); ahead.delete(b) } }
  function schedule() {
    if (!ours()) return
    const was = made; made = Math.max(made, Math.ceil((ctx.currentTime + 0.05) * ctx.sampleRate) / ctx.sampleRate) // blocks start on whole samples, or their joints can click
    if (was && made - was > 1e-4) blocks.push({ at: was, sound: new Float32Array(Math.min(2, made - was) * ctx.sampleRate) }) // a gap that she hears too
    // The music goes 1.2 s ahead, so a page that stops for a second leaves no gap. It gets there a few blocks at a time, so that the start does not hold up the picture;
    // a page that draws slowly gets what it needs at once.
    const slow = Math.min(2, Math.max(0.45, 2 * (s.longest ?? 0))), far = s.from === 'tune' ? Math.max(1.2, slow) : slow
    for (let more = 4; made < ctx.currentTime + (more > 0 ? far : Math.max(0.7, slow)); more--) {
      const n = 2048, t = { at: made, beat: truly(0), bps: truly(1) / 60, on: truly(3), to: 0 }, sides = s.make(n), b = ctx.createBuffer(sides.length, n, ctx.sampleRate)
      // Her ears get the same samples at the time when they are heard. The tap would give them later, by a time that changes when the page is busy, and her beat would follow that change.
      const one = Float32Array.from(sides[0], (x, i) => (x + (sides[1] ?? sides[0])[i]) / 2)
      for (let i = 0; i < n; i += 512) blocks.push({ at: made + i / ctx.sampleRate, sound: one.subarray(i, i + 512) })
      sides.forEach((x, c) => b.copyToChannel(x, c)); play(b, made); t.to = t.beat + (t.bps * n) / ctx.sampleRate; truth.push(t); made += n / ctx.sampleRate
    }
    s.tempo = Math.round(truly(1)) // a new song or a surprise can change it
    if (truth.length > 200) truth.splice(0, 100)
  }
  async function start() {
    if (busy) return
    busy = true; s.note = ''
    try {
      await audio(); w.d_ears(ctx.sampleRate); s.history.length = 0; late = 0
      if (s.from === 'mic') {
        if (!navigator.mediaDevices?.getUserMedia) throw Error('This browser gives no microphone')
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).catch((e) => { throw Error(e.name === 'NotAllowedError' ? 'The browser did not allow the microphone' : 'No microphone was found') })
        late = (stream.getAudioTracks()[0].getSettings().latency || 0.02) + (ctx.baseLatency || 0); source = ctx.createMediaStreamSource(stream); source.connect(tap)
      }
      if (s.from === 'file') { if (!song) throw Error('Choose a sound file in Settings first'); source = ctx.createBufferSource(); source.buffer = song; source.loop = true; source.connect(tap); source.start(ctx.currentTime + 0.05) }
      if (s.from === 'band') s.band(false)
      if (s.from === 'tune') s.tune()
      blocks = []; on = true; loud()
    } catch (e) { s.stop(); s.note = e.message } finally { busy = false }
  }
  // time, three levels, strongest onset, inner pulse, its speed, how sure
  function keep(at) { const a = state(); s.history.push([at, a[8], a[9], a[10], Math.max(a[11], a[12], a[13]), a[4], a[5], a[6]]); if (s.history.length > 700) s.history.splice(0, 200) }
  s.band(false); s.tune()
  return s
}

/** The strip: three seconds of hearing, lines where she expects the beat, dots for the true beat of the band, a white line for now. */
export function strip(canvas, s) {
  const r = Math.min(2, devicePixelRatio), W = Math.round(canvas.clientWidth * r), H = Math.round(canvas.clientHeight * r), hist = s.history, a = s.now
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
  const g = canvas.getContext('2d'), k = W / 4, x = (t) => (t - a + 3) * k, delay = s.delay; g.clearRect(0, 0, W, H); if (!hist.length) return
  ;['#4fb7ff', '#9ae7d8', '#f3e9a0'].forEach((colour, b) => {
    const y0 = H * (0.97 - 0.29 * b); g.fillStyle = colour
    for (let i = 1; i < hist.length; i++) { const h = hist[i], X = x(hist[i - 1][0]); if (X < -9 || h[0] - hist[i - 1][0] > 0.1) continue; const y = Math.min(1, h[1 + b]) * H * 0.26; g.globalAlpha = 0.55 + 0.45 * Math.min(1, h[4]); g.fillRect(X, y0 - y, x(h[0]) - X + 0.6, y) }
  })
  g.strokeStyle = '#ffa53c'; g.lineWidth = 2 * r
  const mark = (t, sure) => { const X = x(t + delay); g.globalAlpha = 0.15 + 0.85 * Math.min(1, sure); g.beginPath(); g.moveTo(X, H * 0.12); g.lineTo(X, H); g.stroke() }
  for (let i = 1; i < hist.length; i++) { const p = hist[i - 1], h = hist[i]; if (Math.floor(h[5]) > Math.floor(p[5]) && h[7] > 0.15 && x(h[0]) > 0) mark(h[0], h[7]) }
  const l = hist.at(-1); if (l[7] > 0.15 && l[6] > 0.2) for (let n = Math.floor(l[5]) + 1; ; n++) { const t = l[0] + (n - l[5]) / l[6]; if (t > a + 1) break; mark(t, l[7]) }
  g.globalAlpha = 1; g.fillStyle = '#fff'
  if (s.from === 'band' || s.from === 'tune') for (const t of s.truth) if (t.on) for (let n = Math.ceil(t.beat); n < t.to; n++) { const X = x(t.at + (n - t.beat) / t.bps); if (X > 0 && X < W) { g.beginPath(); g.arc(X, 4 * r, 3 * r, 0, 7); g.fill() } }
  g.fillRect(x(a) - r / 2, 0, r, H)
}
