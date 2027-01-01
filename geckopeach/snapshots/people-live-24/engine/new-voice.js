// A trial: the voice of geckospeach.js with two new networks. The use is the same:
//
//   import { NewVoice } from './new-voice.js'
//   const voice = await NewVoice.create({ context }) // an AudioContext, made inside a tap
//   await voice.play(voice.score('Hello there. How are you?'))
//
// Today's voice goes from the plan of the mouth direct to the numbers of the tube. This one has a step between them:
//   1. Times and pitch   a network that reads the whole sentence, forwards and backwards
//   2. The picture       a network makes a picture of the sound: how loud 40 bands of tones are, each 10 ms
//   3. The mouth         today's network, but it also sees this picture
// Then the same tube and folds make the sound. The picture never becomes sound: it only tells the mouth what to do.
// The networks make all pulses of the folds even, more than a person does. The option `folds` changes that by rules (4.).
//
// The three networks learned from the speech of Kokoro-82M (Apache-2.0), voice am_michael. No part of Kokoro is here.
// Records: research/text-20261229/README.md, research/live3-20261229/README.md. Tests: tools/new-voice-check.mjs,
// research/live3-20261229/scripts/. Data: tools/make-new-voice-data.py.
import {
  Geckospeach, Speaker, Tracks, Timer, Sentence, MouthNetwork, VOWELS, VOICED,
  answer, clip, inFours, kindsOfParts, layer, pauseInputsOf, planned, randomFrom, readText, sum, withMatrices,
  CONSONANT,
} from './geckospeach.js?v=20270101words2'

import { CorrectionNet, Corrector } from './correction.js?v=20270101words2'
import { Stops } from './stops.js?v=20270101words2'
import { ReaderMelody } from './reader-melody.js?v=20270101words2'
import { Words, readWords } from './words.js?v=20270101words2'

const STEP = 0.01 // s
const version = '?v=20270101words2' // a new one after each change of this file, of its data or of geckospeach.js
const CORE = new URL('new-voice-core.js' + version, import.meta.url)
const files = {}

export class NewVoice extends Geckospeach {
  // The files, before the first tap. base: address of the folder data/.
  static preload(base = new URL('data/', import.meta.url)) {
    const key = String(base)
    const get = async (name, as) => {
      const answer = await fetch(new URL(name + version, new URL(base, location.href)))
      if (!answer.ok) throw new Error(name + ': ' + answer.status)
      return answer[as]()
    }
    if (!files[key]) {
      files[key] = Promise.all([get('new-voice.json', 'text'), get('new-voice.bin', 'arrayBuffer'), get('words.txt', 'text'),
        get('words-more.txt', 'text'), get('words-letters.bin', 'arrayBuffer')])
        .then(([json, weights, dictionary, ...words]) => {
          const speaker = new NewSpeaker(json, weights, dictionary)
          speaker.addWords(...words)
          speaker.fetch = get
          setTimeout(() => new LongTracks(speaker, speaker.score('Hello there.'), 48000).next(30)) // so the first press is as fast as the next ones
          return speaker
        })
      files[key].catch(() => delete files[key]) // the next call tries again
    }
    return files[key]
  }
  // The own times and melody of a person, if the person has them: one more small file (0.25 MB). score() needs them.
  static async learn(person, base) {
    return (await NewVoice.preload(base)).learn(person)
  }
  // Makes the start of this text before the press, if there is time: then the sound comes 0.1 s sooner, on a slow page more.
  static async prepare(text, { rate = 1, pitch = 1, folds = 'none', person, base } = {}) {
    const speaker = await NewVoice.preload(base)
    if (!speaker.knows(person)) await speaker.learn(person)
    speaker.prepare(text, rate, pitch, folds, person)
  }
  // Rate 1 and pitch 1 are those of the person. folds: see FOLDS. person: see PEOPLE.
  static async create({ context, rate = 1, pitch = 1, folds = 'none', person = 'present', base, destination = context.destination }) {
    const [speaker] = await Promise.all([NewVoice.preload(base), context.audioWorklet.addModule(CORE)])
    await speaker.learn(person)
    const voice = new NewVoice(speaker, context, destination, rate, pitch, 0, { thread: 'geckospeach-long', gain: LOUDNESS })
    return Object.assign(voice, { folds, person, first: START })
  }
  // For another person than in create(), first: await voice.learn(person).
  learn(person) {
    return this.speaker.learn(person)
  }
  score(text, { rate = this.rate, pitch = this.pitch, folds = this.folds, person = this.person } = {}) {
    return this.speaker.score(text, rate, pitch, folds, person)
  }
  reserve(work) {
    return reserveOf(work)
  }
  play(score) {
    this.heardLast = null
    const ended = super.play(score)
    this.heardLast = this.playing
    return ended
  }
  stop() {
    super.stop()
    this.heardLast = null
  }
  tracksOf(score) {
    const { made } = score
    score.made = null // it can be used only one time
    const fs = this.ctx.sampleRate
    return (this.tracks = made?.fs === fs ? made : new LongTracks(score.speaker, score, fs))
  }
  message(m) {
    if (m.type === 'start' && m.id === this.playing?.id) this.playing.start = m.start
    super.message(m)
  }

  // The mouth in the sound that leaves the loudspeaker now, or `ahead` seconds later. null: no sound.
  //   t: time in the score, s. label: the sound there, '' in a pause. strong: 1 in the vowel of a strong syllable.
  //   shut: P, T, K, B, D, G, CH or JH closes the mouth. lips: opening, cm. lipLength: a part of the tube.
  //   tip, body: how near the tongue is, 1 = it touches. velum: 1 = the nose is open.
  mouth(ahead = 0) {
    const p = this.heardLast
    if (!(p?.start >= 0)) return null
    const now = this.ctx.currentTime - (this.ctx.outputLatency || this.ctx.baseLatency || 0) - p.start - LATE
    const { segments, end } = p.score
    if (now > end) return null
    const t = now + ahead
    const { seen, stops, done } = this.tracks
    const at = clip(t / STEP, 0, done - 1)
    const i = Math.floor(at)
    const [lips, lipLength, tip, body, velum] = SEEN.map((name) => {
      const values = seen[name]
      return values[i] + (at - i) * ((values[i + 1] ?? values[i]) - values[i])
    })
    const { p: label = '', strong = 0 } = segments.find((s) => t >= s.t0 && t < s.t1) || {}
    const shut = stops.some((s) => t >= s.from && t < s.open)
    return { t, lips, lipLength, tip, body, velum: Math.sqrt(velum / 1.2), shut, label, strong }
  }
}
const START = 10 // steps in the first piece: so the first sound comes soon
// Steps in the second piece, from the time for the first one, ms. The first piece is the work of 40 later steps, because the
// picture looks 0.6 s ahead. A fast page starts at once. A page that needs a third of the time of the sound or more makes a
// reserve first.
const reserveOf = (work) => clip(Math.ceil(10 * (work / 40 - 3)), 20, 200)
const LOUDNESS = 0.62 // as loud as today's voice
const LATE = 0.011 // s: the filter of the microphone and the limiter
const BREATH = ['asp', 'hf', 'n0', 'n1', 'n2', 'n3', 'n4']
const SEEN = ['lipAp', 'lipLen', 'tipDeg', 'bodyDeg', 'velum']

