// Geckopeach phonemes (ARPAbet, as CMUdict uses): gestures and inherent
// durations. Vowel tract shapes come from training (data/vowels.json);
// consonants are constrictions superposed on the vowel tract (Story 2005),
// so the tongue body keeps moving from vowel to vowel through a consonant
// (Ohman 1966).
import { PLACE } from './articulators.js'

export const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'AX'])

// Diphthongs: start shape, end shape, glide start (fraction of the vowel).
export const DIPHTHONGS = {
  AY: ['AA', 'IH', 0.45],
  AW: ['AA', 'UH', 0.45],
  OY: ['AO', 'IH', 0.5],
  EY: ['EY', 'IY', 0.6],
  OW: ['OW', 'UW', 0.6],
}

// Inherent durations in ms, after Klatt (1979) table values, rounded.
export const DUR = {
  AA: 240, AE: 230, AH: 140, AO: 240, AW: 260, AY: 250, EH: 150, ER: 180, EY: 190,
  IH: 135, IY: 155, OW: 220, OY: 280, UH: 160, UW: 210, AX: 110,
  B: 85, D: 75, G: 80, P: 90, T: 75, K: 80, CH: 110, JH: 95, DH: 50, TH: 90,
  F: 100, V: 60, S: 105, Z: 75, SH: 105, ZH: 90, HH: 65, M: 70, N: 60, NG: 85,
  L: 70, R: 70, W: 70, Y: 65, DX: 25,
}
export const MIN_DUR = { vowel: 0.55, cons: 0.7 }

