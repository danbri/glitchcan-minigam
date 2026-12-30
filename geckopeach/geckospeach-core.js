// Geckospeach, the audio thread. This file makes the sound, one sample at a time (48,000 samples in a second).
//
//   vocal folds --> [ throat ....... tongue ....... lips ] --> sound
//                              \--> [ nose ............. ] --> sound
//
// The mouth is a tube of 48 slices, each 3.6 mm long. Two sound waves run through it: one to the lips, one back to the
// throat. Where the width changes, a part of a wave goes through and a part turns round. That is all that makes an "ee"
// different from an "ah". The page (geckospeach.js) sends how the mouth moves: a new shape each 10 ms.
//
// Read nextSample() first, then tubeStep(). The other parts set up what these two use.
// Hear it: https://danbri.github.io/glitchcan-minigam/geckopeach/

// THE CORE LOOP: one sample of sound.
export function nextSample(voice) {
  const { tube, folds, gain, random } = voice

  // 0. The mouth moves: a new aim each 32 samples (0.7 ms), and a small part of the way at each sample.
  const inBlock = voice.sample % BLOCK
  if (inBlock === 0) voice.nextShape()
  tube.glide((inBlock + 1) / BLOCK)

  // 1. The vocal folds open and close, about 100 times in a second. Each time, one pulse of pressure.
  let pulse = foldPulse(folds, voice.sample / voice.fs)
  if (voice.softer) pulse = voice.softer.run(pulse)
  if (tube.gap) tube.gap.open(folds)
  const { flow, voiced } = folds // both 0 to 1. flow: air between the folds. voiced: 0 = no voice (S, F), 1 = voice

  // 2. Breath: noise from the folds. It is stronger while they are open.
  // With repair 2 (folds.closing) the noise under and over 2.5 kHz has its own beat, and flow goes up to 2.5 at the closing.
  const open = 1 - voiced + voiced * (0.3 + 0.7 * flow)
  // breathColour holds the tones round 2.5 kHz back by 1.4 ms. With closing.afterFilter the beat comes after it, so in time.
  const late = folds.closing?.afterFilter
  const low = voice.breathLow.run(random() * (late ? 1 : open)) * gain.breathLow
  const high = voice.breathHigh.run(random() * (late ? 1 : open)) * gain.breathHigh
  const under = folds.closing ? 1 - voiced + voiced * folds.closing.beat(0) : open // the breath under 2.5 kHz
  let throat = pulse + voice.breathColour.run(low + high) * (late ? open : 1) + voice.breathBands.run(random()) * under
  if (folds.closing) throat += voice.breathTop.run(random()) * open
  if (voice.airTop) throat = pulse + voice.airTop.run(throat - pulse)
  for (const filter of voice.source) throat = filter.run(throat)

  // 3. Hiss: air that rushes through a narrow place, for S, F, T and similar sounds. Noise, without its lowest and its
  // highest part, and a little weaker while the folds are closed. Then its change from sample to sample: a listener hears
  // the change of an air flow, not the flow. peak gives it the colour of the place, hissColour that of this man.
  const air = folds.closing?.hissBeats ? open : 1 - 0.25 * voiced * (1 - flow)
  voice.belowTop += (random() * air - voice.belowTop) * gain.hissCorner
  voice.below500Hz += (voice.belowTop - voice.below500Hz) * voice.speed500Hz
  const rush = voice.belowTop - voice.below500Hz
  const rough = voice.peak.run((rush - voice.lastRush) * gain.hissLevel)
  const hiss = voice.hissColour.run(voice.top2.run(voice.top1.run(rough)))
  voice.lastRush = rush

  // 4. The tube. A wave needs half a sample for one slice, so there are two steps.
  let mouth = tubeStep(tube, throat, hiss * gain.hissInside, gain.hissPlace)
  mouth += tubeStep(tube, throat, 0, 0)

  // 5. A part of the pulse goes through the skin, as a dull hum. You hear it when the mouth is shut (B, D, G).
  let hum = pulse
  for (let i = 0; i < voice.skin.length; i++) hum = voice.skin[i] += (hum - voice.skin[i]) * voice.skinSpeed

  // 6. What leaves the head (0.6 and 0.5 are only levels; valve() shuts the mouth for P, T, K, B, D, G). Then the
  // colour of the microphone and the quiet noise of a room.
  const valve = voice.valve()
  let sound = voice.loudness * ((mouth * 0.5 + hiss * gain.hissOutside) * valve + hum * voice.humLevel)
  for (const filter of voice.colour) sound = filter.run(sound)
  voice.room += (random() - voice.room) * 0.15
  voice.sample++
  const heard = voice.microphone.run(sound) + voice.roomColour.run(voice.room) * voice.roomLevel
  // 7. For some persons: the part of the hiss, the bursts and the breath over 7 kHz (class High). It is only noise.
  return voice.high ? voice.high.run(heard, open * valve, voice.loudness) : heard
}

// The pulse at time t. Each period has its own shape: slack (breathy) or tight (sharp).
// It is not the air flow through the folds but the change of this flow. A listener hears the change of the flow that
// leaves the lips. To take the change here, at the start of the tube, gives almost the same sound.
function foldPulse(folds, t) {
  const { closing } = folds
  const { times, slack, level } = folds.score.pulses
  const last = times.length - 1
  while (folds.period < last - 1 && times[folds.period + 1] <= t) folds.period++
  const k = folds.period
  const f = (t - times[k]) / (times[k + 1] - times[k]) // place between two closings, 0 to 1
  const part = Math.max(0, Math.min(1, f))

  const near = Math.max(0, Math.min(last, Math.floor(k + f + 0.65))) // a pulse starts before its closing
  if (near !== folds.shapeOf) {
    folds.shapeOf = near
    folds.shape = pulseShape(slack[near], folds.score.returnPhase)
    folds.size = Math.exp(Math.max(-12, Math.min(3, level[near])))
  }
  const { opens, closes } = folds.shape // the largest flow, and the closing, as parts of the period
  const u = Math.max(0, Math.min(1, k + f - near + closes))
  folds.place = u
  folds.flow = 0
  if (u < opens) folds.flow = Math.sin((0.5 * Math.PI * u) / opens) ** 2
  else if (u < closes) folds.flow = Math.cos((0.5 * Math.PI * (u - opens)) / (closes - opens)) ** 2

  const voiced = (i) => Math.min(1, (closing ? closing.full : 5) * Math.exp(level[i]))
  folds.voiced = voiced(k) * (1 - part) + voiced(k + 1) * part
  let pulse = ownPulse(folds.score, k, part)
  if (!closing?.alone) pulse += pulseAt(folds.shape, u) * folds.size
  if (!closing) return pulse
  pulse += closing.at(k, part)
  folds.flow = (closing.beat(1) - 0.3) / 0.7 // the breath has its own beat
  return pulse
}

