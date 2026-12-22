// Geckopeach voices. A voice is a speaker group (whose trained vowel shapes
// it uses, unless `shapes` names another group: see vowelsFor), a tract length,
// and source settings. Tract lengths match tools/train-vowels.mjs TRACT_CM for
// voices that play their own group's shapes; change both together, then retrain.
// Optional per-voice fields: geometry (a tract of its own: length, larynx tube, piriform branch, shape modes; articulators.js
// GEOMETRIES, with the vowel shapes of the same name), shapes, pharynx (non-uniform tract; equal to the group's PHARYNX in train-vowels.mjs), lipNoise, wall (voice bar level), fricLevel
// (supraglottal noise level), returnScale (LF return phase), openReflection
// (glottal reflection in the open phase, on/off), openR (glottal reflection at the flow peak, smooth: source-tract
// interaction), rdLoud (Rd x voicing^-rdLoud), creak; engine.js and planner.js read them. The source fields of man
// (rdLoud) and woman (Rd 2.3, was 0.95; openR 0.2) won UTMOS22 on 30 held-out sentences with no four-judge WER cell
// worse by 2 SE (2026-12-16; the geckopeach skill, "Voice source"; docs/geckopeach-source-20261216.md). Woman Rd 1.3,
// openR 0.5 since 2026-12-16 (on 150 sentences Rd 2.3 with openR 0.2 cost HuBERT/Moonshine clean; skill "Voice source").
// The man's final values come from voice-man.js (tune(), below VOICES): a joint step of about 350 values, fitted to machine judges, on
// top of the measured repairs in his entry here. 100 unused sentences, four judges, clean and telephone: 16.0 % (2026-12-21) ->
// 12.5 % (repairs) -> 9.3 % (this voice). Skill: "Per-voice values and the joint step"; research/combo-20261222.
// Woman, boy and girl have the same since 2026-12-22 (voice-woman.js, voice-boy.js, voice-girl.js): the man's step as factors, then a small
// step of their own. 70 unused sentences, same judges, 2026-12-21 -> repairs -> now: woman 21.2 -> 16.3 -> 11.7 %, boy 29.2 -> 20.8 -> 15.4 %,
// girl 30.3 -> 23.9 -> 16.3 %. Skill: "Own values of the woman, boy and girl"; docs/geckopeach-voices-20261222.md.
import { MAN_TUNED } from './voice-man.js'
import { WOMAN_TUNED } from './voice-woman.js'
import { BOY_TUNED } from './voice-boy.js'
import { GIRL_TUNED } from './voice-girl.js'