// Consonant knobs: every tunable constant of the consonant model, in one
// object, read at use time (tract-core.js and planner.js look them up on each
// control block or plan), so a black-box search can set them in place.
// Change a default only with a measurement; ranges are physically sane bounds.
// Meanings and the measurements behind the defaults: the geckopeach skill,
// "Consonants". Node tools and the page share this object; the AudioWorklet
// has its own copy of the module, so set knobs there through the engine.
export const CONS_KNOBS = {
  fricGain: 0.7, // supraglottal turbulence (frication) source scale
  burstGain: 0.59, // release transient scale (harness run man-judgement16, 2026-12-16; was 0.5)
  aspGain: 0.5, // turbulence at an abducted glottis (aspiration, /h/)
  outsideGain: 0.9, // noise of a jet out of the lips (/f v/, /p b/ release), radiated directly
  nonSibGain: 1, // multiplies the CONS gain of /f v th dh/
  stopRelease: 0.87, // (harness run man-judgement16, 2026-12-16; was 1) multiplies the release frication of stops (CONS .release)
  glottisSpan: 0.26, // cm^2 of glottal opening added at full abduction
  fillTau: 0.009, // s * sqrt(cm^2): oral pressure build-up behind a closure, / sqrt(Ag)
  sHz: 8000, // turbulence source corner, alveolar (/s z t d/)
  shHz: 3500, // postalveolar (/sh zh ch jh/)
  fHz: 9000, // labiodental and dental (/f v th dh/)
  kHz: 4000, // velar (/k g/); palatal is the mean of kHz and shHz
  pHz: 1500, // labial (/p b/)
  vot: 0.047, // s, voice onset time of an aspirated stop (harness run man-judgement16, 2026-12-16; was 0.065)
  codaNoise: 0.025, // (harness run man-judgement16, 2026-12-16; was 0.05) s of release noise and aspiration after a final obstruent
  codaAbduct: 0.6, // glottal opening at a final voiceless release (0..1)
  // Word-final stops not followed by a vowel (CMU ARCTIC bdl/slt: before a pause /t d/ mostly unreleased, released
  // ones 7-12 dB under the engine's, the excess at 2-8 kHz). codaGlottal (before a consonant) and codaGlottalEnd
  // (before a pause): a voiceless final stop is glottalised; the glottis closes with the oral closure, so the oral
  // pressure behind it reaches only (1 - value) of lung pressure, and the burst and the release noise follow from that
  // pressure. codaExpand: the cavity expansion (as vStopExpand) of a final /b d g/ there. 0 = the old stops. Skill:
  // "Word-final stops".
  codaGlottal: 0,
  codaGlottalEnd: 0,
  codaExpand: 0,
  codaLabial: 1, // codaGlottal* times this for /p/ (bdl final /p/ releases: 8-12 dB OVER the engine's already, pGain)
  nvLead: -0.03, // s: the velum starts to shut this long before the end of a nasal that no obstruent follows (-0.03: 30 ms after it, the old rule: the port stays over 0.1 cm^2 for 124 ms of the vowel; docs/geckopeach-physics-20261221.md)
  velumBurst: 0, // 1: a velum opening during an oral closure sets off an oral release transient (the old rule); 0: not (since 2026-12-16)
  codaHold: 0.03, // s: those caps end this long after the release command (the closure has opened by then)
  fricLead: 0.03, // s: a fricative's constriction forms this long before its noise
  teethArea: 0.6, // cm^2, gap at the incisors in front of a sibilant or /t d/
  sLips: 0.9, // cm, least lip opening during /s z/
  preVoiceless: 0.9, // vowel duration factor before a voiceless obstruent in the same word (CMU ARCTIC bdl, not phrase-final: 0.92; was 0.7, Klatt's citation value)
  closureLead: 0.04, // (harness run man-judgement16, 2026-12-16; was 0.02) s: stop and nasal closing gestures start this early (x1.5 velar)
  nasalGain: 0.9, // sound radiated from the nostrils (harness run man-judgement16, 2026-12-16; was 0.5)
  // Voice bar: the glottal source radiated through the walls in a closure, low-passed by the tissue (wallPoles
  // one-pole sections at wallHz). CMU ARCTIC bdl /b d g/ closures: 0-400 Hz -14 to -25 dB re the vowel, 700-1500 Hz
  // -52 to -64 dB; one pole at 250 Hz gave -23 to -28 and -46 to -51 (heard as /t/; louder, as a nasal). Skill: "Stops".
  wallGain: 0.25, // was 0.1 (one pole at 250 Hz)
  wallHz: 450,
  wallPoles: 6,
  // Voicing and glottal opening in fricatives (tools/obstruents.py against CMU ARCTIC bdl/slt).
  fricAbduct: 0.6, // glottal opening in a voiceless fricative (0..1)
  vFricAbduct: 0.4, // glottal opening in a voiced fricative: lets oral pressure build, so the jet makes noise
  vFricVoicing: 0.5, // voicing drive in a voiced fricative
  votShort: 0.03, // s, voice onset time of an unaspirated voiceless stop
  noiseTop: 9000, // Hz, fourth-order low-pass on all turbulence noise (frication, bursts, lip jet)
  burstLp: 3500, // Hz, extra low-pass corner on the release transient (20000: off)
  dhMin: 0.055, // s, least duration of /dh/
  // /DH/ against CMU ARCTIC (2026-12-21; skill "/DH/ level"). Phrase-initial /DH/ in bdl/slt is a near-silent dental
  // closure (-34 dB re the vowel, no voicing in 50-400 Hz); the engine's was -17.5 dB and voiced. dhInitVoicing: voicing
  // drive of a phrase-initial /DH/ (-1 = vFricVoicing); dhInitGain: its frication gain factor. The man's /DH/ had 12-20 dB
  // more 2-8 kHz frication than bdl everywhere: dhGain (frication gain factor of every other /DH/) and dhPkDb (the
  // dental peak gain for /DH/ only; null = dtPkDb). All off by default (byte-identical).
  dhInitVoicing: -1,
  dhInitGain: 1,
  dhGain: 1,
  dhPkDb: null,
  // Medial /DH/ after a voiced sound (not phrase-initial; after a voiceless sound slt's is weak, as the engine's; 2026-12-21, docs/geckopeach-dh2-20261221.md): slt's is a loud voiced approximant,
  // the woman's, girl's and boy's 6-12 dB weaker in total. dhMedVoicing: voicing drive (-1 = vFricVoicing);
  // dhMedAbduct: glottal opening (-1 = vFricAbduct); dhMedDeg: dental constriction degree (-1 = dentalDeg). Off: -1.
  dhMedVoicing: -1,
  dhMedAbduct: -1,
  dhMedDeg: -1,
  dentalDeg: 1, // constriction degree of /th dh/ (1 = contact)
  dentalLead: 0.045, // s: /th dh/ constriction gesture lead
  floor: 0.002, // closure noise floor (breath and room), about -55 dB re a vowel
  fricDur: 1.2, // duration factor of fricatives
  hVoicing: 0.6, // voicing drive of /h/ after a voiced sound (breathy voiced [h])
  hAbduct: 0.85, // glottal opening of /h/ (0..1)
  // Phrase-initial /h/ (after silence): the glottis opens over hRise s from hLead s before the segment, so the
  // noise rises smoothly by about hRiseDb (Speech Commands "happy", "house": 65-80 ms from audible to within 3 dB of
  // the plateau). A 12 ms step was heard as a stop release ("heed" > "paid"). Skill: "/h/ onset".
  hRise: 0.08,
  hRiseDb: 30,
  hLead: 0.04,
  openGlottisR: 0.9, // reflection at the glottal end at full abduction (0.9 = as adducted)
  relFric: 0.7, // share of the VOT of an aspirated stop with release frication at the place (then glottal only)
  velumLead: 0.03, // (harness run man-judgement16, 2026-12-16; was 0.05) s: the velum starts to close this long before a nasal ends when an obstruent follows
  aspHz: 2500, // Hz, centre of the glottal turbulence source band (/h/, stop aspiration)
  aspBw: 3000, // Hz, its bandwidth
  aspLp: 20000, // Hz, second-order low-pass on it (20000: off)
  initLead: 0.068, // (harness run man-judgement16, 2026-12-16; was 0.06) s: lead of a phrase-initial stop, nasal or fricative gesture (made in the silence before)
  velFront: 1, // share of the way from velar to palatal for /k g ng/ next to a front vowel
  // Turbulence source shaping per place, after the corner (src/tract-core.js VoiceCore): a peaking filter
  // (centre Hz, gain dB, shared Q) and a second low-pass corner (Hz). Fitted by inverse filtering: the real
  // spectrum (CMU ARCTIC) divided by the engine's spectrum of the same phone class. The skill, "Obstruents".
  pkQ: 1.4,
  labPk: 1500, labPkDb: 0, labLp: 900, // /p b/ release (radiated outside the lips)
  ldPk: 6000, ldPkDb: 0, ldLp: 6000, // /f v/
  dtPk: 6000, dtPkDb: 12, dtLp: 20000, // /th dh/
  alvPk: 3800, alvPkDb: 12, alvLp: 20000, // /s z t d/
  paPk: 1900, paPkDb: -10, paLp: 20000, // /sh zh ch jh/
  velPk: 2800, velPkDb: 3, velLp: 4500, // /k g/ (palatal: the mean of postalveolar and velar)
  // Affricates /ch jh/ (CMU ARCTIC bdl, tools/errors/affricates.py; the skill, "Affricates"): the closure releases at
  // affrRel of the segment into a postalveolar constriction of degree affrDeg; frication gain x affrGain;
  // duration x affrDur; after the segment the noise goes on for affrTail s into a following vowel.
  affrRel: 0.25,
  affrDeg: 0.88,
  affrGain: 1.4,
  affrDur: 1.3,
  affrTail: 0.02,
  // Stops (CMU ARCTIC bdl, tools/errors/stops.py; the skill, "Stops").
  pGain: 0.4, // /p/ release noise and transient factor (bdl: 1-7 kHz 4-12 dB under the engine's at 1)
  // /t d/ release noise peak gain and corner (/s z/ keep alvPkDb, alvLp), and /k g/ next to a front vowel. 5 dB and
  // 4 kHz, and 3.2 kHz +18 dB, matched bdl's burst spectra but did not help the judges (front /k/ heard as /p/ more
  // often): kept at the old values.
  alvStopPkDb: 12,
  alvStopLp: 20000,
  velFrontPk: 2800, velFrontPkDb: 3, velFrontLp: 4500,
  // Fricatives and glides (CMU ARCTIC bdl/slt; the skill, "Fricatives and glides").
  lipJet: 0, // 1: a lip jet's pressure drop and noise are taken at the lips (two orifices in series), radiated outside
  // /f/ alone (/v/ keeps fHz and ld*): source corner, peak (Hz, dB) and second corner.
  fCornerHz: 9000, fPk: 6000, fPkDb: 0, fLp: 6000,
  hDur: 1, // duration factor of /h/
  // Closure duration factors of the stops /p t k b d g/ (VOT not included) and of the nasals (2026-12-21, docs/geckopeach-release3-20261221.md):
  // with GESTURE_KNOBS.relLead the closures lose the 16-24 ms by which they opened late. 1 = off.
  stopDur: 1,
  nasDur: 1,
  shLipLen: 0.1, // lip protrusion (lipLen) of /sh zh ch jh/
  sibExp: 1, // /s z/ source peak (alvPk) scales as fricScale^sibExp (voices.js fricScale: woman 1.15)
  fGain: 1, vGain: 1, sGain: 1, zGain: 1, // gain factors of /f v s z/ (times CONS gain)
  alvStopPk: 3800, // peak of the /t d/ release noise (was alvPk, shared with /s z/)
  // Voiced stop release and word-initial closure (CMU ARCTIC bdl; skill: "Consonants after the plateau"): transient
  // and release-noise factor of /b d g/, the release noise level and length, and the voicing of a word-initial
  // /b d g/ closure (1: as in the vowel).
  vBurst: 2, // (2026-12-16, was 1; the man's voices.js plan sets 4)
  vRel: 0.6,
  vRelDur: 0.015,
  vOnsetVoicing: 1,
  vExpandEnd: 0, // s before a /b d g/ release at which the cavity expansion stops (0: at the release)
  srcFront: 0.3, // (2026-12-16, was 0) cm^2: a burst or release noise goes to the first section in front of the closure this wide (0: next section)
  srcFrontMax: 12, // at most this many sections forward
  gBurst: 1, // extra factor on /g/ (transient and release noise; CONS G burst 0.3, release 0.4)
  vStopExpand: 0.8, // (harness run man-judgement16, 2026-12-16; was 0.6) voiced stop closure: oral pressure capped at (1 - this) of lung pressure (cavity expansion)
  // A nasal before an obstruent: the velum target at velumLead before the nasal's end (0: the old target, closed). A
  // negative target (the state stops at 0) closes the port sooner, as the closure degree 1.45 of a stop does: with 0 and
  // OMEGA.velum 26 the port was still 0.07-0.36 cm^2 open in the closure, and /b d g/ after a nasal were as loud as the
  // nasal in 0.06-2 kHz (CMU ARCTIC bdl 4-9 dB, slt 2-5 dB under it): "bonds" heard as "bons". Skill: "Coda /d/".
  velumShut: 0,
  velumShutOn: 0, // which obstruents get velumShut: 0 all, 1 stops, 2 voiced stops /b d g/
  velumShutFunc: 1, // 0: not when the stop ends a function word ("and": /d/ is elided before a consonant, Roach 2009 ch. 14)
  velumShutLead: 0.03, // s before the nasal's end at which that shut starts (velumLead for the others)
  nasStopRel: 1, // release noise and transient factor of a voiced stop after such a nasal
  // Stop releases by place (CMU ARCTIC bdl/slt, research/release-20261216/rel.py; skill: "Stop releases"). In the 3 ms
  // at the release the engine's 1-8 kHz level was over the recordings (re the vowel): man /d/ +24-26 dB, /t/ +10-21,
  // /b/ +12-15, /k/ +8; woman /t d/ +5-9, but /p b/ 9-13 dB UNDER slt. Release noise and transient factors (1: old):
  tGain: 1, // /t/ (as pGain for /p/)
  dGain: 1, // /d/
  tdCoda: 1, // /t d/ extra factor when word-final and not before a vowel (bdl/slt codas -11 dB, onsets -9..+5)
  relR: 1, // /t/ before /r/ in a word (planner.js liqG; docs/geckopeach-pulse-20261222.md)
  relDR: 1, // /d/ before /r/
  relL: 1, // /t d/ before /l/
  kGain: 1, // /k/
  bGain: 1, // /b/ (vBurst covers /b d g/ together)
  // Aspirated /p t k/: the glottis starts to adduct at votAbduct of the VOT (-1: at relFric, the old rule). bdl/slt keep
  // the 1-8 kHz level near the vowel's for the whole VOT; the engine's fell 10-15 dB from 12 ms on.
  votAbduct: -1,
  votCR: 0, // VOT factor of a voiceless stop before /r l w y/ + vowel (0: no VOT there, the old rule)
  // Lateral channel (2026-12-20; skill "Lateral channel"): port area (cm^2) of the closed side pocket that /l/ opens in the
  // tract (tract-core.js LATERAL_KNOBS). 0 = off, the old /l/. latCoda: factor on it for a coda /l/ (no vowel
  // after it in the word: the dark /l/). latR: port area for /r/ (the sublingual space; 0 = none).
  latArea: 0,
  latCoda: 1,
  latR: 0,
  // Function words (2026-12-21; skill "Function words"): velum lead (s) of a nasal in a function word ("in", "and", "on",
  // "an"); 0 = off, the plain lead (LEAD_VELUM, 0.07 s), which nasalises the whole short vowel before the nasal.
  // relOwn s: a stop or affricate that follows a stop made with another articulator takes over the noise source (gain, spectrum, place) this long after
  // its start, when the earlier closure has opened. 0 = at its start: the /t/ in "met by" then opened with the gain and the outside-the-lips source of /b/, a
  // click of raw peak 1.2 (research/round2-20261222/README.md).
  relOwn: 0,
  funcVelLead: 0,
  // Velum lead (s) of a nasal in the word right before a medial "a" after a voiced consonant ("and a", "from a", "in a";
  // docs/geckopeach-avoiced-20261221.md: the aligned nasal is 100-135 ms, CMU ARCTIC 30-85, as the vowel before it is
  // nasal from LEAD_VELUM). 0 = off.
  aPreVelLead: 0,
}
export const CONS_KNOB_RANGES = {
  relOwn: [0, 0.03], latArea: [0, 1.5], latCoda: [0, 3], latR: [0, 1.5], funcVelLead: [0, 0.07], aPreVelLead: [0, 0.07],
  tGain: [0.05, 2], dGain: [0.02, 2], tdCoda: [0.05, 2], relR: [0.05, 1], relDR: [0.05, 1], relL: [0.05, 1], kGain: [0.1, 2], bGain: [0.1, 4], votAbduct: [-1, 1.2], votCR: [0, 2],
  velumShut: [-3, 0], velumShutOn: [0, 2], velumShutLead: [-0.02, 0.06], velumShutFunc: [0, 1], nasStopRel: [0.1, 1],
  fricGain: [0.25, 4],
  burstGain: [0.1, 4],
  aspGain: [0.1, 2],
  outsideGain: [0.05, 1.5],
  nonSibGain: [0.3, 3],
  stopRelease: [0.2, 2.5],
  glottisSpan: [0.1, 0.45],
  fillTau: [0.003, 0.02],
  sHz: [4000, 12000],
  shHz: [3000, 9000],
  fHz: [3000, 14000],
  kHz: [2000, 7000],
  pHz: [1000, 6000],
  vot: [0.03, 0.1],
  codaNoise: [0.015, 0.12],
  codaAbduct: [0.1, 1],
  codaGlottal: [0, 1],
  codaGlottalEnd: [0, 1],
  codaExpand: [0, 1],
  codaHold: [0, 0.06],
  codaLabial: [0, 1],
  nvLead: [-0.03, 0.08],
  velumBurst: [0, 1],
  fricLead: [0, 0.05],
  teethArea: [0.15, 2],
  sLips: [0.4, 1.6],
  preVoiceless: [0.55, 1],
  closureLead: [0, 0.05],
  nasalGain: [0.2, 1.5],
  wallGain: [0, 0.2],
  fricAbduct: [0.3, 1],
  vFricAbduct: [0, 0.6],
  vFricVoicing: [0.3, 1],
  votShort: [0.01, 0.04],
  velumLead: [0, 0.05],
  aspHz: [500, 4000],
  aspBw: [1000, 6000],
  aspLp: [2000, 20000],
  initLead: [0.03, 0.1],
  velFront: [0, 1],
  noiseTop: [6000, 14000],
  burstLp: [1500, 20000],
  dhMin: [0.03, 0.08],
  dhMedVoicing: [-1, 1],
  dhMedAbduct: [-1, 0.6],
  dhMedDeg: [-1, 1.05],
  dentalDeg: [0.8, 1.05],
  dentalLead: [0.02, 0.07],
  floor: [0, 0.003],
  fricDur: [0.7, 1.6],
  hVoicing: [0, 0.8],
  hAbduct: [0.4, 1],
  hRise: [0.012, 0.15],
  hRiseDb: [6, 40],
  hLead: [0, 0.06],
  openGlottisR: [0, 0.9],
  relFric: [0.2, 1],
  pkQ: [0.7, 3],
  labPk: [800, 6000], labPkDb: [-12, 18], labLp: [800, 20000],
  ldPk: [2000, 9000], ldPkDb: [-12, 18], ldLp: [2000, 20000],
  dtPk: [2000, 9000], dtPkDb: [-12, 18], dtLp: [2000, 20000],
  alvPk: [2500, 9000], alvPkDb: [-12, 18], alvLp: [2000, 20000],
  paPk: [1500, 7000], paPkDb: [-12, 18], paLp: [2000, 20000],
  velPk: [1500, 6000], velPkDb: [-12, 18], velLp: [1500, 20000],
  affrRel: [0.15, 0.7],
  affrDeg: [0.8, 0.95],
  affrGain: [0.5, 4],
  affrDur: [0.8, 1.6],
  affrTail: [0, 0.04],
  vStopExpand: [0, 0.9],
  lipJet: [0, 1],
  fCornerHz: [1000, 14000], fPk: [2000, 9000], fPkDb: [-12, 18], fLp: [2000, 20000], sibExp: [0.5, 3], shLipLen: [0.04, 0.16], hDur: [0.7, 2], stopDur: [0.7, 1.6], nasDur: [0.7, 1.6], fGain: [0.2, 3], vGain: [0.2, 3], sGain: [0.2, 3], zGain: [0.2, 3], alvStopPk: [2500, 9000],
  wallHz: [100, 600],
  wallPoles: [1, 6],
  pGain: [0.1, 2],
  alvStopPkDb: [-12, 18],
  alvStopLp: [2000, 20000],
  velFrontPk: [1500, 6000], velFrontPkDb: [-12, 18], velFrontLp: [1500, 20000],
  vBurst: [0.5, 4], vRel: [0, 2], vRelDur: [0.005, 0.04], vOnsetVoicing: [0, 1], gBurst: [0.5, 4], vExpandEnd: [0, 0.05], srcFront: [0, 1],
}
const K = CONS_KNOBS
// Turbulence source corner (Hz) per place, for a man's tract; voices scale it.
const CORNER = {
  labial: () => K.pHz,
  labiodental: () => K.fHz,
  dental: () => K.fHz,
  alveolar: () => K.sHz,
  postalveolar: () => K.shHz,
  palatal: () => (K.kHz + K.shHz) / 2,
  velar: () => K.kHz,
}