// The two waves in slice i are right[i] and left[i]. They are pressure times the square root of the area: then their
// squares are the energy, and no change of shape can add energy.
//
// Every wave moves by one slice (3.6 mm). throat: pressure from the folds. hiss: noise at a place in the tube.
//   toRight, toLeft   the two waves after this step
//   turned, passed    at the border before slice i: the part of a wave that turns round, and the part that goes through
//   root, loss        of slice i: the square root of its area, and what friction leaves of a wave
function tubeStep(tube, throat, hiss, place) {
  const { n, right, left, toRight, toLeft, turned, passed, root, loss } = tube

  // The hiss pushes forward and pulls back, at a place between two slices.
  const at = Math.floor(place)
  const part = place - at
  const push = root[at] * 0.5 * hiss * (1 - part)
  const push2 = part > 0 ? root[at + 1] * 0.5 * hiss * part : 0
  if (hiss) left[at] -= push
  if (push2) left[at + 1] -= push2

  // The two ends: the vocal folds send 90 % back, the lips send back their echo of the last step.
  toRight[0] = left[0] * 0.9 + throat * root[0]
  if (tube.gap) toRight[0] -= tube.gap.lost(left[0], root[0], throat)
  toLeft[n] = tube.lipEcho

  // Each border of two slices: a part of the wave passes and a part turns round. This loop makes the vowels.
  for (let i = 1; i < n; i++) {
    toRight[i] = passed[i] * right[i - 1] - turned[i] * left[i]
    toLeft[i] = turned[i] * right[i - 1] + passed[i] * left[i]
  }

  // At some borders there is a third way. The soft walls of the mouth take a part of the low sounds:
  const half = (tube.half ^= 1) // filters look two steps back: their memory has one place for each half sample
  const { walls, wallRoot, wallLeft, wallRight, wallShare, wallIn, wallOut } = tube
  for (let j = 0; j < walls.length; j++) {
    const m = 2 * j + half
    const wave = branch(tube, walls[j], wallLeft[j], wallRight[j], wallRoot[j], wallShare[j], wallOut[m])
    wallOut[m] = tube.wall0 * wave + tube.wall1 * wallIn[m] - tube.wall2 * wallOut[m]
    wallIn[m] = wave
  }
  // the nose (open for M, N and NG), a small pocket beside the larynx, and the pocket beside the tongue in an L.
  let intoNose = -tube.noseLeft[0] // the nose is shut: all of its wave turns round
  if (tube.noseArea > 1e-9) intoNose = joint(tube, tube.nose, tube.noseLeft[0])
  tube.larynxPocket.turn(joint(tube, tube.larynxPocket, tube.larynxPocket.back()))
  tube.tonguePocket.turn(joint(tube, tube.tonguePocket, tube.tonguePocket.back()))

  if (hiss) toRight[at] += push
  if (push2) toRight[at + 1] += push2

  // Move, and lose a little to friction: more in a narrow slice.
  for (let i = 0; i < n; i++) {
    right[i] = toRight[i] * loss[i]
    left[i] = toLeft[i + 1] * loss[i]
  }

  // The lips: low sounds turn back, high sounds leave. What leaves is what we hear (its change is taken in foldPulse).
  const out = right[n - 1]
  tube.lipEcho = tube.lip0 * out + tube.lip1 * tube.lipIn[half] - tube.lip2 * tube.lipOut[half]
  tube.lipIn[half] = out
  tube.lipOut[half] = tube.lipEcho
  const fromLips = (out - tube.lipEcho) * root[n - 1] * 0.33 // 0.33 and 3.85 are only levels
  return (fromLips + noseStep(tube, intoNose)) * 3.85
}

// The nose: a second tube. Only its first slice, the way in, changes its shape. The nostrils send 90 % back.
function noseStep(tube, first) {
  const { noseRight, noseLeft, noseTurned, nosePassed, noseLoss } = tube
  const n = noseRight.length
  let coming = first // the wave that goes into slice i from the left
  for (let i = 0; i < n; i++) {
    const here = noseRight[i]
    const back = i + 1 < n ? noseTurned[i + 1] * here + nosePassed[i + 1] * noseLeft[i + 1] : here * -0.9
    const next = i + 1 < n ? nosePassed[i + 1] * here - noseTurned[i + 1] * noseLeft[i + 1] : 0
    noseRight[i] = coming * noseLoss[i]
    noseLeft[i] = back * noseLoss[i]
    coming = next
  }
  return noseRight[n - 1] * 1.9 * tube.nostril * 0.33 * 0.944273 // 0.944273: level of the nose
}

// A third way at border i: the pressure is equal in all three, so each gets back what makes that true.
// a, b, c: roots of the areas before the border, after it and of the branch. Gives the wave into the branch.
function branch(tube, i, a, b, c, share, back) {
  const before = tube.right[i - 1]
  const after = tube.left[i]
  const pressure = (a * before + b * after + c * back) * share
  tube.toRight[i] = b * pressure - after
  tube.toLeft[i] = a * pressure - before
  return c * pressure - back
}
function joint(tube, j, back) {
  return branch(tube, j.at, j.a, j.b, j.c, j.share, back)
}

// ==== The rest: set-up and slow changes ====