export const VOICES = {
  man: { group: 'man', tractCm: 15.8, f0: 108, Rd: 0.65, rdLoud: 0.4, aspiration: 0.02, jitter: 0.005, shimmer: 0.03, fricScale: 1.0, lipNoise: 1.2, accent: 0.2,
    // Articulation of this voice only (planner.js plan(); skill "Consonants after the plateau"): word-initial /b d g/
    // closures half voiced with a stronger release (CMU ARCTIC bdl), a velarised /l/ (bdl mid-/l/ F2 900-970 Hz).
    plan: {
      // relOwn 0.012 (2026-12-22, docs: research/round2-20261222/README.md): no click where a stop opens into the next stop ("met by").
      // /b d g/ after a nasal (skill "Coda /d/ and /b/ after a nasal", 2026-12-16): the velum port shuts in the closure
      // (it was 0.07-0.36 cm^2 open, the closure was a nasal) and that release is weaker. 150 sentences: WER -0.07, UTMOS22 0.
      // votCR 1.6 (skill "Stop releases", 2026-12-20): aspirated VOT before /r l w y/, the liquid devoiced (bdl /kr/ VOT
      // 62 ms, the engine's 10). 150 sentences: four-judge mean -0.62, no cell worse by 2 SE, UTMOS22 +0.007 +- 0.004.
      // latArea 0.5 (skill "Lateral channel", 2026-12-20): /l/ opens a closed side pocket at 0.75 of the tract, 0.23 long.
      // 150 sentences: four-judge mean -0.36 +- 0.19, all 8 cells better, UTMOS22 +0.007 +- 0.001; /l r/ words missed 21.4 -> 20.6 %.
      // Release, locus and velum repairs with the durations moved together (skill "Release, locus and velum repairs", 2026-12-22;
      // setting GC): relLead, corBody, nvLead (repairs), votShort, closureLead, stopDur, nasDur, fricDur, contactTip, vStress, vWeak.
      // One setting: do not turn back one part. Fresh set (Harvard 21-35): four-judge mean -3.38 +- 0.63, all 8 cells better,
      // UTMOS22 +0.070 +- 0.011; ARCTIC 100: -3.20 +- 0.61, all 8 better, +0.068 +- 0.012. docs/geckopeach-release3-20261221.md.
      CONS_KNOBS: { relOwn: 0.012, vOnsetVoicing: 0.5, vBurst: 4, velumShut: -1.5, velumShutOn: 2, velumShutFunc: 0, velumShutLead: -0.01, nasStopRel: 0.3, votCR: 1.6, latArea: 0.5, nvLead: 0.04, votShort: 0.014, closureLead: 0.024, stopDur: 1.14, nasDur: 1.1, fricDur: 1.36 },
      // funcIH 0.15 (skill "Function words", 2026-12-21): an unstressed IH of a function word ("in", weak "his", "him") is
      // reduced 0.15, not 0.6 ("in" F1 532 -> 463 Hz, bdl 429; it was heard as "and"). 150 sentences: four-judge mean
      // -0.50 +- 0.21, all 8 cells better, UTMOS22 -0.001 +- 0.001; "in" missed 47 -> 15 of 160.
      // onsetRamp 0.025, onsetCreak 0.6, onsetWords 'a' (skill "a and the", 2026-12-21): a phrase-initial "a" starts with
      // a 25 ms voicing ramp and 40 ms of creak, not a 5 ms rise (heard as the release of a near-silent /DH/: "A yacht" ->
      // "The yacht"). 150 sentences: four-judge mean -0.43 +- 0.18, all 8 cells better, UTMOS22 +0.003 +- 0.002;
      // phrase-initial "a" missed 47 -> 18 of 112. docs/geckopeach-aweak-20261221.md.
      // onsetWords '' (skill "/DH/ level", 2026-12-21; G1): the same onset on EVERY vowel-initial word after silence ("Add",
      // "Oak", "At", "It"; 12 of 150 sentences). 150 sentences: four-judge mean -0.04 +- 0.10 (no cell worse by 2 SE), UTMOS22
      // -0.001 +- 0.002; first word of those sentences missed 28 -> 24 of 96. A small gain. docs/geckopeach-dh-20261221.md.
      // aPreDN 0.55 (skill "/DH/ level", 2026-12-21; dh2): a /d n/ right before a medial "a" at 0.55 of its length (CMU
      // ARCTIC bdl 60 ms, the engine 110: a long tongue-tip closure then a release was heard as "the"). Fresh set (Harvard
      // 21-35): four-judge mean -0.26 +- 0.16, no cell worse by 2 SE, UTMOS22 +0.001; "a" after /d n/ missed 15 -> 4 of 32.
      // andDrop 3 (skill "Weak a", 2026-12-21): the /d/ of "and" before a medial "a" is a flap (no closure burst; CMU ARCTIC
      // "and a" has no oral closure). aa screen (9 sentences): "and a" right 20 -> 25 of 36 (Parakeet + Moonshine); ARCTIC
      // 100 (1 sentence): four-judge mean -0.03 +- 0.03; fresh set: no "and a", unchanged. docs/geckopeach-weaka-20261221.md.
      VOWEL_KNOBS: { funcIH: 0.15, onsetRamp: 0.025, onsetCreak: 0.6, onsetWords: '', aPreDN: 0.55, andDrop: 3 },
      // accentPeakSyl 0.25 (skill "Accent timing", 2026-12-21): the accent peak 0.25 syllables after the stressed vowel's
      // onset (it was at 0.6 of the vowel, 0.36 syllables; CMU ARCTIC bdl 0.05). 150 sentences: four-judge mean
      // -0.50 +- 0.37, no cell worse by 2 SE, UTMOS22 +0.039 +- 0.005. docs/geckopeach-accent-20261221.md.
      VOICE_KNOBS: { accentPeakSyl: 0.25 },
      GESTURE_KNOBS: { lBodyDeg: 0.8, lBodyPlace: 0.5, lDur: 1.4, lLead: 0.04, relLead: 1, corBody: 0.62, contactTip: 1 },
      RATE_KNOBS: { vStress: 0.91, vWeak: 1.05 },
      // Effort declination fitted to CMU ARCTIC bdl (first vowel +1.9 dB, last -4.1 dB re the median; skill "Prosody 2").
      // Prosody 2 candidate N1 (skill "Prosody 2", 2026-12-16), NOT adopted: UTMOS22 +0.135 but the four-judge rule
      // failed on 150 sentences. To try it: VOICE_KNOBS: { pitchTop: 3, declination: 5.5, finalLow: -5, accentAlign: 0.45,
      // effortStart: 2.35, effortEnd: -2.35, effortFinal: -2.75 }
      // Prosody 3 (2026-12-16): four man variants judged on 150 sentences, none adopted: with the F0 part, Whisper
      // clean +2.2 to +2.5 (> 2 SE); effort only (2.35/-2.35/0 or 2.35/0/0), mean WER +0.35 (1.4 SE) or Whisper tel +1.9.
      // docs/geckopeach-prosody3-20261216.md.
    },
  },
  // woman: her own vowel shapes, fitted near the man's (prior, lips at most 2.3 cm; train-vowels.mjs). Until
  // 2026-12-15 she played half the man's shapes (shapes: 'man', shapeMix: 0.5; vowelsFor still supports it).
  // fricLevel 1.8 (with lipNoise 1.1, so /f p v/ keep their level) matches CMU ARCTIC slt; wall 2.4 (boy 1.6) won the
  // four-judge tie-break between slt's 1.6 and the old 4 (skill "Stops", "Woman voice bar").
  // (/s sh z t/ levels, voiced closures; wall was 4 with the one-pole voice bar, skill "Stops"). Why: the geckopeach skill, "Woman voice" and "Vowel geometry".
  woman: { group: 'woman', tractCm: 13.6, f0: 196, Rd: 1.3, openR: 0.5, aspiration: 0.07, jitter: 0.005, shimmer: 0.03, fricScale: 1.15, fricLevel: 1.8, lipNoise: 1.1, wall: 2.4, accent: 0.22,
    // /b d g/ after a nasal (skill "Coda /d/ and /b/ after a nasal", 2026-12-16): as the man, the shut starts 20 ms after
    // the nasal's end (10 ms cost her UTMOS22). 150 sentences: WER -0.13, UTMOS22 +0.005.
    // Prosody 3 (2026-12-16; skill "Prosody 2 and 3"): effort at the phrase onset only, +1.4 dB at the first syllable falling
    // to 0 at the last vowel (slt's onset, no final drop). UTMOS22 +0.034 +- 0.001, four-judge mean -0.12 +- 0.22 on 150
    // sentences, no cell worse by 2 SE. The slt fit with the final drop (1.4/-1.4) cost Parakeet clean +1.1 +- 0.4.
    plan: {
      // votCR 1.6 (skill "Stop releases", 2026-12-20): aspirated VOT before /r l w y/ (slt /kr/ 62 ms). 150 sentences:
      // four-judge mean -1.38, no cell worse, UTMOS22 -0.005 +- 0.006.
      // latArea 0.5 (skill "Lateral channel", 2026-12-20). 150 sentences: four-judge mean -0.41 +- 0.22, no cell worse by
      // 2 SE, UTMOS22 +0.004 +- 0.002; /l r/ words missed 23.7 -> 23.2 %.
      // Release, locus and velum repairs with the durations moved together (skill "Release, locus and velum repairs", 2026-12-22):
      // the man's setting without vStress (durTense already shortens her stressed vowels). One setting: do not turn back one part. Fresh set:
      // four-judge mean -5.53 +- 0.78, UTMOS22 +0.098 +- 0.015; ARCTIC 100: -3.70 +- 0.75, +0.116 +- 0.018; all 16 cells better.
      CONS_KNOBS: { velumShut: -1.5, velumShutOn: 2, velumShutFunc: 0, velumShutLead: -0.02, nasStopRel: 0.3, votCR: 1.6, latArea: 0.5, nvLead: 0.04, votShort: 0.014, closureLead: 0.024, stopDur: 1.14, nasDur: 1.1, fricDur: 1.36 },
      GESTURE_KNOBS: { relLead: 1, corBody: 0.62, contactTip: 1 },
      RATE_KNOBS: { vWeak: 1.05 },
      // accentPeakSyl 0.3 (skill "Accent timing", 2026-12-21): the accent peak 0.3 syllables after the stressed vowel's
      // onset (was 0.34). 150 sentences: four-judge mean -0.39 +- 0.31, no cell worse by 2 SE, UTMOS22 +0.013 +- 0.007.
      // (0.25 as the man: mean +0.04 +- 0.36.)
      VOICE_KNOBS: { effortStart: 1.4, accentPeakSyl: 0.3 },
      // Vowel durations (2026-12-20; skill "Vowel durations"): stressed tense vowels and diphthongs x0.85 (CMU ARCTIC slt:
      // the engine's tense vowels were 2.0 x slt against 1.6 x for lax ones). 150 sentences on the votCR 1.6 base: four-judge mean
      // -0.15 +- 0.41 (before votCR -0.45 +- 0.41), no cell worse by 2 SE, UTMOS22 -0.002 +- 0.009. docs/geckopeach-duration-20261216.md.
      // funcIH 0.15 (skill "Function words", 2026-12-21): unstressed IH of a function word reduced 0.15, not 0.6. 150
      // sentences: four-judge mean -0.39 +- 0.18, no cell worse by 2 SE, UTMOS22 -0.001 +- 0.001; "in" missed 49 -> 17 of 160.
      // onsetRamp, onsetCreak, onsetWords 'a' (skill "a and the", 2026-12-21): soft, creaky onset of a phrase-initial "a".
      // 150 sentences: four-judge mean -0.64 +- 0.22, all 8 cells better, UTMOS22 -0.001 +- 0.003; initial "a" missed 57 -> 12 of 112.
      // aPreDN, aPreC, aPreVL 0.55 (skill "/DH/ level", part "avoiced", 2026-12-21): /d n/, /m ng l r/ and /p t k/ right before a
      // medial "a" at 0.55 of their length (CMU ARCTIC slt 50, 85, 60 ms; the engine 100, 135, 110). Fresh set: four-judge
      // mean -0.15 +- 0.17, no cell worse by 2 SE, UTMOS22 +0.003 +- 0.002; medial "a" missed 54 -> 42 of 176 (ARCTIC 100:
      // -0.24 +- 0.21, 58 -> 31 of 200). docs/geckopeach-avoiced-20261221.md.
      VOWEL_KNOBS: { durTense: 0.85, funcIH: 0.15, onsetRamp: 0.025, onsetCreak: 0.6, onsetWords: 'a', aPreDN: 0.55, aPreC: 0.55, aPreVL: 0.55 },
    } },
  // boy, girl: pharynx 0.906 of the oral-cavity scale (non-uniform tract, articulators.js tractWarp); must equal
  // PHARYNX in tools/train-vowels.mjs.
  boy: { group: 'boy', tractCm: 12.4, pharynx: 0.906, f0: 232, Rd: 0.85, aspiration: 0.05, jitter: 0.006, shimmer: 0.04, fricScale: 1.25, wall: 1.6, accent: 0.2,
    // funcIH 0.15 (skill "Function words", 2026-12-21). 150 sentences: four-judge mean -0.37 +- 0.20, no cell worse, UTMOS22 -0.001.
    // onsetRamp, onsetCreak, onsetWords 'a' (skill "a and the", 2026-12-21): 150 sentences: four-judge mean -0.33 +- 0.13, no cell
    // worse by more than 2 SE (Parakeet tel +0.4 +- 0.2, at the limit), UTMOS22 +0.002 +- 0.003; initial "a" missed 81 -> 31 of 112.
    // onsetWords '' (skill "/DH/ level", 2026-12-21; G1): the onset on every vowel-initial word after silence. 150 sentences:
    // four-judge mean -0.23 +- 0.16, no cell worse by 2 SE, UTMOS22 -0.001 +- 0.004; first word missed 40 -> 32 of 96.
    // aPreDN 0.55 and a voiced medial /DH/ (dhMedVoicing 1, dhMedAbduct 0.2; skill "/DH/ level", 2026-12-21; dh2): a /d n/
    // before a medial "a" at 0.55 of its length; /DH/ after a voiced sound with full voicing and a near-closed glottis
    // (level -19 -> -13 dB re the vowel, CMU ARCTIC slt -7.5). Fresh set: four-judge mean -0.55 +- 0.33, no cell worse by
    // 2 SE, UTMOS22 +0.007 +- 0.005 (aPreDN alone -0.34 +- 0.19); "a" after /d n/ missed 19 -> 6 of 32, "the" 40 -> 35 of 1192.
    // aPreC, aPreVL 0.55 (skill "/DH/ level", part "avoiced", 2026-12-21): /m ng l r/ and /p t k/ right before a medial "a"
    // at 0.55 of their length (CMU ARCTIC slt 85 and 60 ms; the boy 135 and 115). Fresh set: four-judge mean -0.19 +- 0.28,
    // no cell worse by 2 SE, UTMOS22 +0.000 +- 0.002; medial "a" missed 40 -> 31 of 176 (ARCTIC 100: -0.00 +- 0.11, 44 -> 37
    // of 200). docs/geckopeach-avoiced-20261221.md.
    // andDrop 3 (2026-12-21, as the man): "and a" right 19 -> 22 of 36 (aa), ARCTIC -0.03 +- 0.03. docs/geckopeach-weaka-20261221.md.
    // Release, locus and velum repairs with new durations (skill "Release, locus and velum repairs", 2026-12-22): the man's setting and votCR 1.6
    // (aspirated VOT before /r l w y/). One setting: do not turn back one part. Fresh set: four-judge mean -7.58 +- 0.84, UTMOS22 +0.054 +- 0.018;
    // ARCTIC 100: -5.58 +- 0.94, +0.027 +- 0.017; all 16 cells better. docs/geckopeach-release3-20261221.md.
    plan: { VOWEL_KNOBS: { funcIH: 0.15, onsetRamp: 0.025, onsetCreak: 0.6, onsetWords: '', aPreDN: 0.55, aPreC: 0.55, aPreVL: 0.55, andDrop: 3 }, CONS_KNOBS: { dhMedVoicing: 1, dhMedAbduct: 0.2, nvLead: 0.04, votShort: 0.014, closureLead: 0.024, stopDur: 1.14, nasDur: 1.1, fricDur: 1.36, votCR: 1.6 },
      GESTURE_KNOBS: { relLead: 1, corBody: 0.62, contactTip: 1 }, RATE_KNOBS: { vStress: 0.91, vWeak: 1.05 } } },
  girl: { group: 'girl', tractCm: 12.2, pharynx: 0.906, f0: 238, Rd: 1.0, aspiration: 0.07, jitter: 0.006, shimmer: 0.04, fricScale: 1.27, accent: 0.22,
    // Prosody 3 (2026-12-16): effort declination as slt (+1.4 dB at the first syllable to -1.4 dB at the last vowel),
    // with no extra drop on the last vowel. UTMOS22 +0.044 +- 0.003, four-judge mean -0.33 +- 0.27 on 150 sentences,
    // no cell worse by 2 SE.
    // Vowel durations (2026-12-20; skill "Vowel durations"): stressed tense vowels and diphthongs x0.85. 150 sentences:
    // four-judge mean -1.17 +- 0.51, no cell worse by 2 SE, UTMOS22 +0.006 +- 0.013.
    // Lateral channel (2026-12-20; skill "Lateral channel"): latArea 0.5. 150 sentences: four-judge mean -0.26 +- 0.30 (within
    // noise), no cell worse by 2 SE (Parakeet tel +1.6 +- 1.0), UTMOS22 +0.001 +- 0.003. Boy: mean +0.02, not adopted.
    // accentPeakSyl 0.25 (skill "Accent timing", 2026-12-21): the accent peak 0.25 syllables after the stressed vowel's
    // onset (was 0.36). 150 sentences: four-judge mean -0.05 +- 0.49 (flat), no cell worse by 2 SE, UTMOS22 +0.035 +- 0.011.
    // Boy: mean +0.25 +- 0.39, not adopted.
    // nuclear 0.6 (skill "Pitch contour fit", 2026-12-21): the last accent of a phrase with two or more accents at 0.6 of
    // the others (last peak 2.9 -> 1.2 st over the median, CMU ARCTIC slt 0.4; final fall 6.7 -> 4.9 st, slt 2.5). 150
    // sentences: UTMOS22 +0.026 +- 0.005; four-judge mean +0.32 +- 0.33 (flat, not better), no cell worse by 2 SE. Adopted for
    // naturalness only. Man, woman, boy: Moonshine worse by 2 SE, not adopted.
    // aPreC, aPreVL 0.55 (skill "/DH/ level", part "avoiced"): /m ng l r/ and /p t k/ before a medial "a" at 0.55 of their
    // length. Owner's decision, 2026-12-21: fresh set four-judge mean -0.00 +- 0.24 (flat), ARCTIC 100 -0.28 +- 0.11.
    // docs/geckopeach-avoiced-20261221.md.
    // Release, locus and velum repairs with new durations (skill "Release, locus and velum repairs", 2026-12-22): the man's setting. One
    // setting: do not turn back one part. Fresh set: four-judge mean -5.93 +- 0.73, UTMOS22 +0.029 +- 0.018; ARCTIC 100: -4.60 +- 0.93,
    // +0.031 +- 0.022; all 16 cells better. docs/geckopeach-release3-20261221.md.
    plan: { GESTURE_KNOBS: { relLead: 1, corBody: 0.62, contactTip: 1 }, RATE_KNOBS: { vStress: 0.91, vWeak: 1.05 }, VOICE_KNOBS: { effortStart: 1.4, effortEnd: -1.4, accentPeakSyl: 0.25, nuclear: 0.6 }, VOWEL_KNOBS: { durTense: 0.85, funcIH: 0.15, onsetRamp: 0.025, onsetCreak: 0.6, onsetWords: 'a', aPreDN: 0.55, aPreC: 0.55, aPreVL: 0.55, andDrop: 3 }, CONS_KNOBS: { latArea: 0.5, nvLead: 0.04, votShort: 0.014, closureLead: 0.024, stopDur: 1.14, nasDur: 1.1, fricDur: 1.36 } } }, // andDrop 3 (weaka, 2026-12-21): "and a" right 22 -> 24 of 36 (aa), ARCTIC -0.01 +- 0.01 (judged without aPreC/aPreVL). // aPreDN 0.55 (dh2, 2026-12-21): fresh set -0.17 +- 0.09, no cell worse, UTMOS22 0.000; "a" after /d n/ missed 17 -> 6 of 32 (with the voiced medial /DH/: +0.04 +- 0.24, not adopted). funcIH 0.15 (2026-12-21): 150 sentences -0.61 +- 0.18, UTMOS22 -0.001. onset* (skill "a and the", 2026-12-21): -0.51 +- 0.21, no cell worse, UTMOS22 +0.003 +- 0.003; initial "a" missed 78 -> 23 of 112
}