// Other persons with the same networks: they get another body, in six numbers against the present voice (all 1, soft 0).
//   length: of the tube (1 = 17.5 cm). throat: length of the throat against the mouth. larynx: width of the narrow tube over
//   the folds. reach: how far the tongue moves from its rest. pitch: of the folds. soft: how softly the folds close, dB less
//   at 3 kHz; soft folds also let more breath through. (gain, dB, only makes all persons equally loud.)
// The networks do not know of it: they say the words as always. Why these numbers: research/identity-20261229/README.md
//   rhythm: a person with own times and an own melody; data/new-voice-<rhythm>.json and .bin. The pitch in this file is moved
//   to the middle pitch of the voice that the networks know, and `pitch` puts the folds back: research/woman-20261229/README.md
//   That file can also have own networks for the picture and the mouth, with the tube and the pulses that they learned:
//   research/woman-picture-20261229/README.md
//   softer: [semitones over 100 Hz, dB]: over this pitch the pulses get so many dB weaker for each semitone.
//   reading: 'woman' or 'man': the pauses, the melody and the speed of each sentence as real readers do it; data/new-voice-readers.json and .bin:
//   class Style, research/real-rhythm-20261230/README.md
//   lengths: 'woman' or 'man': the lengths of the sounds as many real readers have them; data/new-voice-lengths.json and .bin:
//   research/lengths-20261230/README.md. chance: a name; persons with another name get other chances for the same text.
//   tune: true: the melody of one reading, drawn from how many readers differ; data/new-voice-tune.json and .bin: reader-melody.js,
//   research/reader-melody-20261231/README.md. It takes the place of the melody of `reading` and of `melody`.
//   back: how near the body of the tongue comes to the soft palate and the throat in the vowels BACK, against that man.
//   hiss: { S: [3, -4], 'T-': [5, 5] }: the noise of single sounds, dB more or less: beside the tube, and through it. A third and a fourth
//   number are for the pulses: voiceMore(). The fifth: dB; what the hiss beside the tube has over this level gets 0.3 times as large. 'T-': a T
//   with no vowel, L, R, W or Y after it, but with one before it ("hat", not "lift"). 'T_': before a pause; 'T.': before a sound without voice. The networks make S
//   beside the tube, but SH, CH, ZH and JH mostly as breath through it. So another tube changes SH and not S:
//   research/woman-repair-20261229/README.md
//   pulses: the own numbers of a person for class Uneven; then the pulses also change with the choice `breath`. leak: dB more breath
//   in the bands n1 to n4 when the voice is weak. creak: { least, dB, breath, top }: single slow pulses at the end of a
//   sentence: creakOf(). Why these numbers: research/woman-folds-20261229/README.md
//   high: the noise over 7 kHz, see highOf(): research/high-sounds-20261229/README.md
//   air: [Hz, dB]: the breath of the folds is so many dB weaker over this frequency. 'vowel' and 'open' in `hiss`: the noise of the lips and the tongue
//   in a sound that has none. high.over: a soft end over 11 kHz. Why: research/real-readers-20261229/README.md
//   hissTop: Hz: over this frequency the hiss of S, F and T falls by 24 dB for each octave; without it 8312, the end of the sound that the networks know.
//   pocket: [cm, cm2]: depth and width of the small pocket beside the larynx (2.2 cm, 0.6 cm2 in the present voice). It takes away the tones round
//   35000 / (4 x depth) Hz: research/men-clear-20261230/README.md
//   source: [Hz, dB, how sharp (Q, 1.58 without it)] of peaks and dips of the folds and their breath only, not of the hiss of S, F or T.
//   colour: [Hz, dB] of peaks and dips that stay the same in all sounds.
//   drift: numbers for class Uneven: each period is a little longer or shorter than the melody says, in slow waves, as in real readers.
//   calm: 0 to 1: with a learned correction, less breath and more pulse over 1 kHz also in the weak voice of vowels, L, R, W, Y, M, N, NG.
//   Why these two, and the numbers of 69 real readers: research/regular-high-20261231/README.md
export const PEOPLE = {
  present: {},
  lower: { length: 1.167, throat: 1.2, larynx: 0.85, reach: 1.1, pitch: 0.85, soft: 0, gain: 2.4 },
  higher: { length: 0.854, throat: 1.15, larynx: 0.88, reach: 1.15, pitch: 1.17, soft: -3, gain: -0.3 },
  // Levels of real readers: research/real-readers-20261229/README.md
  airreal: {"rhythm":"away","length":0.972,"throat":0.9,"pitch":1.78,"gain":-0.5,"pulses":{"weaker":18,"period":0.2,"slow":0.35,"grows":1,"strength":0,"most":3,"edge":6,"full":400},"leak":[12,15,11,2],"hiss":{"SH":[-6,-10.5],"CH":[-5,-9.5],"T-":[3.5,15],"K-":[-3,6],"P-":[-1,3],"D-":[0,9],"TH":[2,7],"F":[-4,0],"Z":[-1,-3,1],"S":[-5.5,-5.5],"DH":[-2,-2,-11,0.01],"D":[-2,-2],"JH":[-4.5,-6],"ZH":[-6,-8],"V":[-5,-5],"T":[-7,-6],"HH":[-6,-6],"K":[-5,-5],"G":[-2,-2],"B":[-3,-3],"P":[-1,-1],"N":[0,4]},"high":{"from":[[6.26,7.08,0.96,0.35,7.62,-67.6],[1.71,8.04,4.86,-0.66,9.24,-63.58]],"sounds":{"open":[-1,-8],"vowel":[-1,-6],"S":[-10,-6],"T-":[13.9,6.9],"D":[3.5,-5.1],"TH":[-1.9000000000000004,-3.0999999999999996],"T":[-8.1,-18.3],"K":[-5.2,-6.5],"DH":[-9.7,-14.9],"Z":[-6,-4],"HH":[-10.8,-14.3],"CH":[-13.4,-23.9,-6],"P":[-4.1,-7.4],"G":[2.4000000000000004,2.4000000000000004],"B":[-4,-12.5],"V":[-5.6,-4.3],"F":[-6.8,-1.2999999999999998],"SH":[-12.5,-21.8,-6],"JH":[-8.4,-15.3,-6],"ZH":[-12.5,-21.8,-6],"N":[5,1],"R":[4,-3],"P-":[0,-6]},"over":[-9,-8]},"hissTop":9600},
  presentreal: {"hiss":{"S":[-7.5,-12],"Z":[-4,-2],"SH":[-10,-10],"ZH":[-7,-7],"CH":[-11,-11],"JH":[-6,-6],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[-3,4],"K-":[-6,2],"D-":[3,8],"P":[-11,-10,0,0,-8],"K":[-8,-6],"B":[-8,-6],"F":[-9,-9],"V":[-8,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-8,-7],"D":[-3,-2],"HH":[-6,-3],"vowel":[-9,-1],"open":[-13,0],"N":[-13,-3],"L":[-15,1],"R":[-11,3]},"source":[[3300,-3],[4700,9],[6500,-14]],"colour":[[6000,-3]],"air":[7500,-13],"hissTop":10000},
  presentreal2: {"hiss":{"S":[-7.5,-12],"Z":[-4,-2],"SH":[-18,-8],"ZH":[-14,-6],"CH":[-16,-8.5],"JH":[-11,-5],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[-3,4],"K-":[-6,2],"D-":[3,8],"P":[-11,-10,0,0,-8],"K":[-8,-6],"B":[-8,-6],"F":[-9,-9],"V":[-8,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-8,-7],"D":[-3,-2],"HH":[-6,-3],"vowel":[-9,-1],"open":[-13,0],"N":[-13,-3],"L":[-15,1],"R":[-11,3]},"source":[[3300,-3],[4700,9],[6500,-14]],"colour":[[6000,-3]],"air":[7500,-13],"hissTop":10000},
  presentfolds: {"hiss":{"S":[-7.5,-12],"Z":[-4,-2],"SH":[-18,-8],"ZH":[-14,-6],"CH":[-16,-8.5],"JH":[-11,-5],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[-3,4],"K-":[-6,2],"D-":[3,8],"P":[-11,-10,0,0,-8],"K":[-8,-6],"B":[-8,-6],"F":[-9,-9],"V":[-8,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-8,-7],"D":[-3,-2],"HH":[-6,-3],"vowel":[-9,-1],"open":[-13,0],"N":[-13,-3],"L":[-15,1],"R":[-11,3]},"source":[[3300,-3],[4700,9],[6500,-14]],"colour":[[6000,-3]],"air":[7500,-13],"hissTop":10000,"pulses":{"weaker":18,"period":0.8,"slow":0.8,"grows":1,"strength":0.3,"most":3,"edge":6,"full":400},"leak":[6,9,6,0]},
  // Clearer men: research/men-clear-20261230/README.md
  presentclear: {"hiss":{"S":[-9,-12],"Z":[-4,-2],"SH":[-18,-8],"ZH":[-14,-6],"CH":[-16,-8.5],"JH":[-11,-5],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[0,8],"K-":[0,7,0,0,-10],"D-":[3,8],"P":[-13,-12,0,0,-8],"K":[-6,-3],"B":[-8,-6],"F":[-9,-9],"V":[-8,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-3,-1,2],"D":[-3,-2],"HH":[-6,-3],"vowel":[-11,-1],"open":[-11,2],"N":[-11,0],"L":[-15,1],"R":[-11,3],"NG":[-11,0],"M":[-11,1],"N_":[-9,0,11],"NG_":[-9,0,11],"M_":[-11,0,10],"N.":[-11,0,4],"NG.":[-11,0,4],"T_":[17,16,0,0,-6],"T.":[4,8,0,0,-10],"K_":[1,8],"P_":[2,8],"Y":[-11,2,3]},"source":[[1500,3.5,1],[3500,-4,2],[5000,9,2.5],[6750,-14,4]],"air":[7500,-13],"hissTop":10000,"pocket":[1.5,0.6],"gain":-0.5},
  presentclearfolds: {"hiss":{"S":[-9,-12],"Z":[-4,-2],"SH":[-18,-8],"ZH":[-14,-6],"CH":[-16,-8.5],"JH":[-11,-5],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[0,8],"K-":[0,7,0,0,-10],"D-":[3,8],"P":[-13,-12,0,0,-8],"K":[-6,-3],"B":[-8,-6],"F":[-9,-9],"V":[-8,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-3,-1,2],"D":[-3,-2],"HH":[-6,-3],"vowel":[-11,-1],"open":[-11,2],"N":[-11,0],"L":[-15,1],"R":[-11,3],"NG":[-11,0],"M":[-11,1],"N_":[-9,0,11],"NG_":[-9,0,11],"M_":[-11,0,10],"N.":[-11,0,4],"NG.":[-11,0,4],"T_":[17,16,0,0,-6],"T.":[4,8,0,0,-10],"K_":[1,8],"P_":[2,8],"Y":[-11,2,3]},"source":[[1500,3.5,1],[3500,-4,2],[5000,9,2.5],[6750,-14,4]],"air":[7500,-13],"hissTop":10000,"pocket":[1.5,0.6],"gain":-0.5,"pulses":{"weaker":18,"period":1.05,"slow":0.8,"grows":1,"strength":0.3,"most":3,"edge":6,"full":400},"leak":[6,9,6,0]},
  lowerclear: {"hiss":{"S":[-16,-14],"Z":[-13,-8],"SH":[-22,-12],"ZH":[-18,-10],"CH":[-21,-12],"JH":[-15,-9],"T-":[8,16,0,0,-10],"T":[-2,-2,0,0,-8],"P-":[-6,1],"K-":[-3,4,0,0,-14],"D-":[1,6],"P":[-19,-18,0,0,-12],"K":[-11,-8],"B":[-12,-10],"F":[-17,-15],"V":[-16,-13],"TH":[-13,-12],"DH":[-13,-11],"G":[-9,-6,2],"D":[-5,-4],"HH":[-9,-7],"vowel":[-17.5,-5],"open":[-16,-2],"N":[-14,-2],"L":[-20,-3],"R":[-19,-3,1.5],"NG":[-14,-2],"M":[-14,-1],"N_":[-12,-2,11],"NG_":[-12,-2,11],"M_":[-14,-2,10],"N.":[-14,-2,4],"NG.":[-14,-2,4],"T_":[13,13,0,0,-10],"T.":[1,5,0,0,-13],"K_":[-2,5],"P_":[-1,5],"Y":[-15,-2,3]},"source":[[1500,2,1],[2300,3,1.3],[4900,14,2.5],[6750,-17,4]],"air":[7500,-15],"hissTop":10000,"pocket":[1.7,0.75],"gain":2.7,"length":1.042,"throat":1.2,"larynx":0.85,"reach":1.15,"pitch":0.78},
  higherclear: {"hiss":{"S":[-9,-10],"Z":[-4,-2],"SH":[-13,-4],"ZH":[-14,-6],"CH":[-12,-4],"JH":[-11,-5],"T-":[11,19,0,0,-6],"T":[2,2,0,0,-3],"P-":[0,8],"K-":[4,12,0,0,-10],"D-":[3,8],"P":[-15,-14,0,0,-8],"K":[-4,-1],"B":[-8,-6],"F":[-9,-9],"V":[-10,-7],"TH":[-6,-6],"DH":[-8,-6],"G":[-3,0,2],"D":[-3,-2],"HH":[-6,-3],"vowel":[-10,-2],"open":[-11,2],"N":[-9,2],"L":[-15,1],"R":[-11,3],"NG":[-11,0],"M":[-9,3],"N_":[-7,1,11],"NG_":[-9,0,11],"M_":[-11,0,10],"N.":[-11,0,4],"NG.":[-11,0,4],"T_":[20,20,0,0,-6],"T.":[7,12,0,0,-10],"K_":[4,12],"P_":[2,8],"Y":[-10,2,5]},"source":[[1700,4,1],[3900,-6,1.6],[5300,9,2.5],[7000,-13,4]],"air":[7500,-13],"hissTop":10000,"pocket":[1.3,0.6],"gain":-1.3,"length":0.854,"throat":1.15,"larynx":0.88,"reach":1.15,"pitch":1.17,"soft":-3},
}
// The same persons with the pauses, the melody and the speed of the sentences from many readers: research/real-rhythm-20261230/README.md
PEOPLE.presentclear = { ...PEOPLE.presentclear, source: [[1500,3.5,1],[3800,-7,3],[5000,10,2.5],[6750,-14,4]] }
PEOPLE.presentclearfolds = { ...PEOPLE.presentclearfolds, source: [[1500,3.5,1],[3800,-7,3],[5000,10,2.5],[6750,-14,4]] }
PEOPLE.woman8 = { ...PEOPLE.airreal, reading: 'woman' }
PEOPLE.man8 = { ...PEOPLE.presentclear, reading: 'man', softer: [5, 1.2] }
PEOPLE.folds8 = { ...PEOPLE.presentclearfolds, reading: 'man', softer: [5, 1.2] }
PEOPLE.lower8 = { ...PEOPLE.lowerclear, reading: 'man', softer: [5, 1.2] }
PEOPLE.higher8 = { ...PEOPLE.higherclear, reading: 'man', softer: [5, 1.2] }
// The same persons with the lengths of the sounds from many readers, and other chances for woman and man: research/lengths-20261230/README.md
PEOPLE.woman9 = { ...PEOPLE.woman8, lengths: 'woman', chance: 'woman' }
PEOPLE.man9 = { ...PEOPLE.man8, lengths: 'man', chance: 'man' }
PEOPLE.folds9 = { ...PEOPLE.folds8, lengths: 'man', chance: 'man' }
PEOPLE.lower9 = { ...PEOPLE.lower8, lengths: 'man', chance: 'man' }
PEOPLE.higher9 = { ...PEOPLE.higher8, lengths: 'man', chance: 'man' }
// To compare: the lengths before, with the same chances
PEOPLE.woman9old = { ...PEOPLE.woman8, chance: 'woman' }
PEOPLE.man9old = { ...PEOPLE.man8, chance: 'man' }
PEOPLE.folds9old = { ...PEOPLE.folds8, chance: 'man' }
PEOPLE.lower9old = { ...PEOPLE.lower8, chance: 'man' }
PEOPLE.higher9old = { ...PEOPLE.higher8, chance: 'man' }
// The man without the repairs of his filters, and the same with the learned correction (correction.js).
PEOPLE.manplain = { reading: 'man', lengths: 'man', chance: 'man', lastValve: true }
PEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }
PEOPLE.mansharp = { ...PEOPLE.manplain, correct: 'sharp' } // with sharper pulses
// The woman without the repairs made by hand. stops, melody: research/text-side-20261231/README.md. correct: research/correction-woman-20261230/check.md (a tube of 33 sections).
PEOPLE.womanplain = { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, reading: 'woman', lengths: 'woman', chance: 'woman', lastValve: true }
PEOPLE.womanstops = { ...PEOPLE.womanplain, stops: 'woman', melody: 0.5 }
PEOPLE.womanboth = { ...PEOPLE.womanstops, length: 33 / 36, correct: 'woman' }
// The man with sharper pulses and the repairs of the text side: research/best-parts-20261231/README.md
PEOPLE.manstops = { ...PEOPLE.mansharp, stops: 'man' }
PEOPLE.manmelody = { ...PEOPLE.mansharp, melody: 0.5 }
PEOPLE.manboth = { ...PEOPLE.mansharp, stops: 'man', melody: 0.5, steady: true }
PEOPLE.womanclear = { ...PEOPLE.womanboth, steady: true, clear: [[3150, 0], [3600, 2], [4000, 4.5], [4450, 3], [4700, 0]] }
// The melody of one reading, from how many readers differ: research/reader-melody-20261231/README.md
PEOPLE.mantune = { ...PEOPLE.manboth, tune: true }
PEOPLE.womantune = { ...PEOPLE.womanclear, tune: true }
PEOPLE.mancalm = { ...PEOPLE.manboth, calm: 0.7 }
PEOPLE.mantunecalm = { ...PEOPLE.mantune, calm: 0.7 }
PEOPLE.womandrift = { ...PEOPLE.womanclear, drift: {"weaker": 20, "period": 0.05, "slow": 0.85, "grows": 1, "strength": 0, "most": 0.15, "keep": 0.9} }
PEOPLE.womantunedrift = { ...PEOPLE.womantune, drift: {"weaker": 20, "period": 0.05, "slow": 0.85, "grows": 1, "strength": 0, "most": 0.15, "keep": 0.9} }
// Questions for yes or no end as readers end them: research/questions-20261231/README.md
PEOPLE.womanask = { ...PEOPLE.womandrift, ask: true }
PEOPLE.manask = { ...PEOPLE.mancalm, ask: true }
// The same, but very short questions are not so low: research/questions2-20261231/README.md
// words: 2: more words with the right sounds: research/words-20270101/README.md
PEOPLE.womanask2 = { ...PEOPLE.womanask, ask: 2, words: 2 }
PEOPLE.manask2 = { ...PEOPLE.manask, ask: 2, words: 2 }
PEOPLE.woman9light = { ...PEOPLE.woman9, hiss: {"SH":[-6,-10.5],"CH":[-5,-9.5],"Z":[-1,-3,1],"S":[-5.5,-5.5],"D":[-2,-2],"JH":[-4.5,-6],"ZH":[-6,-8],"T":[-7,-6],"K":[-5,-5],"G":[-2,-2],"B":[-3,-3],"P":[-1,-1],"N":[0,4]} }
const OPEN = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y'.split(' '))
const NOSE = new Set(['M', 'N', 'NG'])
const WITH_VOICE = new Set([...OPEN, 'B', 'D', 'G', 'V', 'DH', 'Z', 'ZH', 'JH'])
const isOpen = (p) => OPEN.has(p) && !NOSE.has(p)
// A sound with a vowel, L, R, W or Y before it and none after it: the T of "hat", not of "lift" or "tea".
const closesWord = (segments, k) => {
  const [before, { t0, t1 }, next] = [segments[k - 1], segments[k], segments[k + 1]]
  return !!before && before.t1 > t0 - 0.03 && isOpen(before.p) && !(next && next.t0 < t1 + 0.03 && isOpen(next.p))
}
// The numbers of a list such as `hiss` for sound k: 'N_' = an N before a pause, 'N.' = before a sound without voice, 'T-': see above.
const ownOf = (list, segments, k) => {
  const [{ p, t1 }, next] = [segments[k], segments[k + 1]]
  const after = !next || next.t0 > t1 + 0.03 ? '_' : VOICED.has(next.p) ? '' : '.'
  return (after && list[p + after]) || (closesWord(segments, k) && list[p + '-']) || list[p] || (VOWELS.has(p) ? list.vowel : OPEN.has(p) ? list.open : null)
}
const LENGTHS = [[0, 0], [0.1, 0.014], [0.25, 0.028], [0.5, 0.074], [0.75, 0.144], [0.9, 0.193], [1, 0.22]]
const PARTS = [[39, 40], [36, 39], [30, 36], [20, 30], [0, 20]] // of the 40 bands of the picture, for highOf()
const BACK = new Set('AA AO AH OW UH UW ER'.split(' '))
const personOf = (person) => {
  const who = typeof person === 'string' ? PEOPLE[person] : person
  if (!who) throw new Error('person: ' + Object.keys(PEOPLE).join(', '))
  return who
}

