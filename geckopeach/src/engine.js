// Geckopeach engine: plays a gestural score (planner.js) through the
// articulators and the DSP core. The AudioWorklet (worklet.js) and the Node
// tools both run this class, so an offline render is the same sound.
import { VoiceCore, sectionsFor, SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS } from './tract-core.js'
import { CONS_KNOBS } from './phonemes.js'
import { withValues } from './voice-values.js'
import { VOICE_KNOBS } from './voices.js'
import { FormantCore, HybridCore } from './formant.js'
import { Articulators, shapeDiameters, diametersToAreas, geometryOf, IDX, OMEGA, ART_KNOBS } from './articulators.js'

// Shared tables that a voice's `values` may set while its engine runs (voice-values.js).
const VALUE_TABLES = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS, OMEGA, ART_KNOBS }

const SMOOTH = { expand: 0.01, gclose: 0.01, effort: 0.02, voicing: 0.008, aspiration: 0.008, abduct: 0.012, fricGain: 0.006, Rd: 0.03, lung: 0.025, vibratoDepth: 0.15, lateral: 0.012 }

export class Engine {
  // backend: 'tube' (default, the waveguide), 'formant' (Klatt cascade/parallel,
  // formant.js) or 'hybrid' (tube, plus the formant parallel branch for frication and bursts).
  constructor(fs, voice, seed = 7, backend = 'tube') {
    this.fs = fs
    this.backend = backend
    this.setVoice(voice, seed)
  }
  setBackend(backend, seed = 7) {
    this.backend = backend
    this.setVoice(this.voice, seed)
  }
  setVoice(voice, seed = 7) {
    withValues(voice, VALUE_TABLES, () => this.setUp(voice, seed))
  }
  setUp(voice, seed) {
    this.voice = voice
    // Tract geometry: voices.js geometry (articulators.js GEOMETRIES) or pharynx (tractWarp); null = the shared tract.
    this.geom = geometryOf(voice)
    this.n = sectionsFor(this.geom?.tractCm ?? voice.tractCm, this.fs)
    const Core = this.backend === 'formant' ? FormantCore : this.backend === 'hybrid' ? HybridCore : VoiceCore
    this.core = new Core(this.fs, this.n, seed, { geom: this.geom })
    this.core.glottis.target.jitter = voice.jitter
    this.core.glottis.target.shimmer = voice.shimmer
    // Per-voice level of the voice bar (radiation through the walls during a closure; voices.js wall).
    this.core.wallScale = voice.wall ?? 1
    // Per-voice glottal reflection in the open phase (voices.js openReflection; source-tract coupling).
    if (voice.openReflection !== undefined) this.core.openReflection = voice.openReflection
    // Per-voice scale on the LF return phase (voices.js returnScale; larger = steeper source tilt).
    this.core.glottis.returnScale = voice.returnScale ?? 1
    // The voice's own f0 (SOURCE_KNOBS rdF0 and creak are relative to it) and its creak at low phrase ends (voices.js).
    this.core.glottis.baseF0 = voice.f0
    this.core.glottis.creak = voice.creak ?? 0
    // Per-voice Rd change with loudness (voices.js rdLoud; else SOURCE_KNOBS.rdLoud).
    this.core.glottis.rdLoud = voice.rdLoud
    // Per-voice SOURCE_KNOBS overrides (voices.js source); the rest still read the global table at use time.
    if (voice.source) this.core.glottis.sk = Object.assign(Object.create(SOURCE_KNOBS), voice.source)
    // Per-voice source-tract interaction (voices.js openR: glottal reflection at the flow peak; SOURCE_KNOBS.openR).
    if (voice.openR !== undefined) {
      const tube = this.core.tube || this.core
      tube.openR = voice.openR
      this.core.glottis.needFlow = voice.openR < 0.9
    }
    this.art = new Articulators()
    this.diam = new Float64Array(this.n)
    this.areas = new Float64Array(this.n)
    this.src = { expand: 0, gclose: 0, effort: 1, voicing: 0, aspiration: 0, abduct: 0, fricGain: 0, Rd: voice.Rd, lung: 0, vibratoDepth: 0, lateral: 0 }
    this.srcT = { ...this.src, fricFreq: 5000, pkHz: 4000, pkDb: 0, lpHz: 20000, burstGain: 1, teeth: 0, lips: 0, jaw: 0, vibratoHz: 5.6 }
    this.f0 = voice.f0
    this.f0T = voice.f0
    this.events = []
    this.ei = 0
    this.time = 0
    this.label = ''
    this.playing = false
  }
  // Start a score now (times in the score are relative to now).
  play(score, offset = 0) {
    const t0 = this.time + offset
    this.events = score.events.map((e) => ({ ...e, t: e.t + t0 }))
    this.ei = 0
    this.endAt = t0 + score.duration
    this.playing = true
  }
  stop() {
    this.events = []
    this.ei = 0
    this.srcT.voicing = 0
    this.srcT.aspiration = 0
    this.srcT.fricGain = 0
    this.srcT.abduct = 0
    this.srcT.lung = 0
  }
  apply(e) {
    if (e.a) this.art.set(e.a)
    if (e.speed !== undefined) this.art.speed = e.speed // RATE_KNOBS.artSpeed (planner.js)
    if (e.speedC !== undefined) this.art.speedC = e.speedC // RATE_KNOBS.artSpeedC
    if (e.s) Object.assign(this.srcT, e.s)
    if (e.f0 !== undefined) this.f0T = e.f0
    if (e.label) this.label = e.label
  }
  // Called once per control block by the core.
  control() {
    const dt = this.core.blockLen / this.fs
    while (this.ei < this.events.length && this.events[this.ei].t <= this.time) this.apply(this.events[this.ei++])
    this.art.step(dt)
    for (const k in SMOOTH) this.src[k] += (this.srcT[k] - this.src[k]) * (1 - Math.exp(-dt / SMOOTH[k]))
    this.f0 += (this.f0T - this.f0) * (1 - Math.exp(-dt / VOICE_KNOBS.f0Smooth))
    shapeDiameters(this.art.x, this.n, this.diam, this.geom)
    diametersToAreas(this.diam, this.areas)
    const velum = Math.max(0, this.art.x[IDX.velum])
    this.core.setControl({
      areas: this.areas,
      velum: velum * velum * 1.2,
      f0: this.f0,
      Rd: this.src.Rd,
      // effort: the planner's per-syllable vocal-fold excitation (prominence); lung pressure and Rd move with it.
      voicing: Math.max(0, this.src.voicing) * Math.max(0, this.src.effort),
      aspiration: Math.max(0, this.src.aspiration),
      abduct: Math.max(0, this.src.abduct),
      // Per-voice level of supraglottal turbulence (voices.js fricLevel; frication and the noise after a release).
      fricGain: Math.max(0, this.src.fricGain) * (this.voice.fricLevel ?? 1),
      fricFreq: this.srcT.fricFreq,
      pkHz: this.srcT.pkHz,
      pkDb: this.srcT.pkDb,
      lpHz: this.srcT.lpHz,
      burstGain: this.srcT.burstGain,
      teeth: this.srcT.teeth,
      lips: this.srcT.lips,
      jaw: this.srcT.jaw,
      lung: Math.max(0, this.src.lung),
      // Creak asked for by the score (planner VOWEL_KNOBS onsetCreak: creaky vowel onset after silence); 0 = off.
      creakOn: this.srcT.creakOn || 0,
      // Cavity expansion in a voiced stop closure (planner, CONS_KNOBS.vStopExpand): caps the oral pressure.
      expand: Math.max(0, this.src.expand),
      // Glottal closure in a glottalised final stop (planner, CONS_KNOBS.codaGlottal): caps the oral pressure too.
      gclose: Math.max(0, this.src.gclose),
      vibratoHz: this.srcT.vibratoHz,
      vibratoDepth: this.src.vibratoDepth,
      // Lateral branch port area, cm^2 (planner, CONS_KNOBS latArea; tract-core.js LATERAL_KNOBS). Under 1e-4: shut.
      lateral: this.src.lateral > 1e-4 ? this.src.lateral : 0,
    })
    this.time += dt
    if (this.playing && this.time > this.endAt && this.ei >= this.events.length) this.playing = false
  }
  render(out, offset = 0, count = out.length) {
    withValues(this.voice, VALUE_TABLES, () => this.core.render(out, offset, count, () => this.control()))
  }
}

// Render a whole score offline. Returns Float32Array at fs.
// opts: a seed (number) or { seed, backend: 'tube' | 'formant' | 'hybrid' }.
export function renderScore(score, voice, fs = 48000, opts = 7) {
  const o = typeof opts === 'number' ? { seed: opts } : opts || {}
  const e = new Engine(fs, voice, o.seed ?? 7, o.backend || 'tube')
  e.play(score)
  const out = new Float32Array(Math.ceil((score.duration + 0.1) * fs))
  e.render(out)
  return out
}