export class Voice {
  // fs: samples in a second. score = {
  //   slices, returnPhase, humLevel, roomLevel (ln), burst: [size without voice, size with voice] (ln),
  //   filters: { microphone, breath, hiss, room, bands: 5 filters }, pulseShapes: 5 curves of 257 points,
  //   tracks: { name: one value for each 10 ms }, pulses: { times (s), slack, level (ln), weights: 5 for each pulse },
  //   stops: [{ from, open (s), voiced (0 or 1), depth (dB) }],
  //   corners: for repair 2 of the folds (class Closing), or nothing }
  constructor(fs, score) {
    const { slices, filters, tracks, person = null } = score
    this.fs = fs
    this.score = score
    this.sample = 0 // samples made until now
    this.end = (tracks.velum.length - 1) * STEP // s
    this.random = noise(7)
    this.tube = new Tube(slices, fs, person)
    this.mouth = new Mouth(slices, tracks, person)
    this.inTube = placeInTube(person)
    this.loudness = 0.6 * 10 ** ((person?.gain ?? 0) / 20)
    this.softer = person?.soft ? new Filter(shelfFilter(person.soft, fs)) : null
    this.airTop = person?.air ? new Filter(highShelf(...person.air, fs)) : null // the breath of the folds gets weaker over this frequency
    this.source = (person?.source ?? []).map(([hz, dB, sharp]) => new Filter(peakFilter(hz, dB, fs, sharp)))
    this.colour = (person?.colour ?? []).map(([hz, dB]) => new Filter(peakFilter(hz, dB, fs)))
    this.folds = new Folds(score)
    if (person?.fine?.gap) this.tube.gap = new Gap(fs, person.fine, this.folds.closing?.early)
    this.gain = {}
    this.stop = 0 // the present one of score.stops

    this.breathLow = new Filter(bandFilter(2500, 3000, fs))
    this.breathHigh = new Filter(passFilter(true, 2000, fs))
    this.breathColour = new LongFilter(filters.breath)
    this.breathBands = new LongFilter(filters.bands[0])
    this.breathTop = this.folds.closing && new LongFilter(filters.bands[0])
    this.speed500Hz = 1 - Math.exp((-2 * Math.PI * 500) / fs)
    this.peak = new Filter([1, 0, 0, 0, 0])
    this.top1 = new Filter(passFilter(false, person?.hissTop ?? 8312.352, fs))
    this.top2 = new Filter(passFilter(false, person?.hissTop ?? 8312.352, fs))
    this.hissColour = new LongFilter(filters.hiss)
    this.microphone = new LongFilter(filters.microphone)
    this.roomColour = new LongFilter(filters.room)
    this.high = person?.high ? new High(fs, filters.microphone.length / 2, person.high.over) : null
    this.belowTop = this.below500Hz = this.lastRush = this.room = 0
    this.skin = new Float64Array(6)
    this.skinSpeed = 1 - Math.exp((-2 * Math.PI * 401.628) / fs) // six times: at 200 Hz half of the power is left
    this.humLevel = 0.251638 * Math.exp(score.humLevel)
    this.roomLevel = 0.002105 * Math.exp(score.roomLevel)
  }

  // Each 0.7 ms: the shape of the mouth at the end of the next block, and the loudness of the noises at its middle.
  nextShape() {
    const { fs, gain, score } = this
    const { slices, tracks, filters } = score
    const end = (this.sample + BLOCK) / fs
    const nose = valueAt(tracks.velum, end)
    this.tube.setShape(this.mouth.areasAt(end), nose < 1e-4 ? 0 : nose, valueAt(tracks.lat, end))

    const at = (name) => valueAt(tracks[name], (this.sample + BLOCK / 2) / fs)
    gain.breathLow = Math.exp(at('asp'))
    gain.breathHigh = Math.exp(at('hf'))
    gain.hissInside = Math.exp(at('fr'))
    gain.hissOutside = Math.exp(at('fout'))
    gain.hissPlace = Math.max(1, Math.min(slices - 1, this.inTube(at('place')) * slices - 0.5))
    const corner = at('fc') // Hz
    gain.hissCorner = 1 - Math.exp((-2 * Math.PI * Math.min(corner, fs * 0.45)) / fs)
    gain.hissLevel = (1e4 / corner) ** 0.85
    const { closing, voiced = 0 } = this.folds
    if (closing) {
      const left = closing.hissBeats ? 1 : closing.hiss(this.mouth.areas, voiced)
      gain.breathLow *= closing.gain('asp', voiced)
      gain.breathHigh *= closing.gain('hf', voiced)
      gain.hissInside *= left
      gain.hissOutside *= left
    }
    this.peak.set(peakFilter(at('pk'), at('db'), fs))
    if (this.high) this.high.set(Math.exp(at('high0')), Math.exp(at('high1')), at('less'))

    const low = this.breathBands.taps.fill(0)
    const top = closing ? this.breathTop.taps.fill(0) : low
    filters.bands.forEach((band, k) => {
      const taps = k > 2 ? top : low
      const size = 0.5 * Math.exp(at('n' + k)) * (closing ? closing.gain('n' + k, voiced) : 1)
      for (let i = 0; i < taps.length; i++) taps[i] += size * band[i]
    })
  }

  // P, T, K, B, D, G, CH, JH: the mouth is shut for up to 40 ms, then opens in 1.5 ms. The first few ms are louder without
  // voice (P: the burst), a little weaker with voice (B). 1 = open.
  valve() {
    const t = this.sample / this.fs
    const { stops, burst } = this.score
    while (this.stop < stops.length - 1 && t >= stops[this.stop + 1].from) this.stop++
    let size = 1
    for (let k = Math.max(0, this.stop - 1); k <= this.stop && k < stops.length; k++) {
      const { from, open, voiced, depth } = stops[k]
      const release = open - 0.00125
      const shut = Math.max(from, release - 0.04)
      if (t < shut) continue
      if (t < release + 0.00075) {
        const down = halfWave((t - shut) / Math.min(0.008, 0.5 * (release - shut)))
        const up = halfWave((t - release + 0.00075) / 0.0015)
        size *= 1 - (1 - 10 ** (-depth / 20)) * down * (1 - up)
      } else size *= 1 + (Math.exp(burst[voiced]) - 1) * Math.exp(-Math.max(t - release, 0) / 0.004)
    }
    return size
  }
}

const SPEED_OF_SOUND = 35000 // cm/s, in warm wet air
const LOSS = 0.999 // what stays of a wave after one slice, without the friction of narrow places
const BLOCK = 32 // samples (0.7 ms) between two shapes of the mouth
const STEP = 0.01 // s between two values of a track

// From 0 to 1 with a soft start and a soft end.
const halfWave = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)))

// The value of a track at time t (s): on a straight line between two steps.
function valueAt(track, t) {
  const u = Math.max(0, t / STEP)
  const i = Math.min(track.length - 2, Math.floor(u))
  const f = Math.min(1, u - i)
  return track[i] * (1 - f) + track[i + 1] * f
}