// manner: stop | fric | affr | nasal | approx | aspirate
export const CONS = {
  P: { manner: 'stop', place: 'labial', voiced: false, release: 0.5, burst: 0.6 },
  B: { manner: 'stop', place: 'labial', voiced: true, release: 0.5, burst: 0.6 },
  T: { manner: 'stop', place: 'alveolar', voiced: false, release: 1.6, burst: 0.5 },
  D: { manner: 'stop', place: 'alveolar', voiced: true, release: 1.6, burst: 0.8 },
  DX: { manner: 'stop', place: 'alveolar', voiced: true, flap: true, release: 0, burst: 0 },
  K: { manner: 'stop', place: 'velar', voiced: false, release: 0.4, burst: 0.8 },
  G: { manner: 'stop', place: 'velar', voiced: true, release: 0.4, burst: 0.3 },
  CH: { manner: 'affr', place: 'postalveolar', voiced: false, release: 1.2, burst: 1, gain: 1.5 },
  JH: { manner: 'affr', place: 'postalveolar', voiced: true, release: 1.2, burst: 1, gain: 1.0 },
  F: { manner: 'fric', place: 'labiodental', voiced: false, gain: 0.25 },
  V: { manner: 'fric', place: 'labiodental', voiced: true, gain: 0.22 },
  TH: { manner: 'fric', place: 'dental', voiced: false, gain: 1.0 },
  DH: { manner: 'fric', place: 'dental', voiced: true, gain: 0.15 },
  S: { manner: 'fric', place: 'alveolar', voiced: false, gain: 2.0, teeth: true },
  Z: { manner: 'fric', place: 'alveolar', voiced: true, gain: 1.6, teeth: true },
  SH: { manner: 'fric', place: 'postalveolar', voiced: false, gain: 1.5, teeth: true },
  ZH: { manner: 'fric', place: 'postalveolar', voiced: true, gain: 0.8, teeth: true },
  HH: { manner: 'aspirate', place: 'glottal', voiced: false },
  M: { manner: 'nasal', place: 'labial', voiced: true },
  N: { manner: 'nasal', place: 'alveolar', voiced: true },
  NG: { manner: 'nasal', place: 'velar', voiced: true },
  L: { manner: 'approx', place: 'alveolar', voiced: true, lateral: true },
  R: { manner: 'approx', place: 'postalveolar', voiced: true, rhotic: true },
  W: { manner: 'approx', place: 'labial', voiced: true, glide: 'UW' },
  Y: { manner: 'approx', place: 'palatal', voiced: true, glide: 'IY' },
}

