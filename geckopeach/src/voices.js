// Geckopeach voices. A voice is a speaker group (whose trained vowel shapes
// it uses), a tract length, and source settings. Tract lengths match
// tools/train-vowels.mjs TRACT_CM; change both together, then retrain.
export const VOICES = {
  man: { group: 'man', tractCm: 15.8, f0: 108, Rd: 0.65, aspiration: 0.02, jitter: 0.005, shimmer: 0.03, fricScale: 1.0, accent: 0.2 },
  woman: { group: 'woman', tractCm: 13.6, f0: 196, Rd: 0.95, aspiration: 0.07, jitter: 0.005, shimmer: 0.03, fricScale: 1.15, accent: 0.22 },
  boy: { group: 'boy', tractCm: 12.4, f0: 232, Rd: 0.85, aspiration: 0.05, jitter: 0.006, shimmer: 0.04, fricScale: 1.25, accent: 0.2 },
  girl: { group: 'girl', tractCm: 12.2, f0: 238, Rd: 1.0, aspiration: 0.07, jitter: 0.006, shimmer: 0.04, fricScale: 1.27, accent: 0.22 },
}

// Tunable constants of the voice source, the vowels and the prosody, in one
// object for black-box search (owner, 2026-12-15). The engine reads each one
// at use time, so changing a value here changes the next render; nothing
// copies them at import. The AudioWorklet has its own copy of this module:
// set knobs there through a message, not from the page. Why each exists and
// what was measured: the geckopeach skill, "Vowels and voice quality".
export const VOICE_KNOBS = {
  rdScale: 1, // multiplies each voice's Rd (LF shape; lower = more tense, brighter)
  returnPhase: 0.5, // multiplies the LF return-phase ratio Ra (higher = darker spectrum above about 1 kHz)
  breathiness: 1, // multiplies each voice's aspiration noise during vowels and sonorants (not /h/ or stop aspiration)
  // Vowels (planner.js).
  vowelDur: 0.69, // vowel duration = Hillenbrand mean (citation h-V-d words, phrase-final) times this; 0.69 = 1/1.45, the planner's phrase-final lengthening
  tenseLax: 1, // exponent on each vowel's duration relative to the mean: 0 = all equal, 1 = as measured, 2 = contrast doubled
  visc: 1, // share of the measured 20%-to-80% formant movement (vowel-inherent spectral change) that is played
  viscAt: 0.45, // fraction of the vowel at which the articulators start towards the 80% shape
  vowelSpeed: 1, // multiplies the natural frequency of the four vowel shape modes (tongue body and jaw)
  // Pitch (planner.js, engine.js). Semitones (st) are about the voice's f0.
  accent: 0.8, // multiplies each voice's accent height (voice.accent, a fraction of f0; 0.2 x 0.8 = 2.7 st)
  accentAlign: 0.6, // accent peak, as a fraction of the stressed vowel (English H* peaks late)
  accentStep: 0.88, // downstep: each accent of a phrase is this share of the one before
  nuclear: 1.0, // extra scale on the last accent of a phrase with more than one accent
  pitchTop: 1.0, // st: the baseline at the start of a phrase
  declination: 2.5, // st: fall of the baseline over a phrase, at most
  declinationRate: 1.6, // st per second: fall of the baseline in a short phrase
  finalLow: -3, // st: end of the voicing of a statement
  continuation: 1.2, // st above the baseline: end of a phrase before a comma
  questionRise: 1.35, // end of a question, times the voice's f0
  microprosody: 0.6, // st: extra pitch at the start of a vowel after a voiceless obstruent, decays in 40 ms
  f0Smooth: 0.03, // time constant (s) of the engine's pitch movement; the planner sends targets this much early
}
export const VOICE_KNOB_RANGES = {
  rdScale: [0.5, 1.6],
  returnPhase: [0.2, 1.5],
  breathiness: [0, 3],
  vowelDur: [0.55, 1.2],
  tenseLax: [0, 2],
  visc: [0, 1.5],
  viscAt: [0.2, 0.7],
  vowelSpeed: [0.6, 1.6],
  accent: [0, 2],
  accentAlign: [0.2, 0.9],
  accentStep: [0.6, 1],
  nuclear: [0.5, 1.3],
  pitchTop: [0, 3],
  declination: [0, 5],
  declinationRate: [0.5, 4],
  finalLow: [-6, 0],
  continuation: [0, 3],
  microprosody: [0, 1.5],
  questionRise: [1, 1.6],
  f0Smooth: [0.02, 0.12],
}