// The tube of the mouth and the nose.
class Tube {
  // Between two shapes the borders, the losses and the walls move in straight lines: f = 0 to 1.
  glide(f) {
    const { n, turned, passed, loss, turnedFrom, passedFrom, lossFrom, turnedBy, passedBy, lossBy } = this
    for (let i = 0; i < n; i++) {
      turned[i] = turnedFrom[i] + turnedBy[i] * f
      passed[i] = passedFrom[i] + passedBy[i] * f
      loss[i] = lossFrom[i] + lossBy[i] * f
    }
    const { wallArea, wallLeft, wallRight, wallRoot, wallShare, wallFrom, wallBy } = this
    for (let j = 0, m = 0; j < wallArea.length; j++, m += 3) {
      const area = (wallArea[j] = wallFrom[m] + wallBy[m] * f)
      const a = (wallLeft[j] = wallFrom[m + 1] + wallBy[m + 1] * f)
      const b = (wallRight[j] = wallFrom[m + 2] + wallBy[m + 2] * f)
      wallRoot[j] = Math.sqrt(area)
      wallShare[j] = 2 / (a * a + b * b + area)
    }
  }

  constructor(n, fs, person) {
    const row = (size = n + 1) => new Float64Array(size)
    this.n = n
    this.slice = SPEED_OF_SOUND / (2 * fs) // length of a slice, cm
    this.fs = fs
    this.half = 0
    this.lipEcho = 0
    for (const k of ['right', 'left', 'toRight', 'toLeft', 'root']) this[k] = row()
    for (const k of ['turned', 'passed', 'loss']) this[k] = row() // now
    for (const k of ['turnedFrom', 'passedFrom', 'lossFrom', 'turnedBy', 'passedBy', 'lossBy']) this[k] = row()
    this.passed.fill(1)
    this.loss.fill(LOSS)
    this.lipIn = row(2)
    this.lipOut = row(2)

    const share = (x) => Math.round(n * x)
    const place = placeInTube(person)
    this.nose = { at: share(place(0.4)) }
    const [deep, wide] = person?.pocket ?? [] // cm, cm2
    this.larynxPocket = new Pocket(share(place(0.14)), deep ? deep / this.slice : share(0.13), wide)
    this.tonguePocket = new Pocket(share(place(0.762035)), share(0.238891))
    // A soft wall at each third border that has no other branch.
    this.walls = []
    for (let i = 3; i < n; i += 3) if (i !== this.nose.at && i !== this.larynxPocket.at) this.walls.push(i)
    while (this.walls.includes(this.tonguePocket.at) || this.tonguePocket.at === this.nose.at) this.tonguePocket.at++
    const w = this.walls.length
    for (const k of ['wallArea', 'wallRoot', 'wallLeft', 'wallRight', 'wallShare']) this[k] = row(w)
    for (const k of ['wallFrom', 'wallBy']) this[k] = row(3 * w)
    for (const k of ['wallIn', 'wallOut']) this[k] = row(2 * w)
    // The wall is a mass (1.5 g/cm2) with friction (1000 dyn s/cm3): stiff for high sounds, soft for low ones.
    const c = (fs * 1.5) / 1000
    this.wall0 = c / (1 + c)
    this.wall1 = -c / (1 + c)
    this.wall2 = (1 - c) / (1 + c)

    // The nose: 0.64 of the length of the mouth, wide in the middle (areas in cm2).
    const m = share(0.64)
    this.noseAreas = Float64Array.from({ length: m }, (_, i) => {
      const x = i / m
      return Math.min(1.9, x < 0.5 ? 0.4 + 1.6 * 2 * x : 0.5 + 1.5 * 2 * (1 - x)) ** 2
    })
    this.nostril = Math.sqrt(this.noseAreas[m - 1])
    for (const k of ['noseRight', 'noseLeft', 'noseTurned', 'nosePassed']) this[k] = row(m)
    this.noseLoss = this.noseAreas.map((a) => this.lossOf(a))
    for (let i = 2; i < m; i++) this.noseBorder(i)
    this.noseArea = 0
  }
  noseBorder(i) {
    const k = (this.noseTurned[i] = border(this.noseAreas[i - 1], this.noseAreas[i]))
    this.nosePassed[i] = Math.sqrt(1 - k * k)
  }
  // What stays of a wave after one slice: friction at the walls is larger in a narrow tube.
  lossOf(area) {
    const radius = Math.max(0.05, Math.sqrt(area / Math.PI))
    return LOSS * Math.exp((-0.003 * this.slice) / radius)
  }

  // A new shape: areas of the slices, of the way into the nose and of the pocket beside the tongue, all in cm2.
  // The borders, the losses and the walls get there during the next block (glide). The way into the nose, the side
  // pockets, the lips and the levels (root) change at once: these steps are small.
  setShape(areas, noseArea, tongueArea) {
    const { n, root } = this
    const aim = (now, from, by, i, to) => {
      from[i] = now
      by[i] = to - now
    }
    for (let i = 0; i < n; i++) {
      root[i] = Math.sqrt(areas[i])
      aim(this.loss[i], this.lossFrom, this.lossBy, i, this.lossOf(areas[i]))
      if (!i) continue
      const k = border(areas[i - 1], areas[i])
      aim(this.turned[i], this.turnedFrom, this.turnedBy, i, k)
      aim(this.passed[i], this.passedFrom, this.passedBy, i, Math.sqrt(1 - k * k))
    }
    this.walls.forEach((at, j) => {
      const m = 3 * j
      const around = 2 * Math.sqrt(Math.PI * Math.max(1, (areas[at - 1] + areas[at]) / 2)) // cm round the tube
      const area = (0.7 * 1.14e-3 * SPEED_OF_SOUND * around * 3 * this.slice) / 1000 // of the wall, as if it was a tube
      aim(this.wallArea[j], this.wallFrom, this.wallBy, m, area)
      aim(this.wallLeft[j], this.wallFrom, this.wallBy, m + 1, root[at - 1])
      aim(this.wallRight[j], this.wallFrom, this.wallBy, m + 2, root[at])
    })
    const join = (j, area) => {
      j.a = root[j.at - 1]
      j.b = root[j.at]
      j.c = Math.sqrt(area)
      j.share = 2 / (areas[j.at - 1] + areas[j.at] + area)
    }
    join(this.nose, noseArea)
    join(this.larynxPocket, this.larynxPocket.area)
    join(this.tonguePocket, tongueArea)
    this.noseArea = this.noseAreas[0] = noseArea
    this.noseBorder(1)
    this.noseLoss[0] = this.lossOf(Math.max(noseArea, 0.05))

    // The air in front of the lips: a mass and a resistance side by side (Flanagan 1972).
    const mass = (8 * Math.sqrt(Math.max(1e-4, areas[n - 1]))) / (3 * Math.PI ** 1.5 * SPEED_OF_SOUND)
    const resistance = 128 / (9 * Math.PI * Math.PI)
    const k = 2 * this.fs * mass
    const d = k * (resistance + 1) + resistance
    this.lip0 = (k * (resistance - 1) - resistance) / d
    this.lip1 = (-k * (resistance - 1) - resistance) / d
    this.lip2 = (-k * (resistance + 1) + resistance) / d
  }
}
// Between slices with areas a and b: the part k of a wave that turns round. The root of 1 - k * k is the part
// that passes.
const border = (a, b) => (a - b) / (a + b)