// Add tuned data (src/voice-<name>.js) to a voice: its fields, its plan, its vowel shape offsets and table values.
function tune(v, t) {
  Object.assign(v, t.voice)
  if (t.source) v.source = { ...v.source, ...t.source }
  for (const [k, o] of Object.entries(t.plan || {})) v.plan[k] = { ...v.plan[k], ...o }
  if (t.shapeOffsets) v.shapeOffsets = t.shapeOffsets
  if (t.values) v.values = t.values
}
tune(VOICES.man, MAN_TUNED)
tune(VOICES.woman, WOMAN_TUNED)
tune(VOICES.boy, BOY_TUNED)
tune(VOICES.girl, GIRL_TUNED)

// man168: the man in a 16.8 cm tract with a 3.0 cm larynx tube and F4 in the vowel fit (articulators.js GEOMETRIES). A TEST voice for
// listening, not adopted: the four-judge rule failed (docs/geckopeach-geometry-20261221.md; skill "Tract geometry").
VOICES.man168 = { ...VOICES.man, geometry: 'man168' }

// Tunable constants of the voice source, the vowels and the prosody, in one
// object for black-box search (owner, 2026-12-15). The engine reads each one
// at use time, so changing a value here changes the next render; nothing
// copies them at import. The AudioWorklet has its own copy of this module:
// set knobs there through a message, not from the page. Why each exists and
// what was measured: the geckopeach skill, "Vowels and voice quality".
export const VOICE_KNOBS = {
  rdScale: 1, // multiplies each voice's Rd (LF shape; lower = more tense, brighter)
  returnPhase: 0.5, // multiplies the LF return-phase ratio Ra (higher = darker spectrum above about 1 kHz)
  breathiness: 0.3, // (harness run man-judgement16, 2026-12-16; was 1) multiplies each voice's aspiration noise during vowels and sonorants (not /h/ or stop aspiration)
  // Vowels (planner.js).
  vowelDur: 0.69, // vowel duration = Hillenbrand mean (citation h-V-d words, phrase-final) times this; 0.69 = 1/1.45, the planner's phrase-final lengthening
  tenseLax: 1, // exponent on each vowel's duration relative to the mean: 0 = all equal, 1 = as measured, 2 = contrast doubled
  visc: 1, // share of the measured 20%-to-80% formant movement (vowel-inherent spectral change) that is played
  viscAt: 0.33, // (harness run man-judgement16, 2026-12-16; was 0.45) fraction of the vowel at which the articulators start towards the 80% shape
  vowelSpeed: 1.38, // (harness run man-judgement16, 2026-12-16; was 1) multiplies the natural frequency of the four vowel shape modes (tongue body and jaw)
  // Pitch (planner.js, engine.js). Semitones (st) are about the voice's f0.
  accent: 1.37, // multiplies each voice's accent height (voice.accent, a fraction of f0; 0.2 x 1.37 = 4.2 st) (harness run man-judgement16, 2026-12-16; was 0.8)
  accentAlign: 0.6, // accent peak, as a fraction of the stressed vowel (0.45 tried for the man; skill "Prosody 2")
  accentStep: 1, // (harness run man-judgement16, 2026-12-16; was 0.88) downstep: each accent of a phrase is this share of the one before
  accentFall: 0.2, // s: fall time of an accent's bump after its peak (not the last accent of a phrase)
  // Accent timing in syllables (planner.js, skill "Accent timing"; 0 = off, the seconds and shares above). A phrase's
  // syllable clock puts its vowel onsets at 0, 1, 2 ... CMU ARCTIC bdl/slt: peak at 0.05 syllables after the vowel
  // onset (engine 0.35), rise 0.6-0.8 syllables, fall to the valley 1.1-1.2 syllables (half-time 0.4-0.5).
  accentPeakSyl: 0, // > 0: the peak is this many syllables after the stressed vowel's onset (replaces accentAlign)
  accentRiseSyl: 0, // > 0: the rise starts this many syllables before the peak
  accentFallSyl: 0, // > 0: the fall lasts this many syllables after the peak (replaces accentFall)
  accentFallShare: 0, // > 0 (and accentFallSyl 0): the fall lasts this share of the time from the peak to the next accent's vowel onset
  nuclear: 1.0, // extra scale on the last accent of a phrase with more than one accent
  // Top line in time (planner.js, skill "Pitch contour fit"; 0 = off): each accent's height falls by this many st per
  // second of its peak after the phrase start (at most to a quarter of its height). CMU ARCTIC bdl/slt: top line through
  // the peaks -1.5 st/s, the engine's -0.6 (the baseline only).
  accentDecl: 0,
  // Weak "a" after an accent (planner.js, skill "Weak a"; 0 = off): when the next vowel after an accented vowel is a
  // medial unstressed "a" in the next word, the accent's bump holds its height from the peak for this share of the time
  // to the middle of that "a", then falls (accentFall). CMU ARCTIC bdl/slt: such an "a" is -0.3 to +0.5 st re the
  // accented vowel; the engine's -3.1 to -3.9 after /p t k/ (the 200 ms fall runs through the closure).
  aHold: 0,
  // Unequal accents (planner.js; research/lessrobotic-20261222; 0 = off): every second accent of a phrase, counted back from the last and
  // never the first, loses the share accentAlt of its pitch height, and its word gets accentAltDb dB (negative) of effort.
  accentAlt: 0,
  accentAltDb: 0,
  pitchTop: 1.0, // st: the baseline at the start of a phrase (3 tried for the man)
  declination: 2.1, // (harness run man-judgement16, 2026-12-16; was 2.5) st: fall of the baseline over a phrase, at most (5.5 tried for the man)
  declinationRate: 1.6, // st per second: fall of the baseline in a short phrase
  finalLow: -3, // st: end of the voicing of a statement (-5 tried for the man)
  continuation: 1.2, // st above the baseline: end of a phrase before a comma
  questionRise: 1.35, // end of a question, times the voice's f0
  microprosody: 0.73, // (harness run man-judgement16, 2026-12-16; was 0.6) st: extra pitch at the start of a vowel after a voiceless obstruent, decays in 40 ms
  f0Smooth: 0.03, // time constant (s) of the engine's pitch movement; the planner sends targets this much early
  // Prominence (planner.js; measured against CMU ARCTIC bdl, geckopeach skill "Prominence"). Each syllable gets a
  // vocal effort in dB re an accented (primary-stress, content-word) syllable. The effort is carried by lung
  // pressure (share effortLung of the dB, through the engine's sqrt(pressure) voicing law, so the consonants of the
  // syllable weaken too), by the vocal-fold excitation (the rest), and by Rd: a weaker syllable has a laxer glottis
  // (larger Rd, steeper spectral tilt), as in real speech.
  promSecondary: -1, // dB: secondary-stress syllable of a content word
  promUnstressed: -2.5, // dB: unstressed syllable of a content word
  promFunc: -1.8, // dB: any syllable of a function word (FUNCTION_WORDS in g2p.js)
  effortLung: 0.3, // share of the effort change (in dB) made by lung pressure; 0 = vocal-fold gain only
  effortRd: 0.1, // Rd rises by this fraction per dB below accented effort (laxer voice, steeper tilt)
  // Effort declination over a phrase (planner.js; skill "Prosody 2"): dB added at the first syllable, at the last
  // vowel (linear between, by time), and extra dB on the last vowel. 0, 0, 0 = no declination.
  // Off (0, 0, 0). Fitted to CMU ARCTIC slt: 1.4, -1.4, -0.6 (first vowel +1.5 dB, last -2.1 dB re the median); bdl:
  // 2.35, -2.35, -2.75. Global 0; per voice since prosody 3 (2026-12-16): woman 1.4/0/0, girl 1.4/-1.4/0 in their `plan`.
  effortStart: 0,
  effortEnd: 0,
  effortFinal: 0,
  declLung: 0, // share of the declination dB made by lung pressure (0.3 = as effortLung: UTMOS22 lower, skill "Prosody 2")
  declRd: 0, // Rd follows the declination dB times this (1 = as the prominence effort: UTMOS22 lower)
  // Durations and reduction of weak vowels (planner.js), factors on the vowel's inherent duration.
  durSecondary: 0.85, // secondary stress
  durUnstressed: 0.77, // unstressed full vowel
  durUnstressedLax: 0.65, // unstressed AH or IH (the reduced vowels of CMUdict)
  durFunc: 0.65, // function word, on top of the stress factor
  reduceUnstressed: 0.2, // unstressed vowel shape moved this share towards the neutral tube (target undershoot)
  reduceFunc: 0.6, // the same for an unstressed vowel of a function word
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
  accentFall: [0.1, 0.6],
  accentPeakSyl: [0, 0.8],
  accentRiseSyl: [0, 1.5],
  accentFallSyl: [0, 2],
  accentFallShare: [0, 1],
  nuclear: [0.5, 1.3],
  accentDecl: [0, 3],
  aHold: [0, 1.5],
  pitchTop: [0, 3],
  declination: [0, 5],
  declinationRate: [0.5, 4],
  finalLow: [-6, 0],
  continuation: [0, 3],
  microprosody: [0, 1.5],
  questionRise: [1, 1.6],
  f0Smooth: [0.02, 0.12],
  promSecondary: [-6, 0],
  promUnstressed: [-10, 0],
  promFunc: [-10, 0],
  effortLung: [0, 1],
  effortRd: [0, 0.2],
  effortStart: [-3, 6],
  effortEnd: [-10, 3],
  effortFinal: [-6, 3],
  declLung: [0, 1],
  declRd: [0, 1],
  durSecondary: [0.6, 1.1],
  durUnstressed: [0.4, 1],
  durUnstressedLax: [0.35, 1],
  durFunc: [0.5, 1],
  reduceUnstressed: [0, 0.7],
  reduceFunc: [0, 0.8],
}