// ==== The text, sentence by sentence ====

// It needs no browser. new-voice.json has the same form as man3.json, and `picture`.
export class NewSpeaker extends Speaker {
  constructor(...all) {
    super(...all)
    this.timers = { own: new SentenceTimer(this.timing) }
    this.others = {} // speakers with own networks for the picture and the mouth
    this.lessons = {}
    this.learnedStops = {}
    this.corrections = {}
  }
  knows(person) {
    const who = personOf(person)
    return !!this.timerOf(who) && !(who.words && !this.words) && !(who.correct && !this.correctionOf(who)) && !(who.stops && !this.learnedStops[who.stops])
  }
  // Loads the times and the melody of a person, one time.
  learn(person) {
    const who = personOf(person)
    const { rhythm = 'own' } = who
    if (this.knows(who)) return Promise.resolve()
    return Promise.all([
      who.correct && !this.correctionOf(who) && this.lesson(fileOf(who.correct), (json, weights) => this.addCorrection(json, weights, who.correct)),
      who.stops && !this.learnedStops[who.stops] && this.stopsFile(who.stops),
      this.timers[rhythm] || this.lesson(rhythm, (...files) => this.addRhythm(rhythm, ...files)),
      who.reading && !this.readings && this.lesson('readers', (...files) => this.addReadings(...files)),
      who.tune && !this.tune && this.lesson('tune', (...files) => this.addTune(...files)),
      who.lengths && !this.manyLengths && this.lesson('lengths', (...files) => this.addLengths(...files)),
    ])
  }
  // More words said right, for persons with `words: 2` (words.js).
  addWords(more, letters) {
    this.words = new Words(this.dictionary, more, letters)
  }
  stopsFile(name) {
    this.lessons['stops ' + name] ||= this.fetch(`new-voice-stops-${name}.json`, 'text')
      .then((json) => this.addStops(name, json))
      .catch((e) => {
        delete this.lessons['stops ' + name]
        throw e
      })
    return this.lessons['stops ' + name]
  }
  // The learned times of the stops (stops.js).
  addStops(name, json) {
    this.learnedStops[name] = JSON.parse(json)
  }
  lesson(name, add) {
    const file = 'new-voice-' + name
    this.lessons[name] ||= Promise.all([this.fetch(file + '.json', 'text'), this.fetch(file + '.bin', 'arrayBuffer')])
      .then((files) => add(...files))
      .catch((e) => {
        delete this.lessons[name] // the next call tries again, also after a file that is damaged
        throw e
      })
    return this.lessons[name]
  }
  // The times and the melody of a person. With `reading`: the pauses and the melody come from real readers.
  timerOf({ rhythm = 'own', reading, lengths, melody, tune }) {
    if (tune) {
      const timer = this.timerOf({ rhythm, reading, lengths })
      if (!timer || !this.tune) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} tune`] ||= Object.assign(Object.create(timer), { tune: this.tune, female: reading === 'woman' ? 1 : 0 }))
    }
    if (melody) {
      const timer = this.timerOf({ rhythm, reading, lengths })
      if (!timer) return undefined
      return (this.timers[`${rhythm} ${reading} ${lengths} ${melody}`] ||= Object.assign(Object.create(timer), { older: melody }))
    }
    if (lengths) {
      const timer = this.timerOf({ rhythm, reading })
      if (!timer || !this.manyLengths) return undefined
      const { net, [lengths]: own } = this.manyLengths
      if (!own) throw new Error('lengths: ' + lengths)
      return (this.timers[`${rhythm} ${reading} ${lengths}`] ||= Object.assign(Object.create(timer), { lengths: { net, ...own } }))
    }
    const timer = this.timers[rhythm]
    if (!reading || !timer) return timer
    if (!this.readings) return undefined
    const { pauses, [reading]: own } = this.readings
    if (!own) throw new Error('reading: ' + reading)
    return (this.timers[`${rhythm} ${reading}`] ||= Object.assign(Object.create(timer), pauses, { reading: { ...pauses, ...own } }))
  }
  addTune(json, weights) {
    this.tune = new ReaderMelody(withMatrices(json, weights), readBothWays)
  }
  addLengths(json, weights) {
    this.manyLengths = withMatrices(json, weights)
  }
  // The learned correction of the sound (correction.js).
  // correct: true or the name of another one.
  addCorrection(json, weights, name = true) {
    this.corrections[name] = new CorrectionNet(JSON.parse(json), new Int8Array(weights))
  }
  correctionOf({ correct }) {
    return this.corrections[correct]
  }
  addReadings(json, weights) {
    this.readings = withMatrices(json, weights)
  }
  addRhythm(name, json, weights) {
    const { timing, ...sound } = withMatrices(json, weights)
    this.timers[name] = new SentenceTimer(timing)
    if (sound.mouth) this.others[name] = Object.assign(Object.create(this), sound, { filters: {} })
  }
  score(text, rate = 1, pitch = 1, folds = 'none', person = 'present') {
    const ready = this.ready
    this.ready = null
    if (ready?.name === [text, rate, pitch, folds, JSON.stringify(person)].join()) return ready.score
    return new Score(this, text, rate, pitch, folds, person)
  }
  prepare(text, rate, pitch, folds, person = 'present', fs = 48000) {
    const name = [text, rate, pitch, folds, JSON.stringify(person)].join()
    if (this.ready?.name === name) return
    const score = this.score(text, rate, pitch, folds, person)
    if (score.sentences.length) {
      score.made = new LongTracks(score.speaker, score, fs)
      score.made.prepare()
    }
    this.ready = { name, score }
  }
}

// Paragraphs of a text (an empty line is between them): { index: sentences until now, count, said: words until now }
const paragraphsOf = (text, read) => text.split(/\n\s*\n/)
  .map((part) => read(part).filter(({ end }, i, all) => end !== ',' || i === all.length - 1).length)
  .filter((count) => count).map((count) => ({ index: 0, count, said: new Set() }))

// Only the first sentence is ready at once; more() makes the next one. So a long text starts as soon as a short one.
class Score {
  constructor(speaker, text, rate, pitch, folds, person = 'present') {
    if (!FOLDS[folds]) throw new Error('folds: ' + Object.keys(FOLDS).join(', '))
    const who = personOf(person)
    const timer = speaker.timerOf(who)
    if (!timer) throw new Error('First await learn(person).')
    speaker = speaker.others[who.rhythm] || speaker
    Object.assign(this, { speaker, timer, text, pitch, folds, person: who, slow: 1 / rate, shift: 12 * Math.log2(pitch * (who.pitch ?? 1)) })
    const read = (part) => (who.words ? readWords(part, speaker.words) : readText(part, speaker.dictionary))
    this.phrases = read(text)
    if (timer.tune) this.paragraphs = paragraphsOf(text, read)
    this.sentences = []
    this.segments = []
    this.closings = [] // of the vocal folds, s
    this.end = 0 // s, of the sentences until now
    this.at = 0 // start of the next sentence, steps
    this.steps = 0
    this.more()
  }
  // Seconds of the whole text. It makes all sentences: slow for a long text.
  get duration() {
    while (this.more());
    return this.end
  }
  more() {
    const { phrases, sentences, segments, closings, speaker, timer, at } = this
    if (!phrases.length) return false
    const last = phrases.findIndex((p) => p.end !== ',')
    const part = phrases.splice(0, last < 0 ? phrases.length : last + 1)
    const said = timer.say(part, this.slow, this.shift, { index: sentences.length, before: this.before, style: this.style, chance: this.person.chance, ask: this.person.ask, paragraph: this.paragraphs?.[0] })
    if (this.paragraphs?.length > 1 && this.paragraphs[0].index >= this.paragraphs[0].count) this.paragraphs.shift()
    ;[this.before, this.style] = [said.size, said.style]
    const start = at * STEP
    // Between two sentences the pulses go on; the voice is silent there.
    const next = closings.length ? start + said.closings[0] - 0.004 : 0
    for (let t = closings.at(-1) + 0.01; t < next; t += 0.01) closings.push(t)
    for (const t of said.closings) if (start + t > (closings.at(-1) ?? -1) + 0.002) closings.push(start + t)
    sentences.push({ at, ...said, phrases: part, plan: planned(speaker.vowels, part, said.phones) })
    for (const s of said.phones) segments.push({ ...s, t0: start + s.t0, t1: start + s.t1 })
    this.end = start + said.duration
    this.at += Math.round((said.phones.at(-1).t1 + 0.45 - said.phones[0].t0) / STEP) // 0.45 s between two sentences
    this.steps = phrases.length ? Infinity : Math.ceil(this.end * 100) + 2
    return true
  }
}

class LongTracks extends Tracks {
  constructor(speaker, score, fs) {
    super(speaker, score, fs)
    this.seen = Object.fromEntries(SEEN.map((name) => [name, []])) // for mouth()
    this.sent = { times: 0, stops: 0 }
    const { uneven, more = 0 } = FOLDS[score.folds]
    const { pulses } = score.person
    const own = speaker.voice.folds // the numbers of a voice with own networks
    const corners = FOLDS[score.folds].corners && { ...FOLDS[score.folds].corners, ...own, full: pulses?.full ?? own?.full ?? CORNERS.full }
    // Each person has the pulses of the own pitch: so a high voice is not a tense low one.
    this.higher = (score.person.pitch ?? 1) / (speaker.voice.pitch ?? 1)
    if (score.person.high) this.names.push('high0', 'high1', 'less')
    this.corners = corners ? { ...corners, period: corners.period / this.higher } : null
    if (score.person.correct) this.corrector = new Corrector(speaker.correctionOf(score.person), score.person.clear, score.person.steady ? score.pitch : 1)
    this.creaks = [] // for each sentence: { from, to (s), pulses: number of the pulse -> its time and its level }
    const louder = Object.entries(score.person.hiss ?? {}).some(([key, [, , dB]]) => dB && /[_.]$/.test(key)) // 'N_' has other pulses, also with even folds
    const { drift } = score.person
    if (!(pulses ? more : uneven) && !louder && !drift) return
    this.closings = []
    const numbers = !(pulses ? more : uneven) ? drift ?? EVEN : pulses ? { ...pulses, period: pulses.period * more } : { weaker: uneven }
    this.uneven = new Uneven({ loud: own?.loud, ...numbers }, randomFrom(score.text))
  }
  mouthOf(sentence) {
    return new HearingMouth(this.speaker, sentence, this.speaker.learnedStops[this.score.person.stops])
  }
  // The first message and the first two pieces, for later.
  prepare() {
    const first = this.empty()
    const began = performance.now()
    const pieces = [this.next(START)]
    pieces.push(this.next(reserveOf(performance.now() - began)))
    Object.assign(this, { made: first, pieces })
  }
  empty() {
    if (this.made) return this.made
    this.sent = { times: this.score.closings.length, stops: this.stops.length }
    let { person } = this.score
    const sharp = person.correct && this.speaker.correctionOf(person).sharp // the closing that belongs to the learned correction
    if (sharp) person = { ...person, sharp: { ...sharp, period: sharp.period / this.higher } }
    const own = super.empty(2)
    return { ...own, slices: Math.round(own.slices * (person.length ?? 1)), stops: this.stops.slice(), corners: this.corners, person }
  }
  next(count) {
    if (this.pieces?.length) return this.pieces.shift()
    const { score, sent, names, stops } = this
    // The next sentence must be there a little before the present one ends.
    while (this.done + count + 20 > score.end / STEP && score.more()) this.add(score.sentences.at(-1))
    if (this.uneven) this.moveUntil(this.done + count < score.steps ? (this.done + count) * STEP : Infinity)
    if (this.score.person.stops) this.settleStops(this.done + count + 12)
    const pictures = this.corrector && this.picturesOf(count)
    const high = this.score.person.high && this.highOf(count)
    const piece = super.next(count)
    if (!piece) return null
    if (high) piece.rows.set(high, piece.rows.length - high.length)
    this.forPerson(piece)
    piece.moved = this.uneven && this.closings.slice(piece.firstPulse, this.pulse)
    for (const name of SEEN) {
      const row = names.indexOf(name) * piece.count
      this.seen[name].push(...piece.rows.subarray(row, row + piece.count))
    }
    const { closings, steps } = score
    Object.assign(piece, { times: closings.slice(sent.times), stops: stops.slice(sent.stops), steps })
    this.sent = { times: closings.length, stops: stops.length }
    if (pictures) this.correct(piece, pictures)
    return piece
  }
  // The learned stops until a step: the networks and the audio thread must know them before.
  settleStops(until) {
    const { sentences } = this.score
    for (let k = this.sentence; k < sentences.length && sentences[k].at < until; k++) {
      const at = sentences[k].at * STEP
      for (const s of this.mouths[k]?.moreStops(until - sentences[k].at) ?? []) this.stops.push({ ...s, from: at + s.from, open: at + s.open })
    }
  }
  // The picture of the next steps.
  picturesOf(count) {
    const { sentences, steps } = this.score
    let k = this.sentence
    const all = []
    for (let i = this.done; i < Math.min(this.done + count, steps); i++) {
      while (k + 1 < sentences.length && i >= sentences[k + 1].at) k++
      all.push(this.mouths[k].picture.at(Math.min(i - sentences[k].at, this.mouths[k].steps - 1)))
    }
    return all
  }
  // The learned correction of the pulses and the noise. It is ready 0.42 s after the steps: `known` tells the audio thread how far it may go.
  correct(piece, pictures) {
    const { corrector, names, closings } = this
    const { rows, count, from, firstPulse, slack, level, steps } = piece
    const row = Object.fromEntries(names.map((name, j) => [name, j * count]))
    pictures.forEach((picture, c) => corrector.addStep(picture, (name) => rows[row[name] + c]))
    const { calm } = this.score.person
    slack.forEach((v, k) => corrector.addPulse(closings[firstPulse + k], v, level[k], calm ? calm * this.openAt(closings[firstPulse + k]) : 0))
    const last = from + count >= steps
    piece.correction = corrector.next(last)
    piece.known = last ? from + count : Math.max(0, Math.floor((closings[corrector.done] ?? 0) / STEP) - 9)
  }
  // 1 in a vowel, L, R, W, Y, M, N or NG, 0 in all other sounds; 20 ms between them. After a sound without voice it starts 30 ms later: there the breath belongs to the sound before.
  openAt(t) {
    const { segments } = this.score
    let size = 0
    for (const [k, { p, t0, t1 }] of segments.entries()) {
      if (!OPEN.has(p) || t < t0 - 0.02 || t > t1 + 0.02) continue
      const [before, after] = [segments[k - 1], segments[k + 1]]
      const joined = (s, gap) => s && Math.abs(gap) < 0.005 && OPEN.has(s.p)
      const start = joined(before, before?.t1 - t0) ? 1 : (t - t0 - (before && !WITH_VOICE.has(before.p) ? 0.03 : 0)) / 0.02
      const end = joined(after, after?.t0 - t1) ? 1 : (t1 - t) / 0.02
      if (t >= t0 && t <= t1) size = Math.max(size, clip(Math.min(start, end), 0, 1))
    }
    return size
  }
  // What another person changes in the tracks. S and SH: their colour comes from the space before the tongue, so a shorter
  // mouth has higher ones. The breath: soft folds let more air through, 0.4 dB for each dB of `soft`.
  forPerson(piece) {
    const { rows, count } = piece
    const { length = 1, soft = 0, back = 1, hiss, leak, creak, softer } = this.score.person
    const change = (names, f) => {
      for (const name of names) {
        const row = this.names.indexOf(name) * count
        for (let i = row; i < row + count; i++) rows[i] = f(rows[i])
      }
    }
    if (length !== 1) change(['pk', 'fc'], (hz) => hz / length)
    if (soft) change(BREATH, (ln) => ln + (0.4 * soft) / 8.686)
    if (hiss) this.setHiss(rows, count, hiss)
    if (softer) this.softenHigh(piece, softer)
    if (leak && this.uneven) this.letLeak(piece, leak)
    if (creak?.tight && this.creaks.length) {
      const [low, high] = this.outputs[20].range
      const { slack, firstPulse } = piece
      for (const [k, v] of slack.entries()) if (this.inCreak(firstPulse + k)) slack[k] = low + (high - low) / (1 + Math.exp(creak.tight) * ((high - low) / (v - low) - 1))
    }
    if (back !== 1) this.moveBack(rows, count, back)
  }
  // How loud the noise over 7 kHz is (class High in the core), ln, for the next steps: first all values of the lower band, then
  // those of the upper one, then dB that the rest of the sound loses there. The picture ends at 8 kHz, but it says how much comes after it. high: { from: for each band the
  // weights of five parts of the picture and a constant, dB; sounds: { S: [dB, dB, less], ... } more or less }. In `sounds`:
  // 'vowel', 'open' (M N L R W Y) and 'T-', as for hiss.
  highOf(count) {
    const { score, mouths, done } = this
    const { from: weights, sounds } = score.person.high
    count = Math.min(count, score.steps - done)
    if (!(count > 0)) return null
    const rows = new Float32Array(3 * count)
    const { sentences, segments } = score
    for (let i = 0; i < count; i++) {
      const step = done + i
      const s = Math.max(0, sentences.findLastIndex(({ at }) => at <= step))
      const mouth = mouths[s]
      const k = step - sentences[s].at
      let sizes = [-120, -120]
      if (mouth && k < mouth.steps) {
        const bands = mouth.picture.at(k)
        const parts = PARTS.map(([a, b]) => sum(Array.from(bands.slice(a, b), (v) => Math.max(v, -6))) / (b - a))
        sizes = weights.map((w) => sum(parts.map((v, j) => v * w[j])) + w[5])
      }
      const t = step * STEP
      let more = [0, 0, 0]
      let all = 0
      for (const [n, { t0, t1 }] of segments.entries()) {
        if (t1 + 0.01 < t || t0 - 0.01 > t) continue
        const own = ownOf(sounds, segments, n) || []
        const part = clip(Math.min(t - t0, t1 - t) / 0.02 + 0.5, 0, 1)
        more = more.map((v, j) => v + part * (own[j] ?? 0))
        all += part
      }
      for (const j of [0, 1]) rows[j * count + i] = Math.max(-14, (sizes[j] + more[j] / Math.max(1, all)) / 8.686)
      rows[2 * count + i] = more[2] / Math.max(1, all)
    }
    return rows
  }
  // The learned level of a vowel grows with its pitch, also over the pitch that the networks know.
  softenHigh({ level, weights, firstPulse }, [from, less]) {
    const { sentences, closings } = this.score
    let s = 0
    for (let k = 0; k < level.length; k++) {
      const n = firstPulse + k
      if (n < 1) continue
      while (s + 1 < sentences.length && sentences[s + 1].at * STEP <= closings[n]) s++
      const semitones = -12 * Math.log2(100 * (closings[n] - closings[n - 1])) - sentences[s].shift
      const minus = (less * Math.max(0, Math.min(semitones, 20) - from)) / 8.686
      level[k] -= minus
      for (let j = 5 * k; j < 5 * k + 5; j++) weights[j] *= Math.exp(-minus)
    }
  }
  // Weak folds do not close, so more air goes through: `leak` dB more breath from 10 dB under the loud voice on, nothing in the
  // loud voice and in the voice of a closed mouth. The same beside a sound without voice, where the folds go apart. But not in the first 30 ms after
  // such a sound: the networks give that breath. In a creak they stay closed between two pulses: less breath.
  letLeak({ rows, count, level, firstPulse }, leak) {
    const { sentences, segments, person } = this.score
    const bands = leak.map((dB, k) => [this.names.indexOf('n' + (k + 1)) * count, dB / 8.686])
    const from = this.done - count
    let pulse = firstPulse - 1
    for (let i = 0; i < count; i++) {
      const t = (from + i) * STEP
      while (pulse + 1 < firstPulse + level.length && this.closings[pulse + 1] <= t) pulse++
      if (pulse >= firstPulse) this.lastLevel = level[pulse - firstPulse]
      const creak = this.creaks.find((c) => c && t >= c.from && t < c.to)
      const sentence = sentences.findLast(({ at }) => at <= from + i)
      const sound = segments.findLast((s) => s.t0 <= t)
      if (!sentence || !sound || t > sound.t1 || !OPEN.has(sound.p)) continue
      const quiet = 8.686 * (this.uneven.loud - (this.lastLevel ?? -12))
      const own = t - sentence.at * STEP
      const weak = clip(Math.min((quiet - 2) / 8, (30 - quiet) / 6), 0, 1)
      const before = segments[segments.indexOf(sound) - 1]
      const after = before && !VOICED.has(before.p) && before.t1 > sound.t0 - 0.03 ? clip((t - sound.t0) / 0.03 - 1, 0, 1) : 1
      const part = after * Math.max(weak, edgeAt(sentence, own)) * voiceAt(sentence, own)
      for (const [row, more] of bands) rows[row + i] += creak ? person.creak.breath / 8.686 : part * more
    }
  }
  // At the end of a sentence a woman's folds often go over to single pulses, 11 to 20 ms from each other, with the folds
  // closed between them. Not in each sentence, and only where the pitch is low. LENGTHS: how long, s, in what
  // part of the sentences of af_heart at the most. Here: which pulses of the plan sound, when and how loud; the others are silent.
  creakOf({ at, phones }, first, { least, dB, falls = 8 }) {
    const { closings } = this.score
    const random = (this.chance ||= randomFrom('creak ' + this.score.text))
    const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    const start = at * STEP
    const last = phones.findLastIndex(({ p }) => OPEN.has(p))
    const chance = random()
    if (last < 0) return null
    let run = last
    while (run > 0 && OPEN.has(phones[run - 1].p) && phones[run - 1].t1 > phones[run].t0 - 0.01) run--
    const end = phones[last].t1
    const long = Math.min(LENGTHS.reduce((s, [part, length], k) => (chance > part ? onLine(LENGTHS[k], LENGTHS[k + 1], chance) : s), 0), 0.6 * (end - phones[run].t0))
    if (long < least) return null
    const own = closings.slice(first).findIndex((t) => t > start + end + 0.02)
    const periods = closings.slice(first + 1, own < 0 ? undefined : first + own).map((t, i) => t - closings[first + i])
    const usual = periods.slice().sort((a, b) => a - b)[periods.length >> 1]
    const pulses = new Map()
    const [from, to] = [start + end - long, start + end + 0.005]
    let n = first + closings.slice(first).findIndex((t) => t >= from)
    if (!(closings[n + 1] - closings[n] > 1.15 * usual)) return null
    let move = 0
    while (closings[n] < to && n + 4 < closings.length) {
      const rel = clip((closings[n] - from) / long, 0, 1)
      const period = closings[n + 1] - closings[n]
      const next = clip(Math.round((0.011 + 0.007 * rel) * Math.exp(0.25 * normal()) / period), 2, 4)
      const time = closings[n] + move
      move = clip(0.2 * normal(), -0.35, 0.35) * period
      const until = closings[n + next] + move
      const nose = NOSE.has(phones.findLast((s) => start + s.t0 <= time)?.p) ? 6 : 0 // weaker with a shut mouth
      pulses.set(n, { time, level: this.uneven.loud + (dB - falls * rel - nose + normal()) / 8.686 })
      const shut = Math.min(0.0055, 0.5 * (until - time)) // the pulse has the length of a usual one, then the folds stay closed
      for (let k = 1; k < next; k++) pulses.set(n + k, { time: time + shut + ((k - 1) * (until - time - shut)) / (next - 1), level: -30 })
      n += next
    }
    return { from, to: closings[n], pulses }
  }
  // The noise of single sounds, dB more or less: [beside the tube, through the tube], in 20 ms round their start and their end.
  setHiss(rows, count, hiss) {
    const from = (this.done - count) * STEP
    const row = (name) => this.names.indexOf(name) * count
    const { segments } = this.score
    for (const [k, { t0, t1 }] of segments.entries()) {
      const own = ownOf(hiss, segments, k)
      if (!own || t1 + 0.01 < from || t0 - 0.01 > from + count * STEP) continue
      const [beside, through, , , most] = own
      const changes = [[row('fout'), beside], ...[...BREATH, 'fr'].map((name) => [row(name), through])]
      for (let i = 0; i < count; i++) {
        const t = from + i * STEP
        const part = clip(Math.min(t - t0, t1 - t) / 0.02 + 0.5, 0, 1)
        for (const [at, dB] of changes) rows[at + i] += (part * dB) / 8.686
        const over = rows[changes[0][0] + i] - most / 8.686
        if (over > 0) rows[changes[0][0] + i] -= part * 0.7 * over
      }
    }
  }
  // The third number of `hiss`: dB more or less for the pulses of the folds in this sound; the fourth: how much later, s. As ln.
  voiceMore(time) {
    const { hiss } = this.score.person
    if (!hiss) return 0
    let all = 0
    const { segments } = this.score
    for (const [k, { p, t0, t1 }] of segments.entries()) {
      const [, , dB, late = 0] = (hiss[p + '_'] || hiss[p + '.'] ? ownOf(hiss, segments, k) : hiss[p]) || []
      if (dB && t0 + late - 0.01 < time && time < t1 + late + 0.01) all += clip(Math.min(time - t0 - late, t1 + late - time) / 0.02 + 0.5, 0, 1) * dB
    }
    return all / 8.686
  }
  // In 40 ms from the sound before to the vowel, and back. Beside K, G and NG all of it is in the vowel: they need the tongue.
  moveBack(rows, count, back) {
    const row = this.names.indexOf('bodyDeg') * count
    const from = (this.done - count) * STEP
    const { segments } = this.score
    segments.forEach(({ p, t0, t1 }, k) => {
      if (!BACK.has(p) || t1 + 0.02 < from || t0 - 0.02 > from + count * STEP) return
      const late = (s) => (/^(K|G|NG)$/.test(s?.p) ? 0 : 0.5)
      const [start, end] = [late(segments[k - 1]), late(segments[k + 1])]
      for (let i = 0; i < count; i++) {
        const t = from + i * STEP
        rows[row + i] *= 1 - (1 - back) * clip(Math.min((t - t0) / 0.04 + start, (t1 - t) / 0.04 + end), 0, 1)
      }
    })
  }
  pulseWeights(Rd, logA, period) {
    const tight = this.creaks.length && this.inCreak(this.pulse) ? this.score.person.creak.tight ?? 0 : 0
    return super.pulseWeights(Rd - tight, logA, period * this.higher)
  }
  inCreak(n) {
    return this.creaks.some((c) => c && c.pulses.has(n))
  }
  // Moves each closing of the folds a little, until time t (s) and one more: the period of a pulse ends at the next one.
  // How much depends on the loudness of the voice at this pulse, so the networks go at most one period further.
  moveUntil(t) {
    const { sentences, closings } = this.score
    for (let n = this.closings.length; n < closings.length && !(this.closings[n - 1] > t); n++) {
      const s = Math.max(0, sentences.findLastIndex(({ at }) => at * STEP <= closings[n]))
      const at = Math.max(0, closings[n] / STEP - sentences[s].at)
      const i = Math.floor(at)
      const voiced = voiceAt(sentences[s], at * STEP) > 0.5
      const [a, b] = voiced ? [i, i + 1].map((k) => this.mouths[s].smooth(k)[21]) : [0, 0]
      const level = a + (at - i) * (b - a)
      const edge = this.uneven.edge && this.uneven.edge * edgeAt(sentences[s], at * STEP)
      const { late, stronger } = this.uneven.next(closings[n] - closings[n - 1], level - edge / 8.686, voiced)
      if (this.score.person.creak) {
        const creak = (this.creaks[s] ??= this.creakOf(sentences[s], n, this.score.person.creak) || false)
        const single = creak && creak.pulses.get(n)
        if (single) {
          this.closings.push(single.time)
          creak.top ??= level + (this.score.person.creak.top ?? 99) / 8.686
          this.stronger.push(Math.min(single.level, creak.top) - level)
          continue
        }
      }
      this.closings.push(closings[n] + late)
      this.stronger.push(stronger + this.voiceMore(closings[n]))
    }
  }
}

// ==== 1. Times and pitch ====

// A network that reads a sentence in both directions (GRU): rows = the inputs of all sounds or syllables, in their order.
export function readBothWays(net, rows) {
  let now = rows.map((x) => layer(net.first, x).map(Math.tanh))
  for (const [forwards, backwards] of net.layers) {
    const a = readOneWay(forwards, now)
    const b = readOneWay(backwards, now.slice().reverse()).reverse()
    const half = a[0].length
    now = now.map((h, i) => h.map((v, k) => v + (k < half ? a[i][k] : b[i][k - half])))
  }
  return now.map((h, i) => {
    const direct = layer(net.direct, rows[i])
    return layer(net.last, h).map((v, k) => v + direct[k])
  })
}
// memory: what it knows of the sentence until here. Gates from 0 to 1 say how much of it to take, and how much to keep.
function readOneWay({ input, gates, state }, rows) {
  const size = state.rows
  const part = (v) => 1 / (1 + Math.exp(-v))
  let memory = new Float64Array(size)
  return rows.map((x) => {
    const seen = layer(input, x)
    const gate = layer(gates, memory).map((v, k) => part(v + seen[k]))
    const taken = layer(state, memory.map((v, k) => v * gate[size + k]))
    return (memory = memory.map((v, k) => {
      const fresh = Math.tanh(seen[2 * size + k] + taken[k])
      return (1 - gate[k]) * v + gate[k] * fresh
    }))
  })
}

// How far the pitch is on its way up, at four points of a syllable: the last strong one, a weak one after it, the last one, and a last one that is strong.
const UP = { strong: [0.08, 0.05, 0.09, 0.12], weak: [0.35, 0.35, 0.35, 0.35], last: [0.55, 0.8, 1, 1], alone: [0, 0.1, 0.7, 1] }
const HIGHEST = 10 // semitones over the middle of the person, for the end of a very short question
// The melody and the pauses of real readers (`reading` in the data of a person). A mean of many readings is flat. So first comes the style of
// this reading of the sentence: height, width, start against end, last syllable, speed; a part of it follows from the text, the rest is chance, as
// large as readers have it. The network then makes the melody that belongs to this style. The same text always gives the same chance.
// Why, and all numbers: research/real-rhythm-20261230/README.md
class Style {
  constructor(reading, s, { index, before, style: old, chance = '', ask }) {
    const { style, life } = reading
    const text = `style ${index} ${chance}` + s.words.map((w) => w.text).join(' ')
    const chances = (random) => () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    this.normal = chances(randomFrom(text))
    Object.assign(this, { reading, s, ofWords: chances(randomFrom('words ' + text)) })
    const usual = layer(style.usual, styleInputs(s, index, before ?? null))
    // Two neighbours are a little alike: `keep`.
    this.chance = style.keep.map((k) => this.normal() * Math.sqrt(1 - k * k)).map((v, j) => clip(v + (old ? style.keep[j] * old[j] : 0), -2, 2))
    // 1 = the SD of the readers. A statement that goes up at its end sounds unfinished: no chance for more than RISE.
    const RISE = s.words.at(-1).end === '?' ? 2 : 0.5
    this.values = Array.from(layer(style.together, this.chance), (v, j) => clip(usual[j] + life[j] * Math.min(v, j === 2 || j === 3 ? RISE : 2), -2, 2))
    this.slow = Math.exp(style.speed * this.values[4])
    // A question for yes or no goes up in its last syllable: semitones from the first to the last point. Not "tea or coffee?".
    const question = ['yn', 'say'].includes(kindsOfParts(s.words).at(-1)) && !s.words.some((w) => w.text.toLowerCase() === 'or')
    this.rise = question ? (reading.rise ?? 0) : 0
    if (!ask) return
    this.again = ask > 1
    this.asks = chances(randomFrom('ask ' + text))
    // "..., isn't it?": readers go up in 7 of 10.
    const kind = kindsOfParts(s.words).at(-1)
    this.tag = kind === 'tag'
    this.least = kind === 'yn' ? 1.5 : 4 // semitones. "You sold the car?": only the rise says that this is a question.
    if (this.tag && randomFrom('tag ' + text)() < 0.7) this.rise = reading.rise ?? 0
  }
  // The end of a question for yes or no: low in the last strong syllable, then up to the end. Readers do this in 3 of 4 such questions, each
  // time with another height and another size. Changes `pitch` from the last strong syllable on; units of 3 semitones.
  goUp(pitch) {
    const { syllables, words } = this.s
    const n = syllables.length - 1
    let from = n
    while (from > 0 && from > n - 3 && !syllables[from].accent) from--
    if (!syllables[from].accent) from = Math.max(0, n - 1)
    let middle = from ? sum(pitch.slice(0, from).map(sum)) / from / 4 : 0
    const [a, b] = [0, 0].map(() => clip(this.asks(), -1.8, 1.8))
    const after = !this.tag && (words.at(-2)?.end || words.at(-3)?.end) // "..., please?": a smaller rise
    const end = Math.max(1.5, 4 + 3 * a)
    let size = Math.max(this.least, ((from < n ? 7.2 : 5.6) + 3.5 * (0.4 * a + 0.9 * b)) * (after ? 0.75 : 1))
    // One to three words ("Yes?", "Are you ready?"): readers start near their middle and stay as loud as before. Our voice gets soft under it.
    if (this.again && words.length < 4) {
      const low = Math.max(0, 3 * middle + end - size)
      size = Math.min(size, Math.max(4, HIGHEST - low))
      middle = (low + size - end) / 3
    }
    for (let i = from; i <= n; i++) {
      const part = i === n ? (from === n ? UP.alone : UP.last) : i === from ? UP.strong : UP.weak
      pitch[i] = part.map((v) => middle + (end - size * (1 - v)) / 3)
    }
  }
  // ln: how much longer or shorter each word is than usual, by chance.
  wordLengths({ word = 0, small = word }) {
    return this.s.words.map((w) => clip(this.ofWords(), -1.8, 1.8) * (w.func ? small : word))
  }
  pause(input) {
    const { pauseLength, pauseSpread, most } = this.reading
    return Math.min(most * 10, Math.exp(layer(pauseLength, input)[0] + pauseSpread * clip(this.normal(), -1.5, 1.5)))
  }
  // Four values for each syllable. A strong word gets a little more or less than usual.
  melody(inputs) {
    const { pitch, weight, width, move, strong } = this.reading // move: the movement inside a syllable; strong: more pitch on strong syllables
    const { syllables } = this.s
    const rows = inputs.map((x, i) => [...x, ...this.values.slice(0, 4), syllables[i].accent * clip(this.normal(), -2, 2) * weight])
    const out = readBothWays(pitch, rows)
    const middle = sum(out.map(sum)) / out.length / 4
    return out.map((y, i) => {
      const own = sum(y) / 4
      const mean = middle + width * (own - middle) + strong * (syllables[i].accent - 0.5)
      const up = i === out.length - 1 ? this.rise / 3 : 0
      return y.map((v, j) => mean + width * move * (v - own) + up * (j / 3 - 0.5))
    })
  }
}
// What the style of a sentence can depend on: its length, its place in the text, what kind of sentence it is. before: syllables of the sentence before it.
const styleSize = (v, most) => Math.min(v, most) / most
export function styleInputs({ syllables, words, pauses }, place, before) {
  const n = syllables.length
  const first = words[0].text.toLowerCase()
  const mark = words.at(-1).end
  const commas = words.slice(0, -1).filter((w) => w.end).length
  const yes = (test) => (test ? 1 : 0)
  return [
    styleSize(n, 5), styleSize(n, 12), styleSize(n, 30), styleSize(n, 60), styleSize(commas, 1), styleSize(commas, 4), styleSize(sum(pauses), 3),
    syllables.reduce((a, s) => a + s.accent, 0) / n, yes(mark === '?'), yes(mark === '!'), yes(/^(who|what|where|when|why|how|which)$/.test(first)),
    yes(/^(and|but|so|or|then)$/.test(first)), yes(/^(i|you|we|my|your)$/.test(first)), yes(place === 0), styleSize(place, 3), before === null ? 0 : styleSize(before, 20),
  ]
}

const FRAME = 0.0125 // s, the steps of the pitch in the speech that the networks learned
const EARLY = 0.004 // s
const RIME = [0.04, 0.35, 0.65, 0.96] // the four points of the pitch in a syllable

// "Eggs, milk, bread, and butter": the commas beside an item of one or two words, if the sentence has not more than 14 words. Readers pause there
// more often than the network thinks: research/real-rhythm-20261230/README.md, section 19.
function commasOfShortList(words) {
  if (words.length > 14) return []
  const marks = words.flatMap((w, i) => (w.end && i < words.length - 1 ? [i] : []))
  const size = (k) => (k > 0 && k < marks.length ? marks[k] - marks[k - 1] : k === 0 ? marks[0] + 1 : 9)
  return marks.length < 2 ? [] : marks.filter((_, k) => Math.min(k ? size(k) : 9, size(k + 1)) <= 2)
}

class SentenceTimer extends Timer {
  pauseWishes(inputs, words) {
    if (!inputs.length) return []
    const { limitAtMark = 0, limitInList = limitAtMark } = this // more is needed for a pause at a mark
    const inList = limitInList === limitAtMark ? [] : commasOfShortList(words)
    return readBothWays(this.pause, inputs).map(([v], i) => (words[i].end ? v - (inList.includes(i) ? limitInList : limitAtMark) : v))
  }
  // Of each sound, s. A consonant takes half of a change of the speed.
  lengthsOf(s, slow, style) {
    const half = (s, i, slow) => Math.pow(slow, s.phones[i].role === 1 ? 1 : 0.5)
    if (!this.lengths) return readBothWays(this.length, s.phoneInputs()).map(([v], i) => 0.08 * half(s, i, slow) * Math.exp(0.5 * v))
    // `lengths` of a person: a network that learned from many readers also how a quick reader divides the time. So most of the speed is an input.
    const { net, female, speed, life } = this.lengths
    const own = clip(Math.log(slow), -0.25, 0.25)
    const rest = slow / Math.exp(own)
    const words = style ? style.wordLengths(life) : s.words.map(() => 0)
    return readBothWays(net, s.phoneInputs().map((x) => [...x, (speed + own) / 0.2, female])).map(([v], i) =>
      (0.08 / this.slower) * half(s, i, rest) * Math.exp(0.5 * v + words[s.phones[i].word]))
  }
  // One sentence -> { phones: [{ p, t0, t1, strong }], closings (s), duration (s), voiced, levels }.
  // slow: 1 = the speed of the learned speech, less is faster; shift: semitones. place: { index, before (syllables), style } of the sentence before.
  say(phrases, slow, shift, place = { index: 0 }) {
    const words = phrases.flatMap((p) => p.words.map((w, i) => ({ ...w, end: i === p.words.length - 1 ? p.end : '' })))
    const pauses = this.pausesOf(words)
    const s = new Sentence(words, pauses)
    const style = this.reading && new Style(this.reading, s, place)
    if (style) slow *= style.slow

    const lengths = this.lengthsOf(s, slow, style)
    const pauseInputs = pauseInputsOf(words)
    let t = 0.0475
    const phones = s.phones.map((q, i) => {
      const strong = q.role === 1 ? s.syllables[q.syllable].accent : 0
      const o = { p: q.p, t0: t, t1: (t += Math.max(0.02, lengths[i])), strong }
      if (pauses[q.word] && s.phones[i + 1] && s.phones[i + 1].word !== q.word) {
        const usual = 0.1 * slow * (style ? style.pause(pauseInputs[q.word]) : Math.exp(answer(this.pauseLength, pauseInputs[q.word])[0]))
        const breath = !style && s.syllables.length > 28 && s.syllablesSincePause(q.word) > 10
        t += Math.max(breath ? 0.28 * slow : 0.05, usual)
      }
      return o
    })

    // Pitch: four values for each syllable, in units of three semitones.
    const lengthOf = s.syllables.map((y) => phones[y.phones.at(-1)].t1 - phones[y.phones[0]].t0)
    const inputs = s.pitchInputs(lengthOf)
    let pitch = style ? style.melody(inputs) : readBothWays(this.pitch, inputs)
    // A part of the older melody, in the units of the readers. Not in a question for yes or no: the older melody ends each sentence low.
    if (this.tune) {
      const paragraph = place.paragraph ?? { index: 0, count: 1, said: new Set() }
      const drawn = this.tune.melody(s, inputs, paragraph, randomFrom(`tune ${place.index} ${place.chance ?? ''} ` + s.words.map((w) => w.text).join(' ')), this.female)
      // In a question for yes or no it goes up too seldom: the melody of `reading` stays there.
      if (style.rise) this.tune.heard(pitch, paragraph)
      else pitch = drawn
    }
    if (style && this.older && !this.tune && !style.rise) {
      const older = readBothWays(this.pitch, inputs)
      const up = (this.higher - this.reading.middle) / 3
      pitch = pitch.map((four, k) => Array.from(four, (v, j) => v + this.older * (older[k][j] + up - v)))
    }
    if (style?.asks && style.rise) style.goUp(pitch)
    const points = s.syllables.flatMap((y, k) => {
      const from = y.vowel >= 0 ? y.vowel : y.phones[0]
      let to = from
      while (to < y.phones.at(-1) && /^(M|N|NG|L|R)$/.test(phones[to + 1].p)) to++
      const a = phones[from].t0
      const b = phones[to].t1
      return RIME.map((f, j) => [a + (b - a) * f, shift + (style ? this.reading.middle : this.higher) + 3 * pitch[k][j]])
    })
    const levels = this.levelsOf(s, phones, inputs, pitch)

    for (const o of phones) Object.assign(o, { t0: o.t0 * this.slower, t1: o.t1 * this.slower })
    for (const o of [...points, ...levels]) o[0] *= this.slower
    const duration = phones.at(-1).t1 + 0.12
    return { phones, duration, levels, shift, points, pauses, size: s.syllables.length, style: style?.chance, ...this.pulsesOf(phones, points, duration) }
  }

  // How loud each vowel is against the others: [middle of the vowel (s), units of 10 dB].
  levelsOf(s, phones, inputs, pitch) {
    const mean = pitch.map((y) => sum(y) / 4)
    const middle = sum(mean) / mean.length
    const near = (v) => (v === undefined ? 0 : v - middle)
    const rows = inputs.map((x, i) => {
      const vowel = s.phones[s.syllables[i].vowel]?.p
      return [...x, ...[...VOWELS].map((v) => (v === vowel ? 1 : 0)), ...pitch[i].map(near), near(mean[i - 1]), near(mean[i + 1])]
    })
    const level = readBothWays(this.level, rows)
    const own = s.syllables.flatMap(({ vowel }, i) => (vowel < 0 ? [] : [[phones[vowel], level[i][0]]]))
    const center = (list) => list.map((v) => v - sum(list) / list.length)
    const usual = center(own.map(([, v]) => v)).map((v, i) => (4 * clip(v, -3, 3) + this.vowelLevel[own[i][0].p]) / 10)
    return center(usual).map((v, i) => [(own[i][0].t0 + own[i][0].t1) / 2, v])
  }

  // The times when the folds close, and where there is a voice (0 or 1, each 12.5 ms). In a sound without voice the pitch
  // goes in a straight line to the next voice. Here all periods are regular: the networks learned with such times.
  pulsesOf(phones, points, duration) {
    const voiced = []
    const known = [] // [s, Hz]
    let k = 0
    let j = 0
    for (let i = 0; i < Math.floor(duration / FRAME) + 2; i++) {
      const t = (i + 0.5) * FRAME - EARLY
      while (k < phones.length - 1 && phones[k + 1].t0 <= t) k++
      while (j < points.length - 2 && points[j + 1][0] < t) j++
      const { p, t0, t1 } = phones[k]
      voiced.push(t >= t0 && t < t1 && VOICED.has(p) ? 1 : 0)
      if (voiced[i]) known.push([t, 100 * 2 ** (onLine(points[j], points[j + 1], t) / 12)])
    }
    if (!known.length) known.push([0, 100]) // "Shh."
    const closings = [-0.02]
    j = 0
    while (closings.at(-1) < duration + 0.02) {
      const t = closings.at(-1)
      while (j < known.length - 2 && known[j + 1][0] < t) j++
      closings.push(t + 1 / onLine(known[j], known[j + 1], t))
    }
    return { closings, voiced }
  }
}
// Is there a voice at t seconds of a sentence? 0 to 1.
function voiceAt({ voiced }, t) {
  const frame = clip((t + EARLY) / FRAME - 0.5, 0, voiced.length - 1)
  const f = Math.floor(frame)
  return voiced[f] + (frame - f) * ((voiced[f + 1] ?? 0) - voiced[f])
}
// How near is a sound without voice, or silence? 1 = here, 0 = 45 ms away.
const edgeAt = (sentence, t) =>
  Math.max(...[-0.015, 0.015].map((d) => 1 - (voiceAt(sentence, t + d) + voiceAt(sentence, t + 2 * d) + voiceAt(sentence, t + 3 * d)) / 3))
// The line through two points [t, v], level outside.
const onLine = (a, b, t) => (b ? a[1] + (b[1] - a[1]) * clip((t - a[0]) / Math.max(1e-9, b[0] - a[0]), 0, 1) : a[1])

// ==== 2. The picture ====

// Eight layers. In each one a step sees two steps on each side, 1, 2, 4 or 8 steps apart; so in all 0.6 s to each side.
class Picture {
  // inputOf(i): what the network sees at step i.
  constructor(net, inputOf, steps) {
    Object.assign(this, { net, inputOf, steps })
    this.done = new Array(net.layers.length + 2).fill(0) // steps that are ready: first layer, eight layers, picture
    this.rows = null
    this.bands = []
    const two = (n) => [new Float64Array(n), new Float64Array(n)]
    const width = net.first.rows
    Object.assign(this, { seen: two(width), both: two(2 * width), more: two(width) })
  }
  // 40 numbers: how loud each band is at step i. It makes only the steps that are necessary.
  at(i) {
    const { net, done, bands } = this
    const width = net.first.rows
    this.rows ||= [net.first, ...net.layers].map(() => Array.from({ length: RING }, () => new Float64Array(width)))
    const ends = [(i | 3) + 1] // two steps at a time; for each layer the step where it must end
    for (const { reach } of net.layers.slice().reverse()) ends.unshift(ends[0] + 2 * reach)
    const until = ends.map((end) => Math.min(end, this.steps))
    if (bands[i]) return bands[i]
    for (; done[0] < until[0]; done[0]++) this.rows[0][done[0] % RING].set(layer(net.first, this.inputOf(done[0])))
    net.layers.forEach((part, n) => {
      while (done[n + 1] < until[n + 1]) {
        const count = Math.min(2, until[n + 1] - done[n + 1])
        this.twoSteps(part, this.rows[n], this.rows[n + 1], done[n + 1], count)
        done[n + 1] += count
      }
    })
    for (; bands.length < until.at(-1); ) bands.push(layer(net.last, this.rows.at(-1)[bands.length % RING]))
    return bands[i]
  }
  // One layer, at step i and the next one: two at a time is much faster (see twoLayers).
  twoSteps({ reach, taps, gate, out }, from, to, i, count) {
    const { seen, both, more } = this
    const width = taps.rows
    for (let n = 0; n < count; n++) {
      const x = seen[n].fill(0)
      for (let j = 0; j < 5; j++) {
        const at = i + n + (j - 2) * reach
        if (at < 0 || at >= this.steps) continue
        const row = from[at % RING]
        const tap = taps.values
        for (let c = 0, k = j; c < width; c++, k += 5) x[c] += row[c] * tap[k]
      }
    }
    twoLayers(gate, seen, both)
    for (let n = 0; n < count; n++) {
      const [x, y] = [seen[n], both[n]]
      for (let c = 0; c < width; c++) x[c] = Math.tanh(y[c]) / (1 + Math.exp(-y[width + c]))
    }
    twoLayers(out, seen, more)
    for (let n = 0; n < count; n++) {
      const [old, add, now] = [from[(i + n) % RING], more[n], to[(i + n) % RING]]
      for (let c = 0; c < width; c++) now[c] = old[c] + add[c]
    }
  }
}
// As layer(), for two lists of inputs at the same time: so each weight comes only once from the memory.
// The weights as 32-bit numbers: they are 8 bit times a scale, and half of the memory is faster.
function twoLayers(matrix, [x, y], out = [new Float64Array(matrix.rows), new Float64Array(matrix.rows)]) {
  const { rows, cols, bias } = matrix
  const [outX, outY] = out
  const w = (matrix.fours ||= Float32Array.from(inFours(matrix)))
  for (let r = 0, k = 0; r < rows; r += 4) {
    let [a, b, c, d, e, f, g, h] = [0, 0, 0, 0, 0, 0, 0, 0]
    for (let i = 0; i < cols; i++, k += 4) {
      const u = x[i]
      const v = y[i]
      const p = w[k]
      const q = w[k + 1]
      const s = w[k + 2]
      const t = w[k + 3]
      a += u * p
      b += u * q
      c += u * s
      d += u * t
      e += v * p
      f += v * q
      g += v * s
      h += v * t
    }
    outX[r] = a + bias[r]
    outX[r + 1] = b + bias[r + 1]
    outX[r + 2] = c + bias[r + 2]
    outX[r + 3] = d + bias[r + 3]
    outY[r] = e + bias[r]
    outY[r + 1] = f + bias[r + 1]
    outY[r + 2] = g + bias[r + 2]
    outY[r + 3] = h + bias[r + 3]
  }
  return out
}
const RING = 128 // steps of each layer that stay in memory

// ==== 3. The mouth ====

class HearingMouth extends MouthNetwork {
  constructor(speaker, sentence, learned) {
    super(speaker, sentence)
    this.sentence = sentence
    // A higher or lower voice changes only the folds: the networks see the pitch that they learned.
    this.pitch = this.pitch.map((v) => v - (sentence.shift * Math.log(2)) / 12 / 0.25)
    this.codes = speaker.picture.phones
    this.picture = new Picture(speaker.picture, (i) => this.pictureInput(Math.min(i, this.steps - 1)), Math.ceil(this.steps / 200) * 200)
    if (!learned) return
    this.stops = []
    this.learned = new Stops(learned, this.sounds, CONSONANT, (i) => this.picture.at(Math.min(i, this.steps - 1)))
  }
  // The stops that start before step i and are new.
  moreStops(i) {
    const more = this.learned ? this.learned.next(i * STEP) : []
    this.stops.push(...more)
    return more
  }
  // The five sounds round this step, their times and the pitch as in input(), the voice, and how loud the vowel is.
  pictureInput(i) {
    const { sounds, codes } = this
    const { levels } = this.sentence
    const t = i * STEP
    const k = Math.max(0, sounds.findLastIndex((s) => s.t0 <= t))
    const x = []
    for (let d = -2; d <= 2; d++) x.push(...codes[sounds[k + d]?.p || '_'])
    const known = this.inputs[i]
    x.push(...this.input(i).slice(80, 103))
    if (this.learned && !known) this.inputs[i] = undefined // it has the stops too, and they are not known yet
    x.push(voiceAt(this.sentence, t))
    let j = 0
    while (j < levels.length - 2 && levels[j + 1][0] < t) j++
    x.push(levels.length ? onLine(levels[j], levels[j + 1], t) : 0)
    return x
  }
  // As in MouthNetwork, but two steps at a time, and the first layer also sees five steps of the picture.
  firstLayer(i) {
    i = Math.max(0, i)
    if (this.firsts[i]) return this.firsts[i]
    const { net, steps } = this
    const end = steps - 1
    const pair = [i, i + 1]
    const seen = pair.map((k) => {
      const five = new Float64Array(200)
      for (let d = -2; d <= 2; d++) five.set(this.picture.at(clip(k + d, 0, end)), 40 * (d + 2))
      return five
    })
    const heard = twoLayers(net.heard, twoLayers(net.ear, seen).map((x) => x.map(Math.tanh)))
    const own = twoLayers(net.first, pair.map((k) => Float64Array.from(this.input(Math.min(k, end)))))
    pair.forEach((k, n) => (this.firsts[k] ||= own[n].map((v, j) => Math.tanh(v + heard[n][j]))))
    return this.firsts[i]
  }
  raw(i) {
    i = Math.max(0, i)
    if (this.raws[i]) return this.raws[i]
    const { around, second, last, planGain } = this.net
    const pair = [i, i + 1]
    const now = pair.map((k) => this.firstLayer(k))
    const three = pair.map((k, n) => {
      const x = new Float64Array(3 * now[n].length)
      ;[this.firstLayer(k - 4), now[n], this.firstLayer(k + 4)].forEach((h, j) => x.set(h, j * h.length))
      return x
    })
    const h = twoLayers(around, three).map((y, n) => y.map((v, j) => now[n][j] + Math.tanh(v)))
    const more = twoLayers(second, h)
    const y = twoLayers(last, h.map((x, n) => x.map((v, j) => v + Math.tanh(more[n][j]))))
    pair.forEach((k, n) => {
      const plan = this.planAt(Math.min(k, this.steps - 1))
      this.raws[k] ||= y[n].map((v, j) => v + (j < plan.length ? plan[j] * planGain[j] : 0))
    })
    return this.raws[i]
  }
}

// ==== 4. The folds ====

// The breath follows the folds: it is strongest when they close, and the closing is sharp (class Closing in the core). The
// numbers for this voice: research/pulse-20261229/data/rule.json.
const CORNERS = {
  early: 0.056, sizes: [457.845, 66.224, 42.527, -34.79, 213.682], period: 0.0088, alone: false, full: 15.2,
  breath: [2.454, 1.894], breathEarly: 0, hissBeats: true, afterFilter: true,
  gains: { asp: 0.955, hf: 0.794, n3: 0.794 },
}
// The option `folds`. uneven: a pulse changes ten times as much when the voice is so many dB weaker.
// more: a person with own `pulses` changes so many times as much as these say.
const FOLDS = {
  none: {},
  breath: { corners: CORNERS, more: 1 },
  soft: { corners: CORNERS, uneven: 20, more: 1.4 },
  full: { corners: CORNERS, uneven: 13, more: 2 },
}

// The files of a learned correction: new-voice-correction or new-voice-correction-<name>.
const fileOf = (correct) => (correct === true ? 'correction' : 'correction-' + correct)

// Small changes from one pulse to the next, as in a person: larger when the voice is weak. One pulse after the other. The
// same in Python: research/pulse-20261229/scripts/rule.py. Sizes are standard deviations.
export class Uneven {
  // random: numbers from 0 to 1. The same text has the same numbers, so it always sounds the same.
  // The numbers: weaker: see FOLDS. loud: ln of the size of a loud pulse of this voice. period: change in loud voice, %;
  // slow: slow change, %; grows: 1 = the slow change also grows in weak voice; strength: dB; most: %.
  // keep: how much of the slow change the next pulse keeps.
  // edge: the voice beside a sound without voice changes as if it was so many dB weaker.
  constructor({ weaker, loud = LOUD, period = 0.55, slow = 1, grows = 0, strength = 0.1, most = 6, edge = 0, keep = 0.8 }, random) {
    Object.assign(this, { weaker, loud, period, wander: slow, grows, strength, most, edge, keep, fresh: keep === 0.8 ? 0.6 : Math.sqrt(1 - keep * keep) })
    this.normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    this.slow = 0
    this.late = 0
  }
  // before: the period that ends with this pulse, s. level: ln of its size.
  // late: how much later it comes, s. stronger: what to add to its level.
  next(before, level, voiced) {
    const [a, b, c] = [this.normal(), this.normal(), this.normal()]
    this.slow = this.keep * this.slow + this.fresh * b
    const quiet = Math.max(0, 8.686 * (this.loud - level) - 2) // dB
    const size = Math.min(10 ** (quiet / this.weaker), this.most / this.period)
    const change = clip(this.period * size * a + this.wander * size ** this.grows * this.slow, -12, 12) // of the period, %
    // The lateness goes away again, so the pulses never leave the times of the melody.
    this.late = 0.92 * this.late + (voiced ? (before * change) / 100 : 0)
    return { late: this.late, stronger: voiced ? (this.strength * size * c) / 8.686 : 0 }
  }
}
const EVEN = { weaker: 20, period: 0, slow: 0, strength: 0 }
const LOUD = -1.57 // ln of the size of a loud pulse of this voice