// A side tube with a closed end: what goes in comes back later, a little weaker.
class Pocket {
  // length: in slices, also 4.5. area: cm2.
  constructor(at, length, area = 0.6) {
    this.at = at
    this.area = area
    this.waves = new Float64Array(Math.ceil(2 * length))
    this.i = 0
    this.sooner = this.waves.length - 2 * length // a part of one step
    this.loss = LOSS ** (2 * length)
  }
  back() {
    const { waves, i, sooner } = this
    return sooner ? waves[i] + sooner * (waves[(i + 1) % waves.length] - waves[i]) : waves[i]
  }
  turn(wave) {
    this.waves[this.i] = wave * this.loss
    if (++this.i === this.waves.length) this.i = 0
  }
}

// ---- The vocal folds

// score.pulses gives each closing of the folds: its time, how slack the folds are, and the size of the pulse.
class Folds {
  constructor(score) {
    this.score = score
    this.period = 0
    this.shapeOf = -1 // the pulse that this.shape belongs to
    this.closing = score.corners && new Closing(score) // repair 2
  }
}

// The gap between the folds, an option (person.fine): while it is open, a part of the wave from the mouth goes through it
// into the windpipe, and a part of this comes back later. When the gap shuts, the flow through it stops at once: a small
// extra pulse, stronger or weaker with the pressure of that moment. So each pulse is a little different when the pitch or
// the vowel changes, without chance. Numbers and formulas: research/fine-form-20261230/physics.md
class Gap {
  // gap: the largest area, cm2. rest: what stays open in loud voice, cm2. windpipe: its length, cm; 0: nothing comes back.
  constructor(fs, { gap, rest = 0, windpipe = 0, echo = 0.7, drain = 250, cuts = [], own = 0, simple = 0 }, early = 0) {
    Object.assign(this, { gap, rest, early, echo: windpipe ? echo : 0 })
    this.pipe = new Float64Array(Math.max(2, Math.round((4 * fs * (windpipe || 1)) / SPEED_OF_SOUND)))
    this.i = this.low = this.sum = this.last = this.area = this.before = this.now = 0
    this.keep = Math.exp((-2 * Math.PI * drain) / (2 * fs)) // of the sum: under this many Hz the folds do not feel the mouth
    this.own = own
    this.simple = simple
    this.cuts = cuts.map(([hz, dB, sharp]) => new Filter(peakFilter(hz, dB, 2 * fs, sharp)))
    this.mass = 0.00114 * 0.3 * 2 * fs
    this.first = true
  }
  // The area now, for the two steps of the tube in this sample.
  open({ shape: { opens, closes }, place, size, voiced }) {
    const u = place + this.early
    const wide = u < opens ? Math.sin((0.5 * Math.PI * u) / opens) ** 2 : u < closes ? Math.cos((0.5 * Math.PI * (u - opens)) / (closes - opens)) ** 2 : 0
    this.before = this.area
    this.area = voiced * (this.rest + this.gap * Math.min(1.5, Math.sqrt(size * 4.8)) * wide)
  }
  // What the wave loses at the folds: the flow that the pressure there drives back through the gap. Resistances: 40 / area for a tube, 4.3 / area for the gap. The air in
  // the gap (0.3 cm long) has a mass too: over 2 kHz it hardly moves.
  lost(wave, root, throat) {
    const { pipe } = this
    this.first = !this.first
    const area = this.first ? 0.5 * (this.before + this.area) : this.area
    const mouth = 40 / (root * root)
    if (this.simple) return this.simple * (area / this.gap) * wave
    const back = pipe[this.i]
    this.sum = this.sum * this.keep + wave / root + this.own * throat - back
    const through = (this.mass * this.last + 2 * mouth * area * this.sum) / (this.mass + 4.3 + area * (mouth + PIPE))
    let change = through - this.last
    this.last = through
    for (const cut of this.cuts) change = cut.run(change)
    this.low += 0.5 * (back + (PIPE / mouth) * change - this.low)
    pipe[this.i] = -this.echo * this.low
    if (++this.i === pipe.length) this.i = 0
    return change * root
  }
}
const PIPE = 16 // the resistance of the windpipe, 2.5 cm2

// The model of Liljencrants and Fant, with one number: Rd = slackness, 0.3 (tight) to 2.7 (slack).
function pulseShape(slack, returnPhase) {
  const Rd = Math.min(2.7, Math.max(0.3, slack))
  const Rk = 0.224 + 0.118 * Rd
  const Ra = Math.max(0.002, (-0.01 + 0.048 * Rd) * returnPhase) // how long the folds need to close, part of the period
  const Rg = ((Rk / 4) * (0.5 + 1.2 * Rk)) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk))
  const opens = 1 / (2 * Rg)
  const closes = opens + opens * Rk
  const fall = 1 / Ra
  const shift = Math.exp(-fall * (1 - closes))
  // The growth of the open part, so that the sum over the period is zero.
  const rest = ((1 / fall) * (shift - 1) + (1 - closes) * shift) / (1 - shift)
  const turn = Math.PI / opens
  const sine = Math.sin(turn * closes)
  const area = (-Math.PI * sine * ((closes - opens) / 2 - rest)) / (opens * 2)
  const growth = Math.log(area > 0.02 ? area : 0.02) / (opens / 2 - closes)
  return { opens, closes, fall, shift, growth, turn, size: -1 / (sine * Math.exp(growth * closes)) }
}
function pulseAt({ closes, fall, shift, growth, turn, size }, t) {
  if (t > closes) return (-Math.exp(-fall * (t - closes)) + shift) / (1 - shift)
  return size * Math.exp(growth * t) * Math.sin(turn * t)
}