// Source shaping per place: [peak Hz, peak dB, second corner Hz].
const SHAPE = {
  labial: () => [K.labPk, K.labPkDb, K.labLp],
  labiodental: () => [K.ldPk, K.ldPkDb, K.ldLp],
  dental: () => [K.dtPk, K.dtPkDb, K.dtLp],
  alveolar: () => [K.alvPk, K.alvPkDb, K.alvLp],
  postalveolar: () => [K.paPk, K.paPkDb, K.paLp],
  palatal: () => [(K.paPk + K.velPk) / 2, (K.paPkDb + K.velPkDb) / 2, (K.paLp + K.velLp) / 2],
  velar: () => [K.velPk, K.velPkDb, K.velLp],
}

export function spectrum(place, scale = 1) {
  const f = (CORNER[place] || CORNER.alveolar)()
  const [pk, pkDb, lp] = (SHAPE[place] || SHAPE.alveolar)()
  // Sibilant places put the noise source at the teeth; at the lips it is
  // radiated directly; /s z t d/ raise the jaw (tract-core.js).
  const teeth = place === 'alveolar' || place === 'postalveolar' ? 1 : 0
  const lips = place === 'labial' || place === 'labiodental' ? 1 : 0
  return { fricFreq: f * scale, pkHz: pk * scale, pkDb, lpHz: lp * scale, teeth, lips, jaw: place === 'alveolar' ? 1 : 0 }
}

// Constriction gesture for a consonant: { on: targets at closure, off: targets at release }.
// Degrees above 1 overshoot contact so a closure forms quickly and holds.
export function constriction(c, degree) {
  const p = c.place
  if (p === 'labial') return { on: { lipAp: degree >= 1 ? -0.35 : 1.4 * (1 - degree) }, off: { lipAp: null } }
  if (p === 'labiodental') return { on: { lipAp: 0.16, lipLen: 0.05 }, off: { lipAp: null, lipLen: null } }
  if (p === 'velar' || p === 'palatal') return { on: { bodyPlace: PLACE[p], bodyDeg: degree }, off: { bodyDeg: 0 } }
  if (p === 'glottal') return { on: {}, off: {} }
  return { on: { tipPlace: PLACE[p], tipDeg: degree }, off: { tipDeg: 0 } }
}