// The vowel table a voice plays: shapes (area-function weights, p20/p80) mixed towards voice.shapes, durations (durMs)
// and formant targets from voice.group. Without voice.shapes it is the group's own table (every voice since the
// retraining of 2026-12-15). Until then the woman used half the man's shapes (shapes: 'man', shapeMix 0.5; geckopeach
// skill, "Woman voice"): her old fits at 13.6 cm reached the women's formants only with wide lips (lipAp 2.2-2.8 cm).
const mixed = new WeakMap()
// voice.shapeOffsets: { vowel: [6 numbers] }, added to the shape weights (p, p20, p80) of the voice's own table (with
// `geometry`: of that geometry's table).
const shiftedTables = new WeakMap()
function shifted(own, off) {
  if (!off) return own
  let c = shiftedTables.get(off)
  if (!c) shiftedTables.set(off, (c = new WeakMap()))
  let m = c.get(own)
  if (!m) {
    m = { ...own }
    for (const [v, d] of Object.entries(off)) {
      m[v] = { ...own[v] }
      for (const key of ['p', 'p20', 'p80']) if (own[v][key]) m[v][key] = own[v][key].map((x, i) => (d[i] ? x + d[i] : x))
    }
    c.set(own, m)
  }
  return m
}
export function vowelsFor(vowelTable, voice) {
  // A voice with its own tract geometry (articulators.js GEOMETRIES) plays the shapes trained in it, under the same name.
  if (voice.geometry) return shifted(mixedTable(vowelTable, vowelTable.groups[voice.group], voice.group, voice.geometry.shapes || voice.geometry, 1), voice.shapeOffsets)
  const own = shifted(vowelTable.groups[voice.group], voice.shapeOffsets)
  if (!voice.shapes || voice.shapes === voice.group) return own
  return mixedTable(vowelTable, own, voice.group, voice.shapes, voice.shapeMix ?? 1)
}
// The group's table with the share w (shapeMix) of another table's shapes; durations and targets stay the group's.
function mixedTable(vowelTable, own, group, shapes, w) {
  if (shapes === group) return own
  if (!vowelTable.groups[shapes]) throw new Error('no vowel shapes ' + shapes)
  let m = mixed.get(vowelTable)
  if (!m) mixed.set(vowelTable, (m = {}))
  const key = group + '/' + shapes + '/' + w
  if (!m[key]) {
    const src = vowelTable.groups[shapes]
    m[key] = {}
    // shapeMix: share of the other group's shape (1 = all of it); the rest is the voice's own fit.
    const mix = (a, b) => (a && b ? a.map((x, i) => x + w * (b[i] - x)) : a)
    for (const v of Object.keys(own)) {
      const o = own[v]
      const t = src[v]
      m[key][v] = t ? { ...o, p: mix(o.p, t.p), p20: mix(o.p20, t.p20), p80: mix(o.p80, t.p80) } : o
    }
  }
  return m[key]
}