// What the pulse of this voice has more than the model: five curves over one period, mixed anew for each pulse.
function ownPulse({ pulseShapes, pulses }, k, part) {
  const place = Math.min(0.9999, part) * 256
  const i = Math.floor(place)
  const u = place - i
  let sum = 0
  for (let j = 0; j < 5; j++) {
    const size = pulses.weights[5 * k + j] * (1 - part) + pulses.weights[5 * k + j + 5] * part
    sum += size * (pulseShapes[j][i] * (1 - u) + pulseShapes[j][i + 1] * u)
  }
  return sum
}

// Repair 2 of the folds, an option (score.corners): a sharp closing in each period, and breath in time with it.
// The five curves have 24 harmonics, so over 2 to 3 kHz they do not say that the folds close. A closing is a corner in the
// pulse: harmonic k has the size 1 / k^2. Here are the harmonics 25 to 200.
// Measurements: research/folds-20261229 and research/folds-engine-20261229.
class Closing {
  // corners, the numbers of one voice: { early: place of the corner before the closing, part of the period; sizes: how sharp
  //   each curve is there; period: that of this man at his own pitch, s; alone: the corner takes the place of the model of
  //   Liljencrants and Fant; full: a pulse of the size 1 / full is full voice; breath: [under, over 2.5 kHz], dB;
  //   breathEarly: as early, for the breath; gains: of the breath bands; hissBeats: the hiss of the mouth beats too;
  //   afterFilter: see nextSample() }
  constructor({ corners, pulses }) {
    Object.assign(this, corners, { pulses, k: -1, part: 0, now: 0, next: 0 })
    this.beats = BEAT.map((row, i) => row.map((dB) => 0.62 * 10 ** ((1.6 * dB + this.breath[i]) / 20)))
    // open: how much of the breath, under and over 2.5 kHz, comes in the open part of the period and not at the closing.
    this.open?.forEach((share, i) => {
      this.beats[i] = this.beats[i].map((v, j) => v * (1 + share * (OPEN_PART[j] - 1)))
    })
    this.air = 1 // more with a wider gap, less with a narrow one: `wide` of this pulse, times `link`
  }
  // Only the breath of a voiced sound: without voice it stays as the network says.
  gain(name, voiced) {
    return 1 + voiced * ((this.gains[name] ?? 1) - 1)
  }
  // At the part f of period k. The size goes in a straight line from closing to closing, as for the five curves.
  at(k, f) {
    if (k !== this.k) {
      this.now = k === this.k + 1 && this.k >= 0 ? this.next : this.size(k)
      this.next = this.size(k + 1)
      this.k = k
      if (this.link) this.air = Math.exp(this.link * (this.pulses.wide[k] ?? 0))
    }
    this.part = Math.min(0.9999, f)
    const u = this.part + this.early
    const place = (u - Math.floor(u)) * 1024
    const i = Math.floor(place)
    const wave = CORNER[i] + (place - i) * (CORNER[i + 1] - CORNER[i])
    return (this.now * (1 - f) + this.next * f) * wave
  }
  // A longer period has a sharper corner: so the sound over 2.5 kHz is as strong at each pitch.
  size(k) {
    const { times, weights } = this.pulses
    if (k >= times.length) return 0
    const period = k + 1 < times.length ? Math.min(0.016, times[k + 1] - times[k]) : 0.008
    let size = 0
    for (let j = 0; j < 5; j++) size += weights[5 * k + j] * this.sizes[j]
    return Math.max(0, size) * (period / this.period) ** 1.5
  }
  // The breath now, under (0) or over (1) 2.5 kHz: strongest at the corner.
  beat(high) {
    const sizes = this.beats[high]
    const u = this.part + this.breathEarly
    const place = (u - Math.floor(u)) * 12
    const i = Math.floor(place)
    return this.air * (sizes[i] + (place - i) * (sizes[i + 1] - sizes[i]))
  }
  // What is left of the hiss: with voice and an open mouth (cm2) the air is slow and makes none. 0.1 cm2: one half.
  hiss(areas, voiced) {
    const narrow = Math.min(...areas.subarray(areas.length >> 1))
    return 1 - voiced * (1 - 1 / (1 + (narrow / 0.1) ** 4))
  }
}
const CORNER = Float64Array.from({ length: 1025 }, (_, i) => {
  let s = 0
  for (let k = 25; k <= 200; k++) s -= (2 * Math.cos((2 * Math.PI * k * i) / 1024)) / (2 * Math.PI * k) ** 2
  return s
})
// The breath over one period from corner to corner, under and over 2.5 kHz, measured in a man: dB, used times 1.6 because
// the filters make it weaker.
const OPEN_PART = Array.from({ length: 13 }, (_, i) => (i > 4 && i < 12 ? 3 * Math.sin((Math.PI * (i - 4)) / 8) ** 2 : 0))
const BEAT = [
  [0.6, 0.2, 0.2, 0.1, 0.1, 0, 0, 0.3, 0.1, -0.5, -0.5, -0.2, 0.6],
  [3.9, 2.4, 0.4, -0.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5, 3.9],
]

// ---- Filters

// Two samples of memory: a low, high, band or peak filter.
class Filter {
  constructor(c) {
    this.x1 = this.x2 = this.y1 = this.y2 = 0
    this.set(c)
  }
  set([b0, b1, b2, a1, a2]) {
    Object.assign(this, { b0, b1, b2, a1, a2 })
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}
const angle = (hz, fs) => (2 * Math.PI * Math.min(hz, fs * 0.45)) / fs
function passFilter(high, hz, fs) {
  const c = Math.cos(angle(hz, fs))
  const a = Math.sin(angle(hz, fs)) / (2 * Math.SQRT1_2)
  const b = high ? (1 + c) / 2 / (1 + a) : (1 - c) / 2 / (1 + a)
  return [b, (high ? -(1 + c) : 1 - c) / (1 + a), b, (-2 * c) / (1 + a), (1 - a) / (1 + a)]
}
// A softer closing of the folds: high tones are weaker by so many dB at 3 kHz and more, half of it at 1 kHz.
function shelfFilter(dB, fs) {
  const w = Math.tan((Math.PI * 1000) / fs)
  const root = 10 ** (-dB / 40)
  const [a, b] = [root / w, 1 / (root * w)]
  return [(1 + a) / (1 + b), (1 - a) / (1 + b), 0, (1 - b) / (1 + b), 0]
}
// dB more or less over this frequency (R. Bristow-Johnson).
function highShelf(hz, dB, fs) {
  const g = 10 ** (dB / 40)
  const c = Math.cos(angle(hz, fs))
  const a = 2 * Math.sqrt(g) * Math.sin(angle(hz, fs)) * Math.SQRT1_2
  const b = g + 1 - (g - 1) * c + a
  return [g * (g + 1 + (g - 1) * c + a), -2 * g * (g - 1 + (g + 1) * c), g * (g + 1 + (g - 1) * c - a), 2 * (g - 1 - (g + 1) * c), g + 1 - (g - 1) * c - a]
    .map((v) => v / b)
}
function bandFilter(hz, width, fs) {
  const r = Math.exp((-Math.PI * width) / fs)
  return [(1 - r * r) * 0.5, 0, 0, -2 * r * Math.cos(angle(hz, fs)), r * r]
}
function peakFilter(hz, dB, fs, sharp = 1.57998) {
  const g = 10 ** (dB / 40)
  const a = Math.sin(angle(hz, fs)) / (2 * sharp) // the Q of the peak
  const c = (-2 * Math.cos(angle(hz, fs))) / (1 + a / g)
  return [(1 + a * g) / (1 + a / g), c, (1 - a * g) / (1 + a / g), c, (1 - a / g) / (1 + a / g)]
}

// A filter by a list of numbers (its answer to one click). The memory is written twice, so the sum runs over one piece.
class LongFilter {
  constructor(taps) {
    this.taps = Float64Array.from(taps) // a multiple of 4
    this.memory = new Float64Array(2 * taps.length)
    this.i = 0
  }
  run(x) {
    const { taps: h, memory: z } = this
    const n = h.length
    const i = (this.i = (this.i || n) - 1)
    z[i] = z[i + n] = x
    let s = 0
    for (let j = 0, k = i; j < n; j += 4, k += 4) {
      s += h[j] * z[k] + h[j + 1] * z[k + 1] + h[j + 2] * z[k + 2] + h[j + 3] * z[k + 3]
    }
    return s
  }
}

// Noise in two bands, 7.3 to 9.3 and 9.3 to 11.2 kHz: over 8 kHz the networks and their filters know nothing, because they
// learned from sound with 16,000 samples in a second. The page says how loud each band is (highOf() in new-voice.js).
// It comes as late as the sound from the microphone filter. `less`: dB that the rest of the sound loses over 7 kHz. Why: research/high-sounds-20261229/README.md
class High {
  // over: how loud the noise is at 11.2 to 13.4 and at 13.4 to 16.5 kHz, dB against the band before: a soft end, not a wall.
  constructor(fs, late, over) {
    this.fs = fs
    this.random = noise(11)
    const taps = 128
    const steps = over ? [[11200, 13400], [13400, 16500]].filter(([, to]) => to < fs * 0.45) : []
    const [first, second, ...more] = [[7300, 9300], [9300, 11200], ...steps].map(([from, to]) => {
      const [a, b] = [from, to].map((hz) => (2 * Math.PI * Math.min(hz, fs * 0.45)) / fs)
      const h = Float64Array.from({ length: taps }, (_, i) => {
        const t = i - taps / 2 || 1e-9
        return ((Math.sin(b * t) - Math.sin(a * t)) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos((2 * Math.PI * t) / taps))
      })
      const size = Math.sqrt(h.reduce((s, v) => s + v * v, 0) / 3) || 1 // the noise has the power 1/3
      return h.map((v) => v / size)
    })
    more.forEach((band, j) => band.forEach((v, i) => (second[i] += v * 10 ** (over[j] / 20))))
    this.bands = [first, second]
    this.filter = new LongFilter(new Float64Array(taps))
    this.waiting = new Float64Array(Math.max(1, late - taps / 2))
    this.i = 0
    this.less = 0
    this.shelf = new Filter([1, 0, 0, 0, 0])
  }
  set(low, high, less) {
    const { taps } = this.filter
    if (less !== this.less) this.shelf.set(highShelf(8000, (this.less = less), this.fs))
    for (let i = 0; i < taps.length; i++) taps[i] = low * this.bands[0][i] + high * this.bands[1][i]
  }
  run(sound, size, loudness) {
    const more = this.waiting[this.i]
    this.waiting[this.i] = this.filter.run(this.random() * size)
    if (++this.i === this.waiting.length) this.i = 0
    return this.shelf.run(sound) + loudness * more
  }
}

// Noise from -1 to 1. The same start gives the same noise, so a text always sounds the same.
function noise(s) {
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) / 4294967296) * 2 - 1
  }
}

// ---- The mouth: from the places of the tongue and the lips to the width of each slice

const TONGUE_AND_LIPS = 'q0 q1 q2 q3 q4 q5 lipAp lipLen tipPlace tipDeg bodyPlace bodyDeg'.split(' ')

class Mouth {
  constructor(slices, tracks, person) {
    Object.assign(this, { larynx: person?.larynx ?? 1, reach: person?.reach ?? 1 })
    const inModel = placeInModel(person)
    this.places = Array.from({ length: slices }, (_, i) => inModel((i + 0.5) / slices))
    this.widths = new Float64Array(slices) // cm; the page draws them
    this.areas = new Float64Array(slices) // cm2: width times width, as if the tube was square
    this.tracks = TONGUE_AND_LIPS.map((name) => tracks[name])
    // The tongue bends the tube in six waves (q0 to q5, cm), less near the two ends.
    this.waves = Array.from({ length: slices }, (_, i) => {
      const u = (this.places[i] - 0.08) / (0.99 - 0.08)
      const taper = u > 0 && u < 1 ? Math.min(1, 4 * u, 6 * (1 - u)) : 0
      return { taper, w: [1, 2, 3, 4, 5, 6].map((k) => Math.cos(k * Math.PI * u)) }
    })
  }
  // At time t. Places go from 0 (vocal folds) to 1 (lips). tip and body: how near the tongue is, 1 = it touches.
  areasAt(t) {
    const { widths, areas, places, larynx, reach } = this
    const n = widths.length
    const now = this.tracks.map((track) => valueAt(track, t))
    const [q0, q1, q2, q3, q4, q5, lips, lipLength, tipPlace, tip, bodyPlace, body] = now
    for (let i = 0; i < n; i++) {
      const x = places[i]
      let d = 1.7 // cm, at rest
      if (x < 0.13) d = (0.5 + (x / 0.13) * 0.1) * larynx // the larynx is narrow
      else if (x < 0.18) d = 0.6 * larynx + ((x - 0.13) / 0.05) * (1.7 - 0.6 * larynx)
      const { taper, w } = this.waves[i]
      d += (q0 * w[0] + q1 * w[1] + q2 * w[2] + q3 * w[3] + q4 * w[4] + q5 * w[5]) * taper * reach
      d = Math.max(0.08, d)
      if (body > 0) d *= Math.max(0, 1 - body * near(x, bodyPlace, 0.11))
      if (tip > 0) d *= Math.max(0, 1 - tip * near(x, tipPlace, 0.06))
      const inLips = Math.min(1, Math.max(0, (i + 1) / n - (1 - lipLength)) * n) // the part of this slice in the lips
      d = d * (1 - inLips) + Math.min(d, Math.max(0, lips)) * inLips
      widths[i] = d
      areas[i] = d * d + 2.5e-5
    }
    return areas
  }
}
// Persons differ more in the length of the throat than in that of the mouth. All places (0 = vocal folds, 1 = lips) are those of
// the tube of this man; `throat` makes the part under 0.524 so many times as long, against the mouth.
const THROAT = 0.524
const throatShare = (r) => (THROAT * r) / (THROAT * r + 1 - THROAT)
const bent = (a, b) => (x) => (x < a ? (x * b) / a : b + ((x - a) * (1 - b)) / (1 - a))
const same = (x) => x
const placeInTube = (person) => (person?.throat ? bent(THROAT, throatShare(person.throat)) : same)
const placeInModel = (person) => (person?.throat ? bent(throatShare(person.throat), THROAT) : same)
// 1 at the place, 0 from `width` away.
const near = (x, place, width) => 1 - halfWave(Math.abs(x - place) / width)

// ---- The audio thread of the browser: it asks for 128 samples each 2.7 ms.
//
// Messages in:  { type: 'play', id, score, names, steps } with empty tracks; { type: 'piece', id, ... } to fill them;
//               { type: 'stop' }
// Messages out: { type: 'state', id, t, diam, velum, voicing }, { type: 'load', ms: time for one second of sound },
//               { type: 'ended', id }

const AHEAD = 5 // steps of 10 ms that must be here after the present one (the next pulse can be 25 ms away)

export class VoiceThread extends (globalThis.AudioWorkletProcessor || Object) {
  constructor() {
    super()
    this.now = null // { id, score, names, steps, ready: steps that are here, voice, stop }
    this.next = null
    this.loudness = 0 // 0 to 1: each sound fades in and out in 10 ms, so there is no click
    this.busy = this.made = this.sincePost = 0
    this.port.onmessage = ({ data }) => this[data.type](data)
  }
  play(message) {
    this.next = { ...message, ready: 0 }
    if (this.now) this.now.stop = true
  }
  stop() {
    this.next = null
    if (this.now) this.now.stop = true
  }
  piece({ id, from, count, rows, firstPulse, slack, level, weights, wide }) {
    const p = [this.next, this.now].find((q) => q && q.id === id)
    if (!p) return
    const { tracks, pulses } = p.score
    p.names.forEach((name, j) => tracks[name].set(rows.subarray(j * count, (j + 1) * count), from))
    pulses.slack.set(slack, firstPulse)
    pulses.level.set(level, firstPulse)
    pulses.weights.set(weights, 5 * firstPulse)
    if (wide) pulses.wide.set(wide, firstPulse)
    p.ready = from + count
  }

  process(_, [[out]]) {
    if (!out) return true
    if (!this.now && this.next && this.next.ready >= Math.min(this.next.steps, 2 * AHEAD)) {
      this.now = this.next
      this.next = null
      this.loudness = 0
    }
    if (this.now) this.render(this.now, out)
    return true
  }
  render(p, out) {
    const began = clock()
    const voice = (p.voice ||= new Voice(sampleRate, p.score))
    const t = voice.sample / sampleRate
    const ended = t >= voice.end
    // When the page is too slow, the voice waits in silence.
    const late = !ended && p.ready < p.steps && t + out.length / sampleRate + AHEAD * STEP > p.ready * STEP
    if (late && !p.stop) return
    if (!ended && !late) for (let i = 0; i < out.length; i++) out[i] = nextSample(voice)
    const fade = (p.stop || voice.end - voice.sample / sampleRate < 0.012 ? -1 : 1) / (0.01 * sampleRate)
    for (let i = 0; i < out.length; i++) {
      this.loudness = Math.max(0, Math.min(1, this.loudness + fade))
      out[i] *= this.loudness
    }
    if (ended || (p.stop && (late || this.loudness === 0))) {
      this.port.postMessage({ type: 'ended', id: p.id })
      this.now = null
    }
    this.report(p.id, voice, clock() - began, out.length)
  }
  // What the page shows: the shape of the mouth 30 times in a second, the work of this thread each second.
  report(id, voice, ms, samples) {
    this.busy += ms
    this.made += samples
    if (this.made >= sampleRate) {
      this.port.postMessage({ type: 'load', ms: this.busy })
      this.busy = this.made = 0
    }
    this.sincePost += samples
    if (this.sincePost < sampleRate / 30) return
    this.sincePost = 0
    const t = voice.sample / sampleRate
    const velum = Math.sqrt(valueAt(voice.score.tracks.velum, t) / 1.2) // 0 = the nose is shut, 1 = open
    const diam = Float32Array.from(voice.mouth.widths)
    this.port.postMessage({ type: 'state', id, t, diam, velum, voicing: voice.folds.voiced })
  }
}
const clock = () => (globalThis.performance || Date).now()

if (globalThis.registerProcessor) registerProcessor('geckospeach', VoiceThread)
