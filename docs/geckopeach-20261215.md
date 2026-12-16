# Geckopeach: a physically modelled voice for the browser (2026-12-15)

Live pages:

- Voice demo: https://danbri.github.io/glitchcan-minigam/geckopeach/
- Vowel training with WebGPU: https://danbri.github.io/glitchcan-minigam/geckopeach/train.html
- Source: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach
- Skill (how to work on it): https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

## Status at the start of this work

The owner asked for work on "/geckopeach/, our voice engine for realtime TTS in browser". No such
directory existed. Checked on 2026-12-15: not on master (8e5b1748), not in the trees of the 266 remote
branches, not in any commit message, no hit in GitHub code search over the owner's repositories, and
no other session titled for it. The owner chose "build it new". Everything below is new.

The only earlier vocal-tract code in the repository is `lucidleangoose/src/worlds/dragonVoice.js`
(132 lines: a glottal pulse and two resonators for a dragon roar). Geckopeach does not use it.

## What it is

Text-to-speech and singing, computed sample by sample on the audio thread from a model of the human
vocal apparatus. No recorded speech is used. The parts, in signal order:

| Part | File | Model | Source of the method |
|---|---|---|---|
| Text to phones | `src/g2p.js` | CMU Pronouncing Dictionary (124,920 words, first pronunciation), letter-to-sound rules for other words, numbers to words | CMUdict via npm `cmu-pronouncing-dictionary` 3.0.0 (ISC wrapper, BSD-style dictionary) |
| Planner | `src/planner.js` | Phones to a gestural score: articulator targets with onset times, durations, pitch contour | Durations after Klatt (1979); gestural scores after Browman and Goldstein |
| Articulators | `src/articulators.js` | 11 articulators, each a critically damped second-order system with its own stiffness | Task dynamics, Saltzman and Munhall (1989) |
| Area function | `src/articulators.js` | Neutral tract + 4 cosine shape modes for vowels + superposed constrictions for consonants (tongue tip, tongue body, lips), fractional lip boundary | Story (2005), JASA 117:3231 |
| Glottis | `src/tract-core.js` | LF flow-derivative pulse from Rd, jitter, shimmer, slow f0 wander, aspiration gated by the open phase, vibrato | Fant (1995) Rd parameterisation; the closed form follows Pink Trombone (Neil Thapen, MIT) |
| Tract | `src/tract-core.js` | Kelly-Lochbaum waveguide, 2 steps per sample, power-normalised waves, nasal branch at the velum (three-port Householder junction), area-dependent lip reflection | Kelly and Lochbaum (1962); normalised ladder form (Gray and Markel) |
| Aerodynamics | `src/tract-core.js` | Oral pressure rises behind a closure and stops voicing (not when the velum is open); release burst scaled by the held pressure; turbulence noise at the narrowest section, gated by area | Ohala (1983) aerodynamic voicing constraint; Flanagan turbulence source placement |
| Engine | `src/engine.js` | Plays a score: event queue, articulator stepping every 32 samples, source smoothing | |
| Audio thread | `src/worklet.js` | AudioWorkletProcessor that runs the engine | |
| API | `src/geckopeach.js` | `GeckoPeach.create()`, `speak()`, `sing()`, `score()`, `stop()`, `setVoice()` | |
| WebGPU | `src/gpu-fit.js` | WGSL kernel: formants of many tract shapes in parallel, for training | |

Voices (`src/voices.js`): man, woman, boy, girl. Each has its own tract length (15.8, 13.6, 12.4,
12.2 cm), its own trained vowel shapes, f0, Rd and breathiness.

## Training

Vowel shapes are fitted, not hand-set. `tools/train-vowels.mjs` (Node) and `train.html` (browser,
WebGPU) find, for each speaker group and vowel, the four mode weights and two lip settings whose tract
gives the measured mean F1, F2 and F3 of Hillenbrand, Getty, Clark and Wheeler (1995), JASA
97:3099-3111. The measurements (1,668 tokens, 139 speakers) come from the R package phonTools, data
`h95`, fetched from https://raw.githubusercontent.com/cran/phonTools/master/data/h95.rda; group means
are in `geckopeach/data/hillenbrand1995-means.json`.

The fit uses the closed-form frequency response of the same discrete waveguide that the synthesiser
runs (`src/transfer.js`), so a trained shape gives the formants the engine plays. Result: all 48
vowels within 2.2% on F1 to F3 (worst: girl AA F1). Output: `geckopeach/data/vowels.json`.

Two findings from training:

1. With the first tract lengths (17.5 cm for men, the textbook value), front and open vowels (IY, EY,
   AE, EH, AA) all fell 5 to 14% low on all three formants, at every starting point. No shape change
   can fix an error that scales all formants; the tube was too long for them. Real speakers shorten
   the tract for these vowels (larynx raising, lip spreading), and MRI tract lengths for adult men are
   near 16 to 17 cm. With the base length 10% shorter (15.8 cm) and lip protrusion to lengthen it for
   rounded vowels, all vowels fit.
2. A hard lip boundary (a section is inside the lip region or not) made F1 jump 15% when lipLen
   changed by 1e-4 (found because rounding the stored value broke boy UH). The boundary section is now
   blended by its covered fraction, in JavaScript and in WGSL.

## WebGPU

Real-time synthesis stays in the AudioWorklet on the CPU. One voice costs about 4% of one core
(measured: 22 to 27 times real time on one core of this container). A GPU round trip per 128-sample
audio block would add more latency than the whole tract costs.

The GPU is used for search. `src/gpu-fit.js` evaluates 16,384 candidate vowel shapes at once (one
thread per shape: build the area function, sweep 493 frequencies through the tract, pick three peaks).
Measured 2026-12-15:

- GPU against CPU reference, 512 random shapes: maximum difference 0.01 Hz.
- Node with Dawn on Mesa lavapipe (a software GPU on the container's CPU cores): 16,384 shapes in 248
  to 291 ms. One CPU core: 256 shapes in 53 ms, so about 3.4 s for 16,384. A real GPU is faster still;
  not measured here (no GPU in this container).
- Chromium with Dawn's SwiftShader adapter: `train.html` trains all 12 vowels for one group in 9.9 s
  (5.3 s of it GPU search), same results as the Node training.

Run: `GECKO_WEBGPU=<scratch>/node_modules/webgpu/index.js node geckopeach/tools/gpu-check.mjs`.

## Faults found and fixed during the build

| Fault | Symptom | Fix |
|---|---|---|
| Pressure-wave Kelly-Lochbaum junctions are not energy-preserving when areas change in time | Waves grew without bound near closures ("quick", "human": peaks of 195 against a vowel RMS near 0.1) | Power-normalised waves: each junction is a rotation, the velum junction a Householder reflection; both preserve energy for any area trajectory |
| Oral pressure built up behind a closure while the velum was open | Voicing stopped during /m/ and /n/ | No pressure build-up when the velum port is open |
| Output was lip pressure | Sound radiated through closed lips | Output is volume velocity at the lips and nostrils, zero when closed |
| Output stage differentiated the LF pulse a second time | Spectrum tilted 6 dB per octave too bright | Removed; the LF pulse is already the flow derivative |
| Lip reflection a constant -0.85 | F1 bandwidth of /u/ 405 Hz (measured human values: 40 to 100 Hz) | Lip reflection from lip area: -0.97 for a small opening to -0.85 at 6 cm^2; glottal reflection 0.9. Bandwidths now 38 to 103 Hz (F1), 49 to 99 Hz (F2) |
| Noise and burst gains | /s/ 9 dB and /h/ 17 dB above vowels; bursts 28 dB above | Calibrated: /s/ and /sh/ 14 to 15 dB below vowels, peaks 11 to 18 dB above vowel RMS |

## Checks

`node geckopeach/tools/check.mjs` (3 s, no browser):

```
ok   tube closed form 558,1674,2791 vs 558,1674,2791
ok   48 trained vowels, worst error 2.2% (girl AA F1)
ok   man: vowels in rendered words, worst F1/F2 error 3.7% (hid F1 445 vs 429)
ok   woman: vowels in rendered words, worst F1/F2 error 7.5% (hood F1 480 vs 519)
ok   man: stable over every phoneme, peak 10.8 dB over vowel RMS
ok   woman: stable over every phoneme, peak 17.7 dB over vowel RMS
ok   boy: stable over every phoneme, peak 11.2 dB over vowel RMS
ok   girl: stable over every phoneme, peak 10.8 dB over vowel RMS
ok   speed: 25.7x real time on one core (3.9% of a core per voice)
```

Both pages were driven in headless Chromium: the demo loads the lexicon, speaks and sings with no
console errors; the training page trains on WebGPU with no console errors.

## Intelligibility: measured, and not yet good

A closed-set word test with an automatic recogniser (PocketSphinx 5, English model, decoding
restricted to each list; `tools/intelligibility.mjs` then `tools/asr-score.py`). eSpeak NG is the
baseline because it is the engine behind `speechSynthesis` in Chromium and Firefox on Linux. Chance
is 8 to 10%.

| Engine | h-vowel-d (12) | onsets (12) | codas (10) | digits (10) | all |
|---|---|---|---|---|---|
| eSpeak NG | 8 | 4 | 3 | 8 | 52% |
| Geckopeach man | 2 | 5 | 2 | 4 | 30% |
| Geckopeach woman | 1 | 3 | 2 | 4 | 23% |
| Geckopeach boy | 4 | 3 | 3 | 3 | 30% |
| Geckopeach girl | 3 | 3 | 1 | 2 | 20% |

What this shows and does not show:

- The recogniser is trained on natural speech and is a weak judge of any synthetic speech; it gets
  only 52% on eSpeak NG. Read the table as a regression measure, not as human scores.
- The h-vowel-d gap is not vowel quality as measured by formants: the same rendered words measure
  within 3.7% (man) of the target formants. Changing spectral tilt by pre-emphasis did not change the
  scores. The cause is not known. No person has listened to the output yet: this container has no
  audio output.
- On the onset list Geckopeach (man) scores above eSpeak NG (5 against 4).

## Consonants: aerodynamic noise sources (2026-12-15, later the same day)

The PocketSphinx test lost codas ("cap", "cash", "cast" heard as "can"/"cad") and fricative onsets ("sat",
"fat" heard as "that"). Measured on the renders: /s/ was 26 dB below the vowel with a centroid of 2-3 kHz
(eSpeak NG: about -8 dB and 5.5 kHz; CHIMERA: -11 to -17 dB and 5-7.6 kHz); /f/ was 37 to 44 dB down;
/v z dh/ were voicing only; word-initial /k/ had no audible burst; a final /t/ had a 6 ms burst and nothing after.

What changed (`src/tract-core.js`, `src/phonemes.js`, consonant parts of `src/planner.js`, three control
fields in `src/engine.js`):

- An aerodynamic model: flow through the glottis and the narrowest passage in series sets the oral pressure;
  frication goes as `P^1.5 sqrt(A)` (Stevens 1971), aspiration from an abducted glottis as `(1-P)^1.5 sqrt(Ag)`.
  The planner sets the glottal opening (`abduct`) for voiceless consonants; release frication, aspiration and
  VOT follow from the areas. Voicing falls as oral pressure rises (as before).
- Noise sources: differentiated once (radiation); at the teeth for sibilants; radiated directly for a jet out of
  the lips; source power independent of the place's corner frequency; jaw raised (front cavity capped at the
  teeth gap) for /s z t d/; voice bar through the walls during closures.
- Planner: closures and fricative constrictions lead the segment; the phrase starts with the first vowel's lips;
  final obstruents keep their release noise; a vowel is 0.7 as long before a voiceless obstruent in its word
  (Klatt 1979; this one line touches vowel timing, flagged for the vowel work).
- All tunable constants are in `CONS_KNOBS` / `CONS_KNOB_RANGES` (`src/phonemes.js`) for a later black-box search.

Levels after (man, dB re loudest frame, centroid): /s/ -11 to -15, 5.8-6.5 kHz; /sh/ -10 to -12, 4.0 kHz;
/f/ -26, flat to 7 kHz; /h/ -9 to -15; final /t/ release -10, final /p/ release -20; /b d/ closure -25;
/n m/ murmur -8 to -10. `check.mjs`: all 9 pass, crest 13 to 16 dB (limit 20).

PocketSphinx, same 44 words (`tools/intelligibility.mjs`, `tools/asr-score.py`):

| Voice | h-vowel-d | onsets | codas | digits | all, before | all, after |
|---|---|---|---|---|---|---|
| man | 2 to 5 | 5 to 5 | 2 to 4 | 4 to 7 | 30% | 48% |
| woman | 1 to 5 | 3 to 2 | 2 to 4 | 4 to 6 | 23% | 39% |
| boy | 4 to 4 | 3 to 3 | 3 to 2 | 3 to 5 | 30% | 32% |
| girl | 3 to 3 | 3 to 4 | 1 to 3 | 2 to 4 | 20% | 32% |

eSpeak NG: 52%. A second, scratch list of 58 consonant words (CV with /i u/, CVC with /i o/, VCV; not committed)
went from 34% to 52% (man) and 28% to 36% (woman); eSpeak NG gets 22% on it, so read it as a regression check only.

Still open: onsets are still heard as "that" (eSpeak NG has the same confusion, so part of it is the
recogniser); voiced fricatives /v z dh/ are mostly voicing; the woman's codas still go to "can". The h-vowel-d
gain came from /h/ and the final /d/, not from vowel quality.

## Limits, stated plainly

- No listening test has been done. All judgements above are by measurement.
- One-dimensional tube: no lateral channel for /l/, no side branches (piriform sinuses), no
  sublingual cavity. /l/ and /r/ are approximations.
- Frication spectra are shaped by a corner frequency per place as well as by the cavity in front of the source.
- No source-tract interaction (the glottal flow does not respond to the tract load).
- The f0 model is a declination line with accents on stressed syllables of content words and a
  boundary tone; it has no prosodic phrasing beyond punctuation.
- English only (American English data and dictionary).

## Next steps, in order of expected effect on realism

1. A listening session by the owner on the demo page, with notes per phoneme class. Then fix the
   worst class first. A stronger recogniser (Whisper) would make the automatic test useful; its model
   files are on huggingface.co, which this environment's network does not allow.
2. Formant transitions: train consonant loci (F2 onset per place of articulation) against published
   locus data, the same way the vowels were trained.
3. Train against recordings, not only means: fit articulator trajectories to a recorded utterance by
   analysis-by-synthesis on WebGPU (spectral distance per frame). The kernel in `gpu-fit.js` is the
   start: it would need a time-domain or frame-wise objective.
4. Source-tract interaction and a two-mass or body-cover vocal fold model in place of LF, for singing
   (register changes, voice breaks).
5. Prosody: phrase breaks from syntax, a better duration model (sum of segment factors trained on a
   corpus).
6. Performance: move the tract to WebAssembly SIMD if many voices must run at once (a choir); one
   voice already costs about 4% of a core.

## Vowels, voice quality and pitch (later on 2026-12-15)

Problem: on h-vowel-d words PocketSphinx heard Geckopeach man 2/12 and woman 1/12 (eSpeak NG 8/12), although the
steady formants were within 4% of target. Details, methods and the faults: the geckopeach skill, "Vowels and
voice quality".

New references: the Hillenbrand (1995) archive with all 1,668 recordings and the 20%/50%/80% formant data,
https://github.com/santiagobarreda/hillenbrand_et_al_1995. On the same PocketSphinx test, the real speakers
score 65% (men) and 46% (women). A classifier trained on those recordings (`geckopeach/tools/vowel-classifier.py`)
gets 86-87% on held-out real speakers.

What was wrong and what changed:

| Fault found | Fix |
|---|---|
| Woman's /d/ closure left 0.011 cm^2 open (constriction degree capped at 1), no pressure stop, the voiced closure 7 dB louder than the vowel | Degree above 1 widens the closure (`articulators.js`) |
| Source too dark: H1 above the F1 peak, 2-4 kHz 6 dB below real men | Lower Rd per voice, LF return phase halved (`VOICE_KNOBS.returnPhase` 0.5) |
| Vowels were static (one shape per vowel) | Shapes trained for the 20% and 80% formants too; the vowel moves from steady to 80% |
| Vowel lengths from Klatt's table (IY 155 ms against IH 135) | Measured h-V-d means per speaker group, times `vowelDur` 0.69 (= 1/1.45: the measured words are phrase-final, and the planner adds 1.45 for phrase-final) |
| Every accent rose through its vowel and reset at the next word; the final fall of a statement came after voicing ended | Rise-fall accents with partial hold, nuclear fall inside the vowel, boundary tones inside the last vowel |

Results. Measured twice: on the tree before the consonant work, and after rebasing onto it (master with the
consonant changes, commit d6db8b9e's content), which already moved PocketSphinx h-V-d to 5/12 for both voices.

| 12 words each | PocketSphinx h-V-d | PocketSphinx all 44 | real-speaker classifier h-V-d |
|---|---|---|---|
| eSpeak NG | 8 | 52% | 5 |
| man: old tree / with this work | 2 / 4 | 30% / 32% | 5 / 9 |
| woman: old tree / with this work | 1 / 5 | 23% / 30% | 5 / 9 |
| man: consonant master / master + this work | 5 / 5 | 48% / 39% | 5 / 6 |
| woman: consonant master / master + this work | 5 / 5 | 39% / 30% | 5 / 8 |

With 3 pitches per word (more tokens, less noise), consonant master against master + this work: h-V-d on
PocketSphinx man 14 to 17 of 36, woman 13 to 12; classifier man 15 to 18, woman 15 to 23; onsets, codas and
digits together man 46 to 37 of 96, woman 34 to 27. So on top of the consonant work the vowels gain on the
real-speaker judge and lose nothing on PocketSphinx, but the consonant lists LOSE 7 to 9 words of 96. Each part
reverted alone (closure fix, source tilt, vowel movement, vowel length, pitch) won back 2 to 8 words, none all of
it (noise is about 4): the consonant settings were tuned by PocketSphinx against the old vowels and source. The
knob search should tune both sets together.

All tunable constants of this work are in `VOICE_KNOBS` / `VOICE_KNOB_RANGES` (`geckopeach/src/voices.js`), for
black-box tuning. Not done: no person has heard the new pitch contour; F4 and the higher formants are still too
high and too sharp (see the skill); the bench page audio was not rebuilt.

## Pitch, third contour (later on 2026-12-15)

Owner's blind A/B (bench pairs, "It's easy to tell the depth of a well.", man voice): the v1 engine had the MORE
natural pitch than v2; on clarity the pairs were mixed. Earlier, on v1, "odd pitch" was the one fault ticked.

| Contour | What was wrong | p5-p95 range, 8 Harvard sentences (st) |
|---|---|---|
| Real man, CMU ARCTIC bdl (40 statements, Hub `MikhailT/cmu-arctic`) | (reference) | median 6.8 |
| eSpeak NG en-us | (reference) | 5.4 |
| v1 (b3782b98) | Accent rose through the whole stressed vowel, reset at the next word (saw tooth); final fall after voicing ended, so statements ended rising | 4.9 |
| v2 (9e37108e) | Step jumps to an early peak, every word high-then-falling; final low reached at 30% of the last stressed vowel and held as a low plateau; larger range | 6.2 |
| v3 (now) | Continuous contour sampled every 10 ms, declination 2.5 st, late peaks (0.6 of the vowel), downstep 0.88, final fall to -3 st at the end of voicing, microprosody | 5.0 |

Bench sentences birch / glue / well: eSpeak 5.7 / 6.6 / 5.7; v1 4.2 / 6.7 / 5.3; v2 7.1 / 7.5 / 6.7; v3 5.4 / 5.9 / 5.0.
Pitch tracks (pYIN): ![v1, v2, v3 and eSpeak pitch tracks](geckopeach-pitch-20261215.png). Tool:
`geckopeach/tools/pitch-compare.py`. Model and knobs: the geckopeach skill, "Prosody".

Listening set for the owner: https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html section "A/B pairs,
round 2" (4 pairs, pitch only, same engine; 2 against the v1 contour, 2 against v2). Key: `geckopeach/bench/ab2/key.json`.
Not changed: the slow f0 wander and jitter in tract-core.js (another session owns that file).

## Acoustics: radiation, larynx tube, piriform branch, losses (later on 2026-12-15)

The ceiling experiment (docs/geckopeach-control-model-20261215.md, part 3) put the limit on the tube acoustics. Changes
(`src/tract-core.js` ACOUSTIC, `src/transfer.js`, `src/articulators.js` LARYNX, the WGSL in `src/gpu-fit.js`, vowels
retrained): Flanagan lip radiation load as a reflection filter, a narrow larynx tube, a piriform side branch, more
per-step loss. The closed form still equals the time-domain tract (check.mjs, new check). Numbers and what did not
help: the geckopeach skill, "Acoustics". Summary, man voice:

| | before | after |
|---|---|---|
| F4 median (12 vowels) | 4132 Hz | 3878 Hz |
| B1 / B2 / B3 / B4 median | 94 / 88 / 74 / 52 Hz | 66 / 90 / 136 / 114 Hz |
| Whisper base.en WER heldout2 clean / tel | 0.821 / 0.911 | 0.700 / 0.765 |
| Whisper base.en WER heldout clean / tel | 0.643 / 0.839 | 0.740 / 0.747 |
| Whisper base.en WER train clean / tel | 0.742 / 0.831 | 0.716 / 0.829 |

After rebasing onto pitch contour v3, and with `outGain` 3.4 (restores the vowel level against the sources that
bypass the tube), Whisper base.en clean / tel: heldout2 0.788 / 0.838 -> 0.714 / 0.791, train 0.822 / 0.839 ->
0.739 / 0.818, heldout 0.697 / 0.688 -> 0.723 / 0.663; small.en heldout2 0.810 / 0.853 -> 0.753 / 0.821. Direction
consistent, single differences within 1-2 SE. Band levels and the classifier: the geckopeach skill, "Acoustics".

## Second acoustic backend: Klatt formant synthesiser (later on 2026-12-15)

Question: is the tube (the acoustics) or the planner and articulators (the control) what makes Geckopeach
hard to understand? eSpeak NG, a formant synthesiser, is easy to understand. So `geckopeach/src/formant.js`
adds a Klatt-style cascade/parallel formant synthesiser (Klatt 1980, JASA 67:971; Klatt and Klatt 1990,
JASA 87:820) that takes the SAME control stream as the tube: the same score from planner.js, the same
articulators, the same area function per control block, the same air model.

- Source: the LF glottis of tract-core.js (jitter, shimmer, breathy and abducted aspiration noise), into the cascade.
- Cascade: F1-F3 every 5 ms from the area function, with the closed-form transfer of the same discrete tube
  (`transfer.js formantsCPU`), so vowel targets are the trained Hillenbrand shapes and transitions follow the
  articulators. F4-F6 fixed (3300, 3850, 4900 Hz times 15.8 cm / tract length), Klatt bandwidths (70, 90, 150,
  250, 300, 600 Hz; B1 widens near a closure). Nasal pole-zero pair opens with the velum; nasal murmur when the
  mouth is shut and the velum open; a low-passed voice bar in closures.
- Parallel branch: frication and release bursts, noise through per-place resonators (relative amplitudes after
  Klatt 1980 Table III; velar bursts track F2), driven by the tube's own quasi-steady air model
  (oral pressure, v^3 sqrt(A)), so the planner's `fricGain`, `abduct`, `burstGain` mean the same in both backends.
- Levels matched to the tube (man): vowel RMS equal; /s/ -12 dB, /sh/ -12, /f/ -27, /th/ -26, /h/ -15, nasal
  murmur -8 to -9, voiced closure -26 to -30 dB re the loudest frame (the skill's targets). The tube's /s/
  measured -4 dB with a 15 kHz centroid (0-24 kHz) in the same test: louder and higher than the targets.
- `HybridCore`: the tube for all voiced sound and glottal noise (supraglottal noise and bursts off), plus the
  formant parallel branch for frication and bursts.

Select it with `renderScore(score, voice, fs, { backend: 'formant' })`, `GeckoPeach.create({ backend: 'formant' })`
or `gp.setBackend('hybrid')`, `node geckopeach/tools/render.mjs "Text." out.wav man formant`, `tune.py --backend`,
and the "Sound" selector on https://danbri.github.io/glitchcan-minigam/geckopeach/ and the live box of
https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html . The tube stays the default.
check.mjs: the formant backend meets the same vowel bound (man worst 7.9%, woman 5.4%), and both new backends
pass the stability check for all four voices.

### Result: Whisper small.en, seeded judge, clean, Harvard lists 1-5 (50 sentences)

`python3 -I geckopeach/tools/tune.py --out EV --eval --sets train,heldout,heldout2 --conds clean --model small.en
--voice man|woman --backend tube|formant|hybrid`; eSpeak NG (`-v en-us`, woman `en-us+f3`) rendered and scored
with the same `Judge` (scratch script). Default knobs (not `data/knobs-man.json`). Engine: master after the
acoustics commits (4d1c62a1, e1c119ca: lip radiation load, larynx tube, piriform branch, outGain), with this backend.

| WER | train (20) | heldout (10) | heldout2 (20) | all 50 | paired vs tube (50) |
|---|---|---|---|---|---|
| man, tube | 64.8% | 70.7% | 75.3% | 70.2% | |
| man, formant | 68.3% | 87.0% | 75.0% | 74.7% | +4.5 +- 4.7 points |
| man, hybrid | 70.8% | 68.4% | 83.3% | 75.3% | +5.1 +- 2.7 |
| eSpeak NG en-us | 18.1% | 17.7% | 7.7% | 13.9% | |
| woman, tube | 79.1% | 76.3% | 85.9% | 81.2% | |
| woman, formant | 68.0% | 67.3% | 81.9% | 73.4% | -7.8 +- 5.8 |
| woman, hybrid | 71.5% | 75.5% | 90.5% | 79.9% | -1.4 +- 4.4 |
| eSpeak NG en-us+f3 | 25.1% | 19.9% | 18.6% | 21.5% | |

(+- is one standard error of the paired difference over sentences. This judge keeps the seeded temperature
fallback and has no homophone table, so eSpeak scores 18% on lists 1-2 here, 9% with whisper-score.py.)

A first run on the tube BEFORE the acoustics commits (same day, an older formant.js whose closures gave a false F1,
see below) gave: man tube 78.1, formant 69.0, hybrid 73.3%; woman tube 84.3, formant 71.0, hybrid 82.1%. The new
acoustics took the tube down 7.9 +- 4.0 points (man); the formant backend did not follow (it uses only F1-F3).

Interpretation:
- A Klatt synthesiser on our score is no better than the tube: within 1-1.5 SE of it (man +4.5, woman -7.8 points),
  and 55-60 points behind eSpeak NG, which is the same kind of synthesiser. So the bottleneck is the CONTROL: the
  planner's timing and gestures, the articulator dynamics and the area-function model (the formant backend still
  takes its F1-F3 from our articulators). The tube acoustics are not what makes the voice hard to understand.
- Hybrid (tube voice, Klatt frication and bursts): no gain (+5.1 +- 2.7 man, -1.4 +- 4.4 woman). Frication colour is
  not the problem either.
- Transcripts keep the stressed content words and lose onsets and short function words in every backend
  ("The bird can move side on its new legs", formant; "The bird can also eat that as a mole...", tube).
- Next test that splits control further: drive the same cascade from per-phone formant targets with Klatt's
  transition rules (consonant loci, timing from planner.js), bypassing the articulators. If that comes close to
  eSpeak, the articulator/area model is the fault; if not, the planner's timing and source events are. A cheaper
  first step: eSpeak NG's own phone durations and pitch (`espeak-ng -x --pho`) on our planner, formant backend.

Fault found while building it: a closed tract radiates nothing, so the peak picker read nonsense formants during
closures (F1 2.5 kHz in a /g/), and the jump at the release rang 24 dB over the vowels (girl, check.mjs crest). Now
every section is held open to at least 0.06 cm^2 for the formant computation, so F1 falls towards its closure locus.

Bench: https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html has columns "Gecko man, formant backend"
and "Gecko man, hybrid backend" (birch, glue, well; `bench-build.py backends`).

## Obstruents by measurement (later on 2026-12-15)

Owner priority: comprehension. The ceiling experiment and the comprehension audit
(docs/geckopeach-comprehension-20261215.md) put the remaining errors on consonants. This pass fitted fricatives,
bursts and aspiration per place of articulation to real speech: CMU ARCTIC bdl (man) and slt (woman), 30 sentences
each, phones aligned with PocketSphinx (tools/ceiling-ref.py), against Geckopeach renders of the same sentences with
the rule planner (tools/obstruents.mjs). Both sides are measured by the same code (tools/obstruents.py) at 16 kHz.
Method, knobs and the faults found: the geckopeach skill, "Obstruents by measurement".

Inverse filtering: the median spectrum of each class (250 Hz bins, dB re the neighbouring vowel) of the recording
minus that of the render is the source correction the engine needs, because the engine's own tract transfer
(as rendered, the same shape for both terms) divides out. It was implemented as a per-place peaking filter and a
second low-pass corner on the turbulence source (`CONS_KNOBS` `*Pk`, `*PkDb`, `*Lp`), a fourth-order cut at
`noiseTop` 9 kHz on all noise, and a low-pass on the release transient (`burstLp` 3.5 kHz). Several of the largest
errors were not source spectra but timing faults in the planner (release events undoing the next consonant,
a vowel lip event undoing a following /v/, a late velum after nasals) and aerodynamics (no oral pressure in voiced
fricatives, glottal noise in voiceless ones).

Real / before (origin/master 8b7a8ea7) / after, man (bdl); level dB re the neighbouring vowel, centre of gravity
0.5-8 kHz, `hi12` = share of power above 12 kHz (renders only, 48 kHz), VOT of word-initial stops before a vowel:

| class | level | centre of gravity (kHz) | other |
|---|---|---|---|
| /s/ | -7.2 / -7.8 / -3.2 | 5.31 / 5.87 / 5.42 | hi12 - / -3.1 / -27.0 dB |
| /z/ | -8.0 / -4.0 / -7.7 | 5.08 / 1.48 / 5.23 | 4-8 kHz band -1.7 / -28.0 / -3.0 dB |
| /sh/ | -9.0 / -11.2 / -9.2 | 4.21 / 2.10 / 3.56 | |
| /f/ | -29.1 / -29.3 / -29.0 | 5.23 / 5.37 / 4.86 | hi12 - / -1.6 / -22.2 dB |
| /v/ | -11.0 / -4.3 / -11.4 | 1.64 / 1.06 / 1.84 | |
| /th/ | -18.8 / -20.8 / -23.9 | 5.27 / 1.99 / 6.00 | |
| /dh/ | -18.1 / -4.4 / -15.4 | 3.48 / 0.80 / 2.05 | narrowest area 0.07-0.15 -> 0.044 cm^2 |
| /h/ | -12.7 / -15.1 / -12.3 | 2.21 / 2.16 / 2.16 | 4-8 kHz band -17.3 / -9.2 / -10.9 dB |
| /p/ burst | -17.7 / -18.4 / -21.8 | 1.62 / 4.65 / 2.46 | VOT 32 / 67 / 45 ms |
| /t/ burst | -10.9 / -9.2 / -9.8 | 3.49 / 4.70 / 4.76 | VOT 45 / 26 / 25 ms |
| /k/ burst | -18.4 / -15.0 / -17.0 | 2.04 / 2.77 / 1.86 | VOT 50 / 47 / 52 ms |
| closures | -52 to -61 / -108 to -118 / -58 | | |

Woman (slt), same columns: /s/ -12.5 / -17.5 / -15.5 dB, 6.46 / 6.09 / 5.86 kHz, hi12 - / -1.0 / -20.2 dB; /z/
-6.8 / -3.3 / -10.1 dB, 5.95 / 0.83 / 3.69 kHz; /sh/ -11.2 / -14.6 / -12.7 dB, 4.34 / 2.04 / 3.73 kHz; /f/ -26.5 /
-31.5 / -32.3 dB; /v/ -8.7 / -4.1 / -10.9 dB; /th/ -22.7 / -19.8 / -21.3 dB, 5.07 / 2.21 / 6.61 kHz; /dh/ -8.9 /
-3.9 / -17.4 dB; /h/ -9.8 / -16.7 / -14.0 dB; /p/ burst 2.22 / 4.67 / 2.57 kHz, VOT 25 / 62 / 43 ms; /t/ VOT 47 /
50 / 50; /k/ VOT 55 / 43 / 48; closures -41 to -47 / -96 to -121 / -60 dB.

Whisper base.en, seeded judge (tools/tune.py --eval, sets train 20, heldout 10, heldout2 20 sentences), WER before
-> after, paired difference +- SE:

| voice | set | clean | tel |
|---|---|---|---|
| man | train | 0.739 -> 0.410 (-0.329 +- 0.062) | 0.818 -> 0.401 (-0.417 +- 0.066) |
| man | heldout | 0.723 -> 0.212 (-0.511 +- 0.053) | 0.663 -> 0.324 (-0.339 +- 0.074) |
| man | heldout2 | 0.714 -> 0.412 (-0.302 +- 0.056) | 0.791 -> 0.568 (-0.223 +- 0.087) |
| woman | train | 0.788 -> 0.463 (-0.325 +- 0.055) | 0.941 -> 0.551 (-0.390 +- 0.070) |
| woman | heldout | 0.700 -> 0.482 (-0.218 +- 0.064) | 0.791 -> 0.413 (-0.378 +- 0.067) |
| woman | heldout2 | 0.832 -> 0.548 (-0.284 +- 0.066) | 0.956 -> 0.589 (-0.367 +- 0.089) |

An intermediate state (spectra, aerodynamics and the planner faults, before `noiseTop`, the VOT time line, /dh/ and
the closure floor) gave about two thirds of this (man heldout2 -0.206 / -0.189; woman -0.313 / -0.396). Nothing was
tuned on Whisper: every value was set from the ARCTIC measurements.

Single words, Whisper small.en (tools/intelligibility.mjs + whisper-score.py, 44 words, clean): man 25% -> 30%,
woman 41% -> 25%, eSpeak NG 43%. The woman's words got worse: initial /k h/ and /f/ are now heard as /p/ or lost
("cat" > "pet", "hat" > "pet", "four", "five" > "bye"). Single words are noisy (one word = 2.3 points) and have no
context, but this is a real lead for the next pass: the woman's /f/ is still 6 dB weak and her /k/ release may read
as labial. check.mjs passes (largest crest 12.6 dB over vowel RMS, man; limit 20).

## Word onsets: velar fronting, phrase-initial constrictions, lip noise (later on 2026-12-15)

The obstruent fit (above) cut sentence WER but single words got worse for the woman: word-initial /k f/ were heard
as /p/ or lost. Diagnosis by measurement of the onset alone (tools/obstruents.py `onset`: burst, VOT, aspiration
and fricative level with times from the signal, the same on renders, eSpeak NG and recordings), against CMU ARCTIC
bdl/slt tokens by following vowel and real isolated words (Google Speech Commands v0.02, CC BY 4.0; "cat", "happy",
"house", "four", "five", "follow", "forward"; tokens with a floor less than 35 dB under the vowel left out).
Method and the faults: the geckopeach skill, "Word onsets".

Causes, with the measurement that showed each:
1. /k/ before a front vowel: real bursts peak at 3.0-3.2 kHz (ARCTIC, n=4 per speaker) and 2.8 kHz (Speech
   Commands "cat", n=24), with the 2-4 kHz band on top and 1-2 kHz 13-15 dB under it. The engine closed at the
   velar place whatever the vowel: peak 1.75 kHz (man), 1.94 kHz (woman), 1-2 kHz band on top, the same as its /p/.
   Fix: velar fronting (`velFront`, planner.js `fronted()`): 2.25 / 2.56 kHz, 1-2 kHz band 14 dB under.
2. Phrase-initial /f/: the lips began at the first vowel's opening and the glottis opened before they closed, so the
   word began with about 40 ms of [h] (traced: 0.3-2 cm^2 at the lips while glottal turbulence peaked). Fix: a
   phrase-initial stop, nasal or fricative gesture leads by `initLead` 60 ms and a fricative's glottis opens at the
   segment start; the 0-1 kHz band of /f/ fell from -5..-7 to -23 dB re the segment.
3. The woman's lip-jet noise was weak: /f/ -31.1 dB re vowel in sentences (slt -26.5), /p/ burst 3 dB and /v/ 2 dB
   under slt, while the man matched bdl. Fix: per-voice `lipNoise` (man 1.2, woman 2): woman /f/ -26.7 dB.

Isolated words, base (origin/master 00d92469) -> this commit, dB re vowel, median; Speech Commands in brackets:
/k/ burst peak man 1.75 -> 2.25 kHz, woman 1.94 -> 2.56 kHz (2.81); /k/ aspiration -15.5 -> -16.5, -19.0 -> -18.1
(-14.6); /f/ level -31.1 -> -28.8, -32.5 -> -26.8 (-21.3, noisy); /h/ unchanged -13.9 / -15.7 (-19.1, noisy).

Single words (tools/intelligibility.mjs, 44 words, clean), base -> this commit:

| judge | Gecko man | Gecko woman | eSpeak NG |
|---|---|---|---|
| Whisper small.en | 30% -> 39% | 25% -> 36% | 43% |
| Parakeet-TDT 0.6B (harness/judges.py) | 23% -> 30% | 23% -> 32% | 39% |

Now right with both judges: cat, cash, can (woman), cast, catch (Whisper). "four" and "fat" moved from "bye"/"that"
to "fire"/"vet" (a labiodental now heard). Still wrong: initial /h/ is heard as a stop ("heed" > "paid", "hat" >
"pet"), coda /p b/ as /t d/ ("cap" > "cat"), most h-V-d vowels.

Sentences, Whisper base.en seeded judge (tools/tune.py --eval, clean / tel), base -> this commit, paired difference
+- SE: man heldout2 0.412 -> 0.411 (-0.001 +- 0.036) / 0.462 -> 0.486 (+0.024 +- 0.022); man train -0.005 / -0.033,
heldout +0.010 / -0.058. Woman heldout2 0.522 -> 0.440 (-0.082 +- 0.045) / 0.567 -> 0.523 (-0.044 +- 0.046); woman
train -0.058 / -0.020, heldout -0.052 / -0.015. No set is worse beyond its standard error. check.mjs passes (largest
crest 13.2 dB over vowel RMS, woman).

Tried and not taken (ARCTIC spectra no closer, details in the skill): a low-pass or a lower band on glottal
turbulence, release frication over the whole VOT, no second corner on velar noise. Open: /h/ has 6-12 dB too much
at 1-3 kHz (sharp formants: the tract model has no glottal loss for an open glottis), and /t k/ aspiration in
sentences is 8-20 dB weak at 3-7 kHz.

## /h/ onset (later on 2026-12-15)

Word-initial /h/ was heard as a stop: "heed" > "paid" (Whisper small.en) and "page" (Parakeet-TDT), "hayed" > "paid",
"hat" > "pet", "hod" > "cut"/"tad", "hood" > "good". Method and the knobs: the geckopeach skill, "/h/ onset"
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

Measured, real isolated words from Google Speech Commands v0.02 (validation shard of `barto17/speech_commands`, CC BY
4.0; label 24 "happy", 25 "house", checked by Parakeet 10/10 and 9/10), against renders of the same words, 5 ms
frames, times in ms before voicing onset, medians:

| | noise audible (floor + 10 dB) | within 10 dB of plateau | within 6 dB | within 3 dB |
|---|---|---|---|---|
| Speech Commands "happy" (n=43) | 112 | 40 | 25 | 20 |
| Speech Commands "house" (n=36) | 115 | 48 | 35 | 28 |
| Gecko woman, before | 75 | 60 | 50 | 35 |
| Gecko woman, after | 88 | 40 | 30 | 25 |

Before, the engine's noise went from the floor (-59 dB re vowel) to -33 and -25 dB in two 10 ms frames: the glottis
opened in one step (abduct 0 -> 0.85 with the 12 ms smoothing of engine.js), which is the envelope of a release.
Real /h/ climbs about 3 dB per 10 ms. Level (-15 to -17 dB re vowel; Speech Commands -18) and the spectrum
relative to the following vowel (2-8 kHz +10 to +15 dB; real +9 to +15) were already close, so they were not changed;
the earlier note that /h/ was "6-12 dB too bright at 1-3 kHz" compared absolute spectra, which carry the engine's own
vowel colour.

Fix (src/planner.js aspirate branch, src/phonemes.js knobs `hAbduct`, `hRise`, `hRiseDb`, `hLead`): after silence the
glottis opens as a 10 ms staircase over 80 ms from 40 ms before the /h/ segment, with each step chosen so the
turbulence (about abduct * sqrt(Ag)) rises evenly by 30 dB; the following vowel's tongue gesture leads by the same
extra 40 ms. /h/ inside a phrase is unchanged. Also added, default off: `openGlottisR` (glottal-end reflection at
full abduction, src/tract-core.js); 0 to 0.3 moved every /h/ band by less than 2 dB.

Single words hat, heed, hid, hayed, head, had, hod, hawed, hoed, hood, who'd, hud, heard (13), clean; "h heard" =
the hypothesis starts with h or wh; before (origin/master 9c283758) -> after:

| judge | voice | exact | h heard |
|---|---|---|---|
| Whisper small.en | man | 3 -> 4 | 11 -> 13 |
| Whisper small.en | woman | 2 -> 2 | 7 -> 13 |
| Parakeet-TDT | man | 1 -> 2 | 10 -> 13 |
| Parakeet-TDT | woman | 0 -> 3 | 6 -> 12 |

The remaining misses are vowels and codas ("hid" > "head", "hood" > "heard", "who'd" > "hoot", "hud" > "hard"), not
the /h/. Parakeet woman "hud" > "and" is the one /h/ still lost.

Sentences (tools/tune.py --eval, Whisper base.en seeded, clean / tel), before -> after, paired difference +- SE:
man train 0.424 / 0.396 -> +0.000 / +0.000, heldout 0.313 / 0.319 -> +0.000 / +0.014 +- 0.014; woman train
0.400 / 0.510 and heldout 0.404 / 0.405 -> +0.000 on every cell. Only a phrase-initial /h/ changes, and few Harvard
sentences start with one. check.mjs passes.

## Prominence (later on 2026-12-15): stress, effort, weak vowels (2026-12-15)

Code: `plan()` in `src/planner.js` (the "Prominence" loop and the vowel duration and reduction lines); `effort` in
`src/engine.js`; knobs `prom*`, `effort*`, `dur*`, `reduce*` in `VOICE_KNOBS` (`src/voices.js`, with ranges).
- Each syllable gets a vocal effort E in dB re an accented syllable (primary stress, content word): `promSecondary`,
  `promUnstressed`, `promFunc` (any syllable of a FUNCTION_WORDS word). One event at the syllable onset (20 ms early)
  sets three source targets together: `lung` = 10^(E x `effortLung` / 10) (the engine's voicing goes as the square
  root of the transglottal drop, so this share of the dB comes from pressure, and the syllable's consonants weaken
  too), `effort` (a gain on the vocal-fold excitation, the rest of the dB; engine.js multiplies `voicing` by it) and
  `Rd` = voice Rd x (1 - `effortRd` x E) (laxer glottis, steeper tilt). planSong drops these events (it skips 'lung').
- Accented syllables stay at lung 1, effort 1: the consonant and crest calibration is unchanged for them.
- Measure: 40 CMU ARCTIC bdl sentences (a0001-a0046 with all words in our lexicon; `tools/ceiling-ref.py --n 40`),
  phone times by PocketSphinx with our phones, stress and function-word class from our g2p; the engine renders the
  same texts and uses its own segment times. Per vowel: level over the middle 60% at 16 kHz, dB re the sentence's
  median accented vowel; tilt = 1-4 kHz band minus 0-1 kHz band; F1/F2 (Praat Burg) dispersion in Bark from the
  speaker's vowel centroid. Scratch scripts (not committed): gen.mjs (render + segments with stress), meas.py, form.py.

| median per class | n | real bdl level / tilt / dur | before level / tilt / dur | now level / tilt / dur |
|---|---|---|---|---|
| accented (stress 1, content) | 219 | 0 dB / -8.0 / 100 ms | 0 / -11.3 / 175 | 0 / -11.3 / 175 |
| secondary (stress 2) | 14 | -1.8 / -6.5 / 90 | -0.7 / -10.0 / 158 | -1.7 / -10.2 / 158 |
| unstressed, content | 149 | -3.6 / -11.8 / 50 | -1.4 / -12.6 / 74 | -3.5 / -13.9 / 87 |
| function word | 188 | -2.5 / -10.2 / 50 | -0.9 / -12.8 / 96 | -2.7 / -13.9 / 88 |

  So the real contrasts are SMALLER than textbook figures: unstressed vowels are 3.6 dB down (IQR -5.8 to -1.1), not
  6-10 dB. Tilt steepens by 3.8 dB (unstressed) and 2.2 dB (function) in real speech; now 2.6 and 2.6 (before 1.3,
  1.5). Duration ratio to accented: real 0.50 / 0.50, before 0.42 / 0.55, now 0.50 / 0.50. (Absolute engine vowels
  are 75% longer than bdl's PocketSphinx spans; that is `vowelDur`, not this work.)
- Reduction: the engine ALREADY over-reduced unstressed content vowels. Dispersion ratio to accented: real 0.71
  (unstressed) and 0.73 (function); before 0.59 and 0.81 (unstressed /iy/ 1.58 Bark against real 2.43). Now
  (`reduceUnstressed` 0.3 to 0.2, unstressed durations x1.19, `reduceFunc` 0.45 to 0.6, `durFunc` 0.72 to 0.65):
  0.76 and 0.82. bdl reads carefully: his function-word /iy/ ("he", "we") is not reduced at all.
- Whisper, seeded judge (`tune.py --eval`, base.en, man; paired difference new - before, +- SE): train clean
  -0.067 +- 0.052, tel -0.012 +- 0.040; heldout -0.050 +- 0.055, +0.032 +- 0.061; heldout2 -0.008 +- 0.046,
  +0.007 +- 0.064. small.en, heldout2: WER clean 0.753 -> 0.729, tel 0.821 -> 0.854 (paired -0.024 +- 0.059,
  +0.033 +- 0.050). Neutral within noise: taken for the measured match to real speech, not for WER.
- weakForms (`GECKO_WEAKFORMS=1` in render.mjs makes the tools render with them). Before this work, heldout2
  +0.108 +- 0.050 clean and +0.073 +- 0.042 tel (worse, as found before); with the new prominence +0.008 +- 0.032 and
  +0.028 +- 0.044 (neutral; train tel -0.056). small.en heldout2 with the new prominence: clean 0.729 -> 0.705
  (-0.025 +- 0.065), tel 0.854 -> 0.763 (-0.091 +- 0.036, the one difference over 2 SE). Weak forms no longer hurt;
  they may help in the telephone band. Still off by default (g2p.js): turn on only after a second judge agrees.
  With them on, function vowels measure 57 ms and dispersion 0.66 Bark (real bdl 50 ms, 1.42 Bark).
- Not done: a separate level for the nuclear accent; per-syllable f0-independent loudness of sonorant consonants;
  checking by ear (the owner's judge).

Why: fault 5 of docs/geckopeach-comprehension-20261215.md (every vowel equally loud). Skill: geckopeach, "Prominence".

## Synthesis by rule: which part of the control fails (later on 2026-12-15)

Question: the Klatt backend on our articulators is hard to understand. Is the cause the planner's timing, the
mapping from articulators to formants (area model), or the transitions? Test: drive the SAME Klatt cascade and
parallel branch (src/formant.js) from per-phone formant targets and rule transitions, keep our planner's segment
timing and F0, and swap one factor at a time.

Code: `geckopeach/src/formant-rules.js` (`ruleTrack`, `RuleCore`, `ScaledFormantCore`),
`geckopeach/tools/rule-variants.mjs` (variants, eSpeak timing alignment, track comparison),
`geckopeach/tools/espeak-timing.py` (eSpeak NG's own en-us phoneme timing through libespeak-ng phoneme events;
only durations are read, nothing of eSpeak NG is copied). Hooks: `tools/render.mjs renderText` and `tune.py
--backend` accept the variant names.
- Targets: vowels are the Hillenbrand 1995 man means; diphthong end points, consonant targets and bandwidths are
  rounded published values (Klatt 1980 Table III, MITalk ch. 10); stop/fricative/nasal loci with
  boundary = locus + k (vowel - locus) after Holmes, Mattingly and Shearme 1964, velar loci split by vowel
  frontness. Transitions: half-cosine, 25-45 ms into the vowel for stops, 30-50 ms fricatives, 60-80 ms sonorants.
- Sources (variant `rule` only): voicing, aspiration (VOT 60 ms aspirated, 15 ms not), frication per phone, release
  frication and bursts per place, nasal murmur, cascade opening; levels calibrated to the formant backend's
  90th-percentile drive per phone (`rule-variants.mjs calibrate`), so the noise energy is the same.
- eSpeak timing: phone durations from eSpeak NG en-us aligned to our phones (Needleman-Wunsch); the score is warped
  piecewise linearly (every event keeps its place in its segment), pauses kept. `espeak-ng -v mb-us1 --pho` is NOT
  eSpeak's timing (stressed vowels 20-50 ms, every consonant 65 ms): do not use it.

### Result: Whisper small.en, seeded judge, clean, man, Harvard lists 1-5 (50 sentences)

`python3 -I geckopeach/tools/tune.py --out EV --eval --sets train,heldout,heldout2 --conds clean --model small.en
--voice man --backend <variant>`; paired differences with one standard error over the 50 sentences.

| WER, 50 sentences | before 1775e954 (base 7478d93c) | master 00d92469 (after the obstruent fit and prominence) |
|---|---|---|
| tube | 70.2 (earlier run) | 32.7 |
| formant (articulatory F1-F3, our sources, our timing) | 74.7 | 42.4 |
| rulef: rule F1-F3, our sources and gating, our timing | 46.8 | 28.5 |
| rule (A): rule F1-F3 and rule sources, our timing and F0 | 31.2 | 31.2 |
| rule-esp (B): as rule, eSpeak NG phone durations | 42.1 | 41.9 |
| formant-esp (C): articulatory formants, eSpeak NG durations | 78.2 | 62.1 |
| tube-esp | 73.3 | not run |
| formant-x110: articulatory F1-F3 times 1.1 | not run | 42.8 |
| eSpeak NG en-us (previous run) | 13.9 | |

| Factor (paired, 50 sentences) | before 1775e954 | master |
|---|---|---|
| formant mapping: formant -> rulef | -28.0 +- 5.3 | -13.9 +- 3.1 |
| sources and gating: rulef -> rule | -15.6 +- 4.1 | +2.6 +- 3.5 |
| timing: rule -> rule-esp | +10.9 +- 3.0 | +10.7 +- 3.2 |
| timing: formant -> formant-esp | +3.5 +- 3.9 | +19.7 +- 3.7 |
| uniform formant scale: formant -> formant-x110 | | +0.4 +- 3.4 |
| tube -> rulef | | -4.2 +- 3.5 |

Interpretation:
- Timing is not the bottleneck. eSpeak NG's phone durations make every variant worse (+11 to +20 points); our
  planner's durations are at least as good for this judge. (Caveat: eSpeak marks some stop events at the release,
  so a few voiced stops got 17-21 ms; the alignment matched 100% of phones in the sentences checked.)
- The articulatory formant mapping is the largest remaining factor in the formant backend: 14 points on master
  (28 before). On master the planner's sources are as good as the rule sources (the obstruent fit removed the
  15.6-point source gap: releases, VOT, aspiration, velum).
- The tube on master (32.7) is within 4.2 +- 3.5 points of rule formants with our sources (28.5); eSpeak NG is 13.9.

### F1-F3 tracks, rule vs articulatory, same score (`node geckopeach/tools/rule-variants.mjs tracks`)

443 vowels of the 50 sentences, man, the formant backend's smoothed F1-F3 (5 ms frames from the area function):
- (Measurement fault, found later the same day: this run used 16 kHz, where the tract has its minimum of 16 sections
  and is 17.5 cm long. At 48 kHz the scale error is gone; see "Transitions".) All formants about 9% low, also in h-V-d words (heed 317/2066/2686 vs Hillenbrand 343/2323/3005; hod
  693/1223/2309 vs 756/1309/2535), so a near-uniform scale error, larger in F3 (-200 to -300 Hz for every
  non-rhotic vowel). check.mjs passes it because its bound is 12% and it checks F1/F2 only. It does not matter to
  Whisper (formant-x110: +0.4 +- 3.4), so it is not the cause, but it should be fixed (retrain after the
  acoustics commits, and add F3 to the check).
- Front vowels are compressed towards the centre beyond that scale: F2 of EH, AE, IH, IY, EY 180-320 Hz low,
  independent of vowel duration (not dynamic undershoot); F2 spread (sd over vowels) 304 vs 381 Hz.
- VC transitions are missing: 10 ms before a consonant, articulatory F1 has fallen 6-37 Hz (rule 150-175);
  F2 before labials +30 Hz (rule -226), before velars +19 (rule +224), before /r/ +71 (rule -141). The closing
  gesture happens inside the consonant's segment, where it is silent.
- CV loci partly wrong: after velars, no F2-F3 pinch (F2 onset -2 Hz re the vowel, rule +218; F3 -171); after
  alveolars, F1 starts only 59 Hz low (rule 150); /r/ lowers F3 by 239 Hz (rule 553). Labial onsets are right.
- Transition speed is not the problem: F2 reaches its vowel value in 49 ms (rule 43 ms).

Fixes this implies, in order: (1) start consonant closing gestures earlier, so that the VC transition (F1 fall, F2
to the locus) is inside the vowel: `closureLead` 0.02 s is too short; the rule tracks need 25-45 ms of transition
in the vowel; (2) velar constriction model: the body closure should raise F2 and lower F3 to meet (the pinch); (3)
/r/ constriction deeper (F3 near 1400 Hz); (4) alveolar closure should pull F1 down more at the release (tip
constriction area or MIN_AREA = 0.06 cm^2 in tractFormants may hold F1 up); (5) front-vowel F2 (shape model or
training) and the 9% overall scale, with F3 in check.mjs. Each can be tested on the formant backend against
`rulef` (28.5%) as the target.

## Transitions: closing gestures, velar pinch, /r/ and /l/ (later on 2026-12-15)

Follow-up to "Synthesis by rule". Code: `GESTURE_KNOBS`, `reachTime`, `contactTime`, `velarShape` in
`geckopeach/src/planner.js`; `tools/rule-variants.mjs tracks [out.json] [fs]` (now 48 kHz by default, knobs from
`GECKO_KNOBS`, VC offsets by place and manner at -10 and -25 ms, whole-vowel track distance); `tools/check.mjs`
(F3 in the LPC check, bound 12% -> 10%; new check of the area function's closed-form F1-F3 at 35% of h-V-d vowels,
bound 6%: man worst 5.1% hood F2, woman 3.6% had F2).

1. **The 9% scale error was the measurement.** `tracks` ran the formant backend at 16 kHz. `sectionsFor(15.8, 16000)`
   returns its minimum, 16 sections = 17.5 cm. Mean error of the 12 trained man vowels, closed form: 48 kHz -0.1/0.0/0.1%,
   22.05 kHz 0.0/-0.8/0.0%, 16 kHz -7.3/-7.9/-8.2% (F1/F2/F3). At 48 kHz (as every render, tune.py and the harness use)
   the stressed vowel midpoints match the rule within 0-90 Hz, alveolar F1 at vowel onset is -142 Hz (rule -150), and
   front-vowel F2 is 20-90 Hz low (IY 2218 vs 2307), not 180-320. So no vowel retraining was needed: the trained
   shapes are exact with the current transfer.js (radiation mass included). Fixes 4 and 5 of the list were artefacts.
2. **Closure timing.** A critically damped articulator reaches contact at (1+u)e^-u = 1 - 1/D (u = omega t; D the
   target degree): tip 34 ms, body 50 ms, lips 40-50 ms. With `closureLead` 0.02 s contact came 10-30 ms inside the
   silent closure. Now the lead after a vowel is that time-to-contact (scaled per articulator: lips 0.8, tip 1.3,
   body 1; capped at 0.6 of the vowel); fricatives and approximants lead by the time to 80% of their degree.
3. **Velar pinch for back vowels.** Static closed form, AA + body constriction 0.85 at the velar place 0.63: F2 1433,
   F3 1616 (F3 falls, F2 hardly rises); with the vowel's mode weights relaxed 60% towards neutral and the place at
   0.67: F2 1672, F3 1937 (rule locus 1600/2100). The next vowel's mode event waits for the release.
4. **/r/.** The ER shape alone: F3 1721 Hz; the planner's lips (0.85 cm, lipLen 0.11) raised it to 1943. With a bunched
   tongue constriction (0.73, degree 0.7) and lips 0.6 cm / 0.13: 279/1324/1539 Hz (rule 310/1060/1380). **/l/**: tip
   degree 0.8 -> 0.85 and the AO body shape reduced 0.15 (was 0.3): F2 1306 -> about 1130 Hz (rule 1050).

| tracks, man, 50 sentences, 48 kHz | before (90d70148) | after | rule |
|---|---|---|---|
| F1 10 ms before labial stop / nasal (Hz re mid) | -6 / -16 | -122 / -124 | -172 / -179 |
| F1 10 ms before alveolar stop / nasal / fricative | -54 / -28 / -13 | -232 / -254 / -68 | -181 / -234 / -156 |
| F1 10 ms before velar stop | -9 | -136 | -164 |
| F2 10 ms before labial stop | -2 | -145 | -229 |
| F2 at onset after velar | +58 (+11 before velar fronting) | +113 | +218 |
| F3 at onset after /r/ | -270 | -578 | -553 |
| track distance F1 / F2 / F3 (mean abs ln, %) | 16.0 / 8.8 / 5.1 | 12.7 / 8.7 / 5.7 | 0 |

| WER, man, clean, 50 sentences | master 90d70148 | after | paired (after - before) |
|---|---|---|---|
| Whisper small.en, tube | 30.6 | 29.8 | train +1.1 +- 5.1, heldout -3.6 +- 5.1, heldout2 -1.4 +- 4.0 |
| Whisper small.en, formant | 39.0 | 35.8 | -0.9 +- 3.3, -2.8 +- 5.1, -5.8 +- 5.1 |
| Whisper small.en, rulef (target) | 24.7 | | |
| Parakeet-TDT 0.6B, tube | 18.9 | 18.0 | -0.9 +- 2.5 (first version without the /l/ change: 17.4, -1.5 +- 2.5) |
| Parakeet-TDT 0.6B, rulef | 18.5 | | |

Reading: the tracks now have VC transitions, a partial velar pinch and a full /r/ F3 dip, and the formant backend
moved 3-4 points towards `rulef` (not significant alone). The tube did not move outside noise. With Parakeet the tube
is already at the `rulef` level (18.0 vs 18.5); with Whisper the gap is 5 points. Remaining track distance is mostly in
short unstressed vowels (F1 18.7% against 10.6% for stressed) and diphthongs (the glide starts at 0.45 of the vowel;
mid-vowel F1 of AY/AW 750 Hz against rule 600-615). Scripts: scratch `tr-judge.py` (render the 50 sentences with
render-batch.mjs, score with a harness judge), not committed. The open item from the word-onsets work (initial /h/ heard
as a stop, "heed" > "paid") is not touched by this work: /h/ has no closing gesture.

## Scores, v5 (2026-12-15)

Engine scored: master `00d92469` (the prominence commit; harness engine id `7b0e7b4d516fa720`). The next commit,
`af2a4559`, adds only rule-based diagnostic backends; the default tube output did not change. Gecko man and woman with the default knobs (no knob file). The bench's live Gecko columns
(https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html, section 4b) are this build, label
"2026-12-15 v5 (00d92469)"; the v1 columns and the Whisper table stay.

Method. The 30 Harvard sentences of the harness sets `heldout` (10) and `heldout2` (20) (`geckopeach/harness/sentences.py`),
rendered through `harness/render.py` (render-batch.mjs) from a git worktree at `00d92469`; eSpeak NG 1.51 with
`espeak-ng -v en-us` and `-v en-us+f3 -w`; real speech = LibriSpeech dev-clean utterances 0-9
(`hf-internal-testing/librispeech_asr_dummy`, CC BY 4.0, other texts). Every clip went through the harness
modules directly (`judges.get(name, threads=1)`, `augment.apply`, `text.normalise/edits`), not through `run`
(that needs a knob search). Augments: `clean`, `phone` (300-3400 Hz), `reverb:0.5` (RT60 0.5 s, DRR 2.5 dB),
`pink:15`, `stretch:1.1` (WSOLA). Noise and room are seeded per sentence index, so every engine gets the same noise
for the same sentence. Cells: corpus WER in % (edits / reference words, no cap). "mean" = the five columns,
"dist." = the four distortions. Time: about 35 minutes with four judge processes (1 thread each, nice 10) on the
shared 4-core machine. Scratch scripts (not committed): prep.py, judge.py, table.py.

| engine | judge | clean | phone | reverb | pink 15 | stretch 1.1 | mean | dist. |
|---|---|---|---|---|---|---|---|---|
| Gecko man | parakeet-tdt | 21 | 28 | 28 | 32 | 24 | 27 | 28 |
| Gecko man | whisper-small | 31 | 38 | 43 | 45 | 32 | 38 | 40 |
| Gecko man | moonshine-base | 35 | 47 | 48 | 44 | 40 | 43 | 45 |
| Gecko man | hubert-large | 41 | 41 | 47 | 60 | 44 | 47 | 48 |
| Gecko woman | parakeet-tdt | 32 | 35 | 36 | 50 | 30 | 37 | 38 |
| Gecko woman | whisper-small | 39 | 52 | 45 | 50 | 40 | 45 | 47 |
| Gecko woman | moonshine-base | 57 | 56 | 53 | 67 | 60 | 59 | 59 |
| Gecko woman | hubert-large | 47 | 45 | 55 | 69 | 47 | 53 | 54 |
| eSpeak NG en-us | parakeet-tdt | 6 | 10 | 14 | 12 | 6 | 9 | 10 |
| eSpeak NG en-us | whisper-small | 12 | 27 | 16 | 17 | 10 | 16 | 17 |
| eSpeak NG en-us | moonshine-base | 20 | 40 | 33 | 37 | 17 | 29 | 32 |
| eSpeak NG en-us | hubert-large | 28 | 54 | 27 | 40 | 26 | 35 | 37 |
| eSpeak NG en-us+f3 | parakeet-tdt | 6 | 14 | 16 | 15 | 9 | 12 | 14 |
| eSpeak NG en-us+f3 | whisper-small | 17 | 24 | 28 | 25 | 18 | 22 | 24 |
| eSpeak NG en-us+f3 | moonshine-base | 32 | 44 | 39 | 42 | 30 | 38 | 39 |
| eSpeak NG en-us+f3 | hubert-large | 39 | 45 | 47 | 44 | 41 | 43 | 44 |
| Real speech (10 clips) | parakeet-tdt | 3 | 3 | 4 | 5 | 3 | 4 | 4 |
| Real speech (10 clips) | whisper-small | 5 | 6 | 7 | 5 | 7 | 6 | 6 |
| Real speech (10 clips) | moonshine-base | 7 | 9 | 10 | 8 | 7 | 8 | 8 |
| Real speech (10 clips) | hubert-large | 4 | 5 | 4 | 6 | 4 | 5 | 5 |

Mean over the four judges (clean / four distortions / all 20 cells): Gecko man 32 / 40 / 38%; Gecko woman
44 / 50 / 48%; eSpeak NG en-us 16 / 24 / 23%; eSpeak NG en-us+f3 23 / 30 / 29%; real speech 5 / 6 / 6%.

Findings.
- Every judge ranks the engines the same: real < eSpeak en-us < eSpeak f3 < Gecko man < Gecko woman. The gap from
  Gecko man to eSpeak en-us is 15 to 19 points on every judge, clean; the woman is 6 to 13 points behind the man.
- Parakeet is the kindest judge (Gecko man 21% clean); HuBERT (CTC, no language model) the hardest for Gecko
  (41%). HuBERT's pink-noise column is the worst Gecko cell (60% man, 69% woman): with no LM, noise on a weak
  segment is not repaired. HuBERT and Moonshine on eSpeak en-us under `phone` (54%, 40%) show eSpeak's own
  weakness in the telephone band; Gecko man loses only 0 to 12 points there.
- `stretch:1.1` barely changes any engine (0 to 5 points): tempo is not the problem.
- The Whisper numbers here are not comparable with the earlier small.en rows (Gecko man 0.73 heldout2 clean in
  "Prominence", `tune.py --eval`):
  other sets (30 sentences against 20), and the harness judge normalises peak level and pads 0.25 s of silence.
  Compare within this table only.

## Woman voice: why she was worse than the man, and the fix (later on 2026-12-15)

Problem: in "Scores, v5" the woman was 12 points behind the man (four-judge mean WER clean 44% vs 32%). Engine at the
start: master `9c283758` (after the word-onsets commit). References: CMU ARCTIC slt (30 sentences, the "Obstruents by
measurement" set, Hub `MikhailT/cmu-arctic`, MIT) and Hillenbrand 1995 women. Scratch scripts (not committed): meas.py
(F0, H1-H2, H1-A1, H1-A3, band levels, harmonic-to-noise per band, Praat Burg formants, per vowel middle),
ltas.py (long-term spectrum of whole sentences), jit.py (Praat jitter, HNR, CPPS), hvd.mjs + lpc.py (h-V-d LPC),
var.sh (one copy of geckopeach per variant, then `tune.py --eval`), judge2.py (render the 50 Harvard sentences,
score with harness judges and augments `clean`, `phone`).

### Measured against slt (engine woman before the fix)

| measure | slt | Gecko woman | Gecko man | bdl |
|---|---|---|---|---|
| median F0 / p5-p95 range | 188 Hz / 5.2 st | 201 Hz / 4.7 st | 111 / 4.5 | 121 / 6.7 |
| phones per second (pauses out) / median vowel | 13.2 / 70 ms | 9.4 / 148 ms | 10.5 / 120 | 12.0 / 70 |
| H1-H2 / H1-A1 / H1-A3 (dB) | 4.6 / 0.8 / 25.7 | 3.6 / -2.3 / 20.0 | 2.0 / -3.0 / 21.6 | -3.7 / -7.2 / 10.7 |
| vowel bands 0-0.5, 0.5-1, 1-2, 2-4, 4-8 kHz (dB re 0-8) | -2.4 -4.6 -16.6 -23.0 -30.3 | -3.8 -3.2 -14.5 -20.0 -27.6 | | |
| harmonic-to-noise 2-5 kHz (dB) | 10.0 | 15.0 | 12.8 | 5.0 |
| Praat jitter / CPPS | 1.6% / 10.1 | 0.9% / 12.3 | 1.0% / 15.7 | 2.6% / 12.5 |
| voiced closures /b d g/ (dB re vowel) | -18.5 -13.0 -24.6 | -32.2 -29.3 -34.9 | | |
| /s z/ level, /z/ centre of gravity | -12.5 -6.8, 5.95 kHz | -15.2 -10.0, 3.78 kHz | | |

Formants are not under-sampled by the source: the closed form of the trained woman vowels is within 1% of
Hillenbrand women; LPC (Burg) on rendered h-V-d words at 196 Hz is within 4.7% F1, 2.5% F2, 2.1% F3 (mean |error|),
and 2.2 / 2.9 / 1.4% with the same words at F0 110 Hz: the extra F1 error is the LPC's, as with real women's voices.
The real-speaker vowel classifier: woman 9/12, the same woman at F0 110 Hz 11/12, man 9/12.

### What causes the gap: one change at a time (Whisper base.en, seeded, 50 sentences, mean per-sentence WER clean / tel)

| variant | clean | tel |
|---|---|---|
| woman (before) | 0.417 | 0.494 |
| man | 0.397 | 0.416 |
| woman at F0 108 Hz | 0.421 | 0.515 |
| man at F0 196 Hz | 0.409 | 0.441 |
| woman with the man's source (Rd 0.65, aspiration 0.02) | 0.429 | 0.483 |
| woman, Rd 1.2 | 0.410 | 0.501 |
| woman, Rd 1.2 and LF return phase x2 (matches slt H1-H2, H1-A3, bands, HNR) | 0.413 | 0.519 |
| woman, aspiration 0.14, jitter 1% | 0.408 | 0.519 |
| woman, open-phase glottal reflection 0.6 (source-tract coupling) | 0.433 | 0.503 |
| woman, voice bar x4 (`wall`) | 0.431 | 0.476 |
| woman, supraglottal noise x1.4 (`fricLevel`) | 0.416 | 0.482 |
| woman, everything 1.2x faster | 0.493 | 0.529 |
| woman, the MAN's vowel table (shapes and durations), 13.6 cm | 0.380 | 0.454 |
| woman, the man's shapes, her own durations, 13.6 cm | 0.384 | 0.447 |
| woman, the man's shapes, her own durations, 13.9 cm | 0.397 | 0.428 |
| the man's table and everything 1/0.81 slower | 0.316 | 0.419 |
| man's shapes, own durations, 13.9 cm, fricLevel 1.8, lipNoise 1.1, wall 4 (fails the later check bounds) | 0.372 | 0.402 |

Paired SE per set is 0.02-0.07. Reading:
- **F0 is not the cause.** The woman at the man's F0 is no better; the man at 196 Hz loses 1 point clean, 2.5 tel.
- **The source is not the cause either.** Rd, return phase, breathiness, jitter and source-tract coupling all stay
  within noise, although Rd 1.2 with the return phase doubled matches slt's H1-H2 (4.5 dB), H1-A1 (0.5), H1-A3 (27.8)
  and 2-5 kHz harmonic-to-noise (10.1 dB) almost exactly. Real women are breathier, but that is not what the judges miss.
- **The cause is the woman's trained vowel shapes.** Her fits at 13.6 cm reach the women's formants with wide lips
  and larger mode weights: lip aperture mean 1.56 cm (man 1.31) and at the training bound 2.80 cm in /AA/ (man 2.33);
  /AO EH EY/ 2.2-2.5 cm against 1.5. A uniformly scaled tract cannot give a woman's shorter pharynx, so the fit
  stretches the front of the tract instead. The man's shapes in her tract (formants x1.14, Hillenbrand women/men
  1.17) cost 3-7 points less. Those wide lips also made her vowels too bright: with the man's shapes her vowel bands
  are -2.1 -4.7 -16.5 -23.5 -30.3 dB (slt -2.4 -4.6 -16.6 -23.0 -30.3) and H1-H2 / H1-A1 / H1-A3 5.2 / 1.1 / 24.8 dB
  (slt 4.6 / 0.8 / 25.7), with no source change.
- Speaking rate matters to the judges (1.2x faster: +7.6 clean), and slower helps (the "0.81" row). The engine is
  already slower than slt (9.4 against 13.2 phones/s), so this was not taken: timing belongs to the planner.

### Fix (voices.js, engine.js, tract-core.js)

- `vowelsFor(vowelTable, voice)` in voices.js: a voice plays `voice.shapeMix` of the shapes (`p`, `p20`, `p80`) of
  `voice.shapes` and the rest of its own fit, with the durations and targets of `voice.group`. All callers
  (geckopeach.js, render.mjs, rule-variants.mjs, ceiling.mjs, obstruents.mjs, frontend-audit.mjs) use it.
- Adopted: `shapes: 'man', shapeMix: 0.5`, tract 13.6 cm, so the lips are half-way between her fit and the man's.
  The full man's shapes (the rows above) fail the check.mjs vowel bounds that another session tightened the same
  day (LPC F1-F3 within 10%, area-function F1-F3 within 6%): a uniformly scaled man has /i/ F1 391 Hz against the
  women's 437 (10.4%). Mix 0.5 at 13.6 cm: LPC 9.6% (heed F1), formant backend 7.3%, area function 4.5%; mix 0.6 and
  over, and any mix at 13.9 cm, fail.
- Per-voice fields read by engine.js: `wall` (voice bar level; woman 4), `fricLevel` (supraglottal noise; woman 1.8)
  and `lipNoise` lowered 2 to 1.1 so /f/ keeps its level under fricLevel. Adopted voice against slt (before -> now,
  slt): /b d g/ closures -32.2 -29.3 -34.9 -> -22.6 -20.9 -25.5 dB (-18.5 -13.0 -24.6); /s/ -15.2 -> -10.4 (-12.5);
  /z/ -10.0 -> -9.8 dB, centroid 3.78 -> 5.67 kHz (-6.8, 5.95); /sh/ -11.9 -> -9.6 (-11.2); /f/ -26.7 -> -27.3
  (-26.5); /t/ burst -13.5 -> -11.7 (-10.7). Vowel bands -2.2 -4.7 -16.6 -22.3 -29.1 dB (slt -2.4 -4.6 -16.6 -23.0
  -30.3); H1-H2 / H1-A1 / H1-A3 5.5 / 1.3 / 24.6 dB (slt 4.6 / 0.8 / 25.7). `returnScale` (LF return phase) and `openReflection` (glottal reflection in
  the open phase) exist for experiments; no voice sets them. Man, boy and girl renders are byte-identical to before.

### Result (50 Harvard sentences, lists 1-5; corpus WER, judges' own normalising, augments `clean`, `phone`)

Two baselines, because master moved during this work: `9c283758` (before), and `17aa0ae2` + `f3923211` (another
session's VC transitions, velar pinch, /r l/ and the /h/ onset; it alone took the woman from 26.0 to 21.1 on Parakeet).
The adopted voice (mix 0.5, 13.6 cm, wall 4, fricLevel 1.8, lipNoise 1.1) is measured on the second.

| judge | woman, 9c283758 | woman, master 17aa0ae2+ | adopted woman (same master) | man (same master) |
|---|---|---|---|---|
| parakeet-tdt clean / phone | 26.0 / 32.8 | 21.1 / 29.8 | 20.9 / 26.5 | 17.0 / 23.2 |
| whisper-small clean / phone | 35.4 / 47.1 | 27.0 / 35.4 | 25.4 / 30.8 | 26.5 / 28.8 |
| whisper-base (tune.py, mean per sentence) clean / tel | 41.7 / 49.4 | 40.9 / 46.4 | 33.9 / 38.7 | |

Paired differences adopted - master woman (per sentence, +- SE): parakeet clean -0.1 +- 2.6, phone -3.2 +- 2.3;
whisper-small clean -1.7 +- 1.9, phone -4.8 +- 2.5; whisper-base clean -7.0 (sets -4.3 +- 4.6, -10.3 +- 6.8, -8.1 +- 3.5),
tel -7.7. On the old master the full man's shapes (13.9 cm) gave parakeet clean -4.5 +- 2.3, phone -3.5 +- 3.0 and
whisper-small clean -7.7 +- 2.3, phone -14.9 +- 3.9: part of that gain is now in master's consonant transitions, and
half of the shape change is what the tightened vowel check allows. The man, boy and girl are unchanged.

### Vowel retraining that would be needed (done later the same day: "Vowel geometry" below)

1. Non-uniform scaling for the woman (and boy, girl): a shorter pharynx relative to the oral cavity (Fant 1966 found
   the female/male difference larger in the pharynx than in the mouth; values not checked here). In this model that means per-group `LARYNX.len`, `MODE_START`
   and the pharynx/oral split in `shapeDiameters`, the same in gpu-fit.js's WGSL and transfer.js, and the group's
   `TRACT_CM` in train-vowels.mjs set to 13.9.
2. A prior in the fit: pull each woman shape towards the man's shape for the same vowel, and a lip-aperture bound
   near the man's (lipAp at most about 2.3 cm); boy and girl also sit at the 2.80 cm bound in /AA/.
3. Then compare the retrained woman group with `shapes: 'man', shapeMix: 0.5` by the method above (both judges, 50
   sentences) before removing `shapes`. The aim: her own formants (the check bounds) with the man's lip and mode
   ranges.

## Weak vowels and diphthongs: durations, reduction, glide timing (later on 2026-12-15)

Question (after "Transitions"): is the remaining error in short unstressed vowels and diphthong glides? Measured
against CMU ARCTIC bdl, the same way on recordings and renders, then judged with Whisper small.en and Parakeet-TDT.

Method. 250 bdl sentences (a0001 on, every word in our lexicon; Hub `MikhailT/cmu-arctic`, MIT), phone times by
PocketSphinx with OUR phones (`tools/ceiling-ref.py`; a scratch copy skipped the few sentences where the grammar pass
or the alignment fails, and read 450 rows instead of 120). Stress, function-word class and phrase-final position from
our g2p on the text with the recording's pauses as commas; the engine renders the same text and gives its own segment
times. Per vowel token (3233 on each side): duration, and F1-F3 at 10, 20, ... 90% (Praat Burg, 5 formants to 5 kHz,
16 kHz). Scratch scripts (not committed): gen.mjs (annotate / render), meas.py, ana.py, dur.py, ctx.py, cmp.py
(paired sentence bootstrap SE). Judges: `tune.py --eval --sets train,heldout,heldout2 --conds clean,tel --model
small.en` (seeded Whisper, 50 Harvard sentences) and Parakeet-TDT 0.6B v2 (harness/judges.py, clean). Audio stays in
the scratchpad.

### Durations (ms, median, not phrase-final; bdl / engine before)

| vowel | stressed content | unstressed content | function word |
|---|---|---|---|
| IY | 110 / 168 | 90 / 130 | 90 / 109 |
| IH | 50 / 133 | 50 / 86 | 50 / 86 |
| EH | 80 / 135 | - | 60 / 88 |
| AE | 140 / 188 | - | 40 / 122 |
| AA | 120 / 180 | - | 30 / 117 |
| AH | 70 / 134 | 40 / 87 | 40 / 87 |
| ER | 130 / 181 | 90 / 140 | 75 / 118 |
| AY | 130 / 250 | 130 / 192 | 120 / 162 |
| AW | 160 / 260 | - | 115 / 144 |
| OY | 190 / 280 | - | - |

- The engine's vowels were 1.42 times bdl's in total, its consonants 0.90 times. The shape was wrong, not only the rate:
  relative to the median accented vowel, bdl's IH is 0.45 (engine 0.98), UH 0.55 (0.98), EH 0.73 (1.00), AH 0.64
  (0.99); unstressed and function-word vowels 0.45 (0.64); AY 1.23 (1.85), AW 1.45 (1.92), OY 1.73 (2.07). Citation
  h-V-d durations (Hillenbrand: IH/IY 0.79) understate the tense/lax contrast of connected speech (bdl 0.45, slt 0.50).
- Before a voiceless obstruent in the same word, not phrase-final: bdl 0.92 of the pre-voiced duration (stressed), 1.0
  (unstressed); the engine applied 0.70 (Klatt's citation rule). Phrase-final lengthening: bdl 1.5-2.0 by vowel, median
  1.73 (stressed) and 1.60 (unstressed); engine 1.45.
- slt (woman, same 250 sentences) agrees: IH 60 / IY 120, AH0 50, AY 125, AW 150, OY 160 ms.

Change: `VOWEL_MS` in planner.js (bdl medians, 40 ms floor), `VOWEL_KNOBS.durTable` 1 (the VOICE_KNOBS dur* factors
and the h-V-d durations are now unused unless durTable is set back to 0), `durScale` 2, `finalLen` 1.65,
`CONS_KNOBS.preVoiceless` 0.9. With the table the engine's class ratios are 1.00 / 0.94 / 0.43 / 0.38 (accented,
secondary, unstressed, function; bdl 1.00 / 0.82 / 0.45 / 0.45), pre-voiceless 0.90 (bdl 0.92), final 1.69 (1.73).

### Reduction

Mid-vowel F1/F2 (Hz), bdl / engine before: AH0 (n 323) 441/1500 / 588/1387; IH0 406/1802 / 460/1906; IY0 339/2285 /
433/2171; UW0 344/1504 / 514/1320; ER0 432/1570 / 500/1507. Function words with dictionary stress 1 are reduced by bdl
too ("was" AA 439/1244 against content AA 701/1160; "to" UW F2 1445) and not by the engine.
- The reduction target was the neutral tube (man 571/1717 Hz): reduction RAISED F1 of IY, UW and AH0 is too open. Real
  reduced vowels have a low F1. New: `VOWEL_KNOBS.schwa` moves the target to the mean of the trained IH and UW shapes
  (man 458/1559/2509, woman 526/1807/2867; neutral at 0). With schwa 1: AH0 482/1512, UW0 431/1241, ER0 457/1427.
- No context effect in the engine's schwa: bdl AH0 F2 before a labial 1282, before an alveolar 1578, before a velar 1678;
  the engine 1470-1530 for every place, also with the shorter table durations. Not fixed (the closing gesture starts
  its time-to-contact before the consonant, so a 56 ms vowel is half over before the lips move).
- Judged: schwa 1 alone Whisper clean +2.6 +- 2.3, tel +4.9 +- 2.9, Parakeet -2.7 +- 1.3 (judges disagree); with
  the new durations schwa 1: Whisper +1.2 / +1.9 points worse than without, Parakeet -2.6 better; schwa 0.5 at
  durScale 2: Whisper +0.8 / +1.2, Parakeet +1.2 (worse). `reduceSchwa` 0.8 (AH0 further to the target) and
  `reduceFuncStressed` 0.4 were worse for both judges (+1.3 / -0.5 / +0.7 and +3.8 / +3.3 / +0.6). All three stay at 0:
  measured closer to bdl, not taken, as with weak forms before. Turn them on for listening tests only.

### Diphthongs

Median F2 share of the 10%-to-90% movement at 20, 30, ... 80% of the vowel (F1 for OW), stressed:

| | bdl | engine before | now |
|---|---|---|---|
| AY | .05 .12 .24 .36 .52 .70 .87 | -.03 -.08 -.12 -.01 .36 .67 .89 | .01 .08 .23 .41 .59 .75 .92 |
| AW | .12 .28 .42 .53 .68 .88 .99 | .28 .60 .73 .70 .95 .97 1.0 (F2 hardly moves) | .08 .21 .34 .49 .65 .82 .96 |
| OY | -.08 -.09 -.06 .06 .30 .53 .91 | -.08 -.17 -.19 -.21 .18 .64 .86 | -.10 -.18 -.20 -.05 .27 .60 .84 |

- bdl's AY and AW glide at a near-constant rate from the first fifth of the vowel; the engine held the onset to 0.45
  and then jumped (one target step through the critically damped modes is an S curve). End points: bdl AW ends at F2
  1092 Hz, the engine at 1291 (end shape UH reduced 0.2 to neutral); AY 1878 against 1768.
- Change: `glideAY/AW/OY` 0.1 / 0.05 / 0.35 and `glideRamp` 0.7 (the end shape in 10 even steps to 0.7 of the vowel),
  `glideReduce` 0. Now AW ends at 1155 Hz, AY at 1833. EY and OW (trained p80 shapes, `visc`) were close already and
  are unchanged.

### Result (man, 50 sentences; WER %, paired difference against master f3923211 +- bootstrap SE)

| variant | Whisper clean | Whisper tel | Parakeet clean |
|---|---|---|---|
| master f3923211 | 29.8 | 32.0 | 17.7 |
| table durations, durScale 1.4 (old total vowel time) | 31.4 (+1.6 +- 2.6) | 34.0 (+2.0 +- 2.9) | 15.2 (-2.5 +- 1.7) |
| same, durScale 1.6, finalLen 1.65, preVoiceless 0.9 | 27.5 (-2.3 +- 1.8) | 32.7 (+0.7 +- 2.8) | 14.0 (-3.8 +- 2.5) |
| diphthong glides alone (ramp) | 29.0 (-0.8 +- 0.6) | 31.4 (-0.6 +- 0.7) | 16.8 (-0.9 +- 0.7) |
| both, durScale 1.6 | 27.1 (-2.6 +- 1.7) | 31.8 (-0.1 +- 2.8) | 15.2 (-2.6 +- 2.2) |
| both, durScale 1.8 | 26.8 (-2.9 +- 2.2) | 31.8 (-0.2 +- 2.8) | 11.6 (-6.1 +- 2.1) |
| both, durScale 2.0 (taken) | 24.7 (-5.1 +- 2.0) | 27.0 (-5.0 +- 2.6) | 11.4 (-6.4 +- 2.0) |
| rulef (target from "Transitions") | 24.7 | | 18.5 |

The committed defaults reproduce the durScale 2.0 row exactly (re-run on the final tree). Woman (the voice of f3923211, before the woman-voice
commits 8bff97e7 and 906026c9), Whisper small.en only, same 50 sentences: clean 30.0 -> 29.9 (-0.1 +- 2.4), tel 39.5 -> 32.4 (-7.1 +- 3.8). The Whisper target from
"Transitions" (tube at or below rulef, 24.7%) is reached; Parakeet went 17.7 -> 11.4 (rulef 18.5).

check.mjs, rendered h-V-d words at 35% of the vowel (LPC): man worst 6.4% -> 3.5%; woman (906026c9 shapes) heed F1 395
-> 390 Hz against 437, 9.6% -> 10.8%, over the 10% bound. The woman's IY F1 settles 5 Hz lower later in the (now longer)
vowel: the steady woman IY is 10.8% low, a fault of her shapes that the longer vowel shows, not of the durations.

Reading. The vowel durations of connected speech (a large tense/lax and stressed/weak contrast, short diphthongs relative
to the old table, mild pre-voiceless shortening, longer phrase-final vowels) and the diphthong glide timing both move
the engine towards bdl and both judges agree on the gain. Overall speed matters too: the same relative pattern at
durScale 1.4 (the old total vowel time) was neutral; at 2.0 the sentences are 13% longer than before (172 s against 152
s for the 50). That is in the direction the judges prefer ("Tuning": Whisper likes slow speech), so part of the gain is
rate; vowels are now 2 times bdl's, consonants still 0.9 times (a consonant/vowel balance to look at next). Quality
reduction (schwa target) matches bdl's formants better but the judges do not agree on it: it is off.

## Vowel geometry: non-uniform tract, fit prior, lip bound; woman, boy, girl retrained (later on 2026-12-15)

Task: the retraining owed by "Woman voice" above. Scope woman, boy, girl; the man's vowel data and output unchanged
(man renders byte-identical to d2e5d3a2, tube and formant backends; his `vowels.json` entries identical).

### Code

- `articulators.js` `tractWarp(geom)`, `PHARYNX_U` 0.524: the model coordinate u (0 glottis, 1 lips) is the man's
  tract. A voice with `pharynx` r scales its pharynx (u < 0.524) r times as much as its oral cavity, relative to the
  man; section centres map from the voice's own tract to u piecewise linearly, and larynx tube, modes, constriction
  places and lips are placed in u. `shapeDiameters(s, n, diam, geom)`; without `geom` (or r = 1) the old arithmetic
  runs unchanged. The same warp is in the WGSL (`gpu-fit.js`, emitted only for r != 1; `gpu-check.mjs` compares a
  warped tract too: max |dF| 0.02 Hz on lavapipe).
- `fit.js` `loss(p, target, n, opts)`: `geom`, `lipMax` (penalty above it, value clamped), `prior { p, w }` (pull
  towards a reference shape in units of each parameter's range), `tol` (dead band on |ln F/target| per formant, steep
  outside: with a prior it finds the shape nearest the man's whose F1-F3 are within tol). Without opts: the man's loss.
- `train-vowels.mjs`: `PHARYNX`, `PRIOR`, `LIP_MAX`, `TOL` per group; `--groups woman,boy,girl` refits those and keeps
  the rest from `vowels.json` (the prior always reads the shipped man). `vowels.json` gains `pharynx` and `fit`;
  `train.html` refits a group with the same settings. A full run reproduces the man byte for byte (checked).
- `engine.js` passes `voice.pharynx` to `shapeDiameters`. `voices.js`: woman without `shapes`/`shapeMix` (vowelsFor
  keeps the mix for experiments); boy and girl `pharynx: 0.906`. `check.mjs` uses the group's geometry.
- Not changed: `tract-core.js` and `formant.js` start the narrowest-section search at the man's larynx fraction (0.18
  of the tract); in a warped tract the larynx ends at 0.17, one section at most. The piriform branch stays at 14%.

### Scaling ratios and their sources

- Fant (1966), "A note on vocal tract size factors and non-uniform F-pattern scalings", STL-QPSR 7(4):22-30
  (https://www.speech.kth.se/qpsr/1966/1966_7_4_022-030.pdf): man, [i], pharynx 9.1 cm, mouth 8.25 cm (so
  `PHARYNX_U` 9.1/17.35 = 0.524); female about 2.1 cm shorter in the pharynx and 1.25 cm in the mouth (7.0 and 7.0).
- Nordström (1977), "Female and infant vocal tracts simulated from male area functions", J. Phonetics 5:81-92: female
  mouth 85% and pharynx 77% of the male, the same numbers. So r = 0.77 / 0.85 = 0.906.
- Not checked in the originals: the KTH PDF host and pmc.ncbi.nlm.nih.gov were not reachable from this session; the
  numbers come from search-result summaries of these papers. Fitch & Giedd (1999, JASA 106:1511) and Vorperian et al.
  (2009, JASA 125:1666, doi 10.1121/1.3075589; 2011, JSLHR 54:995) say the pharynx grows faster than the oral cavity
  and the male pharynx most after puberty, but their tables were not reachable either. No child ratio was found: boy
  and girl use the women's 0.906 as an assumption, kept because it measured better (below).
- Tract lengths unchanged (woman 13.6, boy 12.4, girl 12.2 cm before quantisation to whole 0.365 cm sections).

### What the geometry does alone (man's shapes in the warped tract, closed form)

The warp does not let the man's shapes reach the women's formants. Woman, 13.5 cm, worst F1-F3 error of the man's
12 shapes: r = 1 8.9%, 0.906 9.7%, 0.85 10.5%, 0.8 33% (IY F3 lost); the open vowels stay 6-9% low on F1 whatever r.
With r = 0.906 at the Nordström overall length (12.8 cm) the high vowels go 8-15% high. So the fit still has to adapt
the shapes; the prior and the lip bound do the work. For the boy and girl, r = 0.906 shortened the distance to the
man's shapes at the same formant error (prior weight 0.02: boy 0.081 -> 0.068, girl 11.7 cm 0.084 -> 0.073).

### Fits adopted (`train-vowels.mjs` constants)

| group | tract cm | pharynx | prior w | lipMax | tol | lipAp mean / max (before) | worst F1-F3 error | distance to man (before) |
|---|---|---|---|---|---|---|---|---|
| woman | 13.6 | 1 | 1 | 2.3 | 0.01 | 1.33 / 2.30 (1.56 / 2.80) | 3% | 0.063 (0.357; the half mix 0.18) |
| boy | 12.4 | 0.906 | 1 | 2.3 | 0.025 | 1.29 / 2.30 (1.35 / 2.80) | 3% | 0.032 (0.260) |
| girl | 12.2 | 0.906 | 1 | 2.3 | 0.025 | 1.30 / 2.30 (1.40 / 2.80) | 3% | 0.038 (0.157) |

Distance: mean over vowels of the Euclidean distance to the man's p in units of each parameter's range.

### Screening (master a27a9223, before d2e5d3a2; 50 sentences, WER, B - A +- paired bootstrap SE)

Woman against the stopgap (`shapes: 'man', shapeMix: 0.5`), Whisper base.en (tune.py, mean per sentence):
- plain least squares, prior 0.02, lip 2.3, r 1: heldout2 0.400 / 0.491 against 0.358 / 0.424 (worse);
  r 0.906 at 13.1 cm: 0.441 / 0.516 (worse); r 0.906 at 13.6 cm: overall +2.7 +- 2.4 / +1.7 +- 2.5.
- tol 0.03, prior 1, lip 2.3, r 1 ("wE"): base.en +1.1 +- 1.9 / +2.0 +- 1.7; small.en +0.7 +- 1.7 / -0.6 +- 2.3;
  Parakeet-TDT clean / phone -0.8 +- 1.5 / -1.0 +- 2.0. A tie. r 0.906: Parakeet -0.3 +- 1.4 / +2.3 +- 2.8.
- So for the woman the non-uniform tract did not help, and her retrained shapes tie the stopgap: they do not beat it.

Boy and girl against their old own fits (Parakeet clean / phone; Whisper small.en clean / tel):
- r 1 (tol 0.03): boy -4.8 +- 2.3 / -5.9 +- 2.7; -13.3 +- 2.9 / -14.4 +- 2.6. girl +0.3 +- 1.7 / +1.8 +- 1.8;
  -1.4 +- 2.5 / -3.6 +- 2.8.
- r 0.906 (tol 0.025): boy -5.1 +- 2.3 / -7.4 +- 2.7; -7.9 +- 3.2 / -14.0 +- 2.9. girl +1.8 +- 1.9 / -3.1 +- 2.1;
  -1.7 +- 2.3 / -6.7 +- 3.7. Taken for both (girl better on the band-limited conditions of both judges).

### Why the woman changed anyway, and the result with d2e5d3a2

Another session's d2e5d3a2 (connected-speech vowel durations, longer vowels) moved the 35% LPC point of "heed" and the
stopgap woman failed check.mjs: LPC heed F1 390 vs 437 Hz (10.8%, bound 10%). The stopgap's IY is half the man's,
whose F1 in her tract is 9% low. The tol 0.03 fit also read 390 (its area-function F1 was 426, LPC is about 8% low
here at the check's 108 Hz pitch); tol 0.01 puts the area-function F1 at 434 and LPC at 395 (9.6%: passes, with
little margin). Both commits judged together (A = d2e5d3a2 with the old vowels, B = d2e5d3a2 with these vowels;
WER %, 50 Harvard sentences, paired bootstrap SE over sentences):

| voice | Parakeet-TDT clean | phone | Whisper small.en (tune.py, seeded) clean | tel |
|---|---|---|---|---|
| woman | 17.6 -> 18.1 (+0.5 +- 1.4) | 24.9 -> 25.7 (+0.8 +- 1.6) | 28.2 -> 29.1 (+1.0 +- 1.2) | 31.7 -> 28.5 (-3.2 +- 1.8) |
| boy | 28.5 -> 22.1 (-6.4 +- 2.0) | 34.4 -> 26.7 (-7.6 +- 2.2) | 41.6 -> 33.0 (-8.6 +- 3.2) | 49.3 -> 34.6 (-14.6 +- 3.2) |
| girl | 25.4 -> 22.4 (-3.1 +- 1.8) | 36.6 -> 27.7 (-8.9 +- 2.5) | 37.2 -> 33.4 (-3.9 +- 2.6) | 36.2 -> 34.9 (-1.3 +- 2.7) |

Reading: the woman is a tie (no difference over 2 SE), taken because the stopgap no longer passes the vowel check and
her own shapes now keep the man's lip and mode ranges. Boy and girl gain on both judges, most in the band-limited
conditions. check.mjs passes in full (stability crest 11.8-14.7 dB on all backends).

Scratch (not committed): `rv/sweep.mjs` (length x pharynx x prior sweep), `rv/cand.sh` (copy, patch constants,
`--groups` retrain, check), `rv/ev.sh` (tune.py --eval), `rv/jd.py` (Parakeet via harness judges), `rv/cmp.py`
(paired bootstrap, corpus WER for jd.py output, mean per-sentence WER for tune.py output).

Open: a direct measurement of the women's and children's pharynx/oral ratio (reach the Fitch & Giedd and Vorperian
tables); the check's LPC reads the woman's heed F1 8-10% low at 108 Hz while the area function is within 1%: the
LPC check has less than 0.5 points of margin there.

## Scores, v6 (later on 2026-12-15)

Engine scored: master `1dacc7d7` (after the /h/ onset, VC transitions, ARCTIC vowel durations and diphthong glides,
and the woman/boy/girl vowel retraining; harness engine id `20804fbe80c02c5a`). Gecko man and woman with the default
knobs. The bench's live Gecko columns (https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html) are this
build, label "2026-12-15 v6 (1dacc7d7)": all 44 words and 5 sentences for man and woman, and the formant and hybrid
backend sentences, rendered again (`bench-build.py gecko <intel-dir>`, `bench-build.py backends`). The v1 columns,
the other engines, the Whisper/PocketSphinx table (section 4, earlier builds, labelled) and the A/B pairs (sections
5 and 5b, now labelled with the commits they were made at) stay as they were. Section 4b shows this table, and under
it the v5 Gecko rows, labelled.

Method: as "Scores, v5". The same 30 sentences (harness `heldout` + `heldout2`), rendered through
`harness/render.py` (`RenderPool`, knobs `{}`); judges `parakeet-tdt`, `whisper-small`, `moonshine-base`,
`hubert-large` (`judges.get(name, threads=1)`, four processes at nice 10, about 20 minutes); augments `clean`,
`phone`, `reverb:0.5`, `pink:15`, `stretch:1.1` with `augment.apply(a, x, rng=i)`, i = sentence index 0-29;
corpus WER with `text.corpus_wer`. The eSpeak NG and real-speech rows are kept from v5 (those engines did not
change). Check of the method: eSpeak NG en-us scored again the same way gives a four-judge mean of 22.4% over the 20
cells (v5: 22.5%) and 16.0% clean (v5: 16.5%); single cells differ by up to 5 points (moonshine pink 32 against 37),
because the v5 noise seeds are not recorded. So compare judge means, not single cells, across the two runs.
Scratch scripts (not committed): judge.py, table.py, mkjudges.py.

| engine | judge | clean | phone | reverb | pink 15 | stretch 1.1 | mean | dist. | v5 mean |
|---|---|---|---|---|---|---|---|---|---|
| Gecko man | parakeet-tdt | 14 | 21 | 28 | 26 | 15 | 21 | 22 | 27 |
| Gecko man | whisper-small | 22 | 26 | 35 | 32 | 26 | 28 | 30 | 38 |
| Gecko man | moonshine-base | 29 | 34 | 40 | 45 | 29 | 36 | 37 | 43 |
| Gecko man | hubert-large | 38 | 37 | 40 | 47 | 37 | 40 | 40 | 47 |
| Gecko woman | parakeet-tdt | 22 | 25 | 28 | 30 | 25 | 26 | 27 | 37 |
| Gecko woman | whisper-small | 31 | 34 | 34 | 36 | 28 | 33 | 33 | 45 |
| Gecko woman | moonshine-base | 35 | 46 | 39 | 47 | 41 | 42 | 43 | 59 |
| Gecko woman | hubert-large | 41 | 38 | 45 | 53 | 43 | 44 | 45 | 53 |

eSpeak NG en-us, en-us+f3 and real speech: the v5 rows above (unchanged).

Mean over the four judges (clean / four distortions / all 20 cells), v5 -> v6: Gecko man 32 / 40 / 38% -> 26 / 32 /
31%; Gecko woman 44 / 50 / 48% -> 32 / 37 / 36%. eSpeak NG en-us 16 / 24 / 23%, en-us+f3 23 / 30 / 29%.

Findings.
- Every judge improves for both voices. The woman gains most (12 points on the 20-cell mean; Moonshine 59 -> 42%);
  she is now 5 points behind the man (12 in v5).
- Gecko man is now 10 points behind eSpeak NG en-us on the 4-judge clean mean (16 in v5); on Parakeet clean the gap
  is 8 points (14% against 6%). The woman (36% over 20 cells) is now 7 points behind eSpeak en-us+f3 (29%).
- The man gains 6 to 10 points on every judge, HuBERT (CTC, no language model) included (47 -> 40%), so the gain is
  in the segments, not only in context that the LM judges repair. Pink noise is still HuBERT's worst column (47% man,
  53% woman).
- `reverb:0.5` is now the hardest distortion for the man on Parakeet and Whisper (28%, 35%).

## Error classes and affricates (later on 2026-12-15)

Full record: docs/geckopeach-errors-20261215.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-errors-20261215.md). Word errors of Whisper
small.en and Parakeet-TDT on the 50 Harvard sentences (man, woman; clean, tel) mapped to phones with CMUdict; phone
errors that both judges make, by class: stops 77 (of 964 tokens), stressed vowels 71 (1196), affricates 35 (64),
fricatives 29 (1124), glides 20 (132). Affricates were one fault (CH, JH heard as T, D: closure 55% of the segment,
22 ms of weak noise; bdl 46-59 ms). New CONS_KNOBS `affrRel` 0.25, `affrDur` 1.3, `affrGain` 1.4, `affrTail` 0.02.
Corpus WER before > after: man Whisper 22.1 > 19.8 clean, 28.2 > 25.7 tel; Parakeet 11.2 > 8.4, 20.6 > 18.1; woman
Whisper 25.2 > 24.9, 33.1 > 30.8; Parakeet 18.6 > 15.8, 26.5 > 23.4. Boy and girl also better. Affricate errors 35 > 7.

## WER history (later on 2026-12-15)

Interactive chart (D3, hover for commit, time and WER; legend toggles; table view), on the hub page
https://danbri.github.io/glitchcan-minigam/geckopeach/#progress and alone at
https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html (both use the one module `geckopeach/wer-chart.js`).
A tap on a point plays that commit's clip of "The small pup gnawed a hole in the sock."; a tap on a reference line or its
key entry plays that engine's clip of the same sentence (`geckopeach/bench/history/`, bench encoding).

The loss of the two voices at each engine version: word error rate on ONE fixed test, each commit rendered with its
own engine. Test: the 30 held-out Harvard sentences (`harness/sentences.py` HELDOUT + HELDOUT2), voices man and
woman, `tools/render.mjs` `renderText()` of that commit at 48 kHz (no knobs; every commit back to the first build has
a woman voice), resampled to 16 kHz. Judges from `harness/judges.py`: Parakeet-TDT 0.6B v2 (int8) and Whisper
small.en (faster-whisper int8, beam 5, temperature 0, seeded, condition_on_previous_text False). Corpus WER in %
(`harness/text.py` normalisation, same for every point). Clean audio only. eSpeak NG 1.51 (`en-us` for the man,
`en-us+f3` for the woman) on the same sentences and judges; real speech = LibriSpeech dev-clean utterances 0-9
(other texts, so only a level). Tool: `geckopeach/tools/wer-history.py` (header says how to run it and how to add a
commit); data: `docs/geckopeach-wer-history-20261215.csv`, `geckopeach/wer-history.json` (the page reads it).

| commit | label | time (UTC) | Parakeet man | Parakeet woman | Whisper man | Whisper woman |
|---|---|---|---|---|---|---|
| b3782b98 | first build | 07:34 | 64.1 | 70.1 | 76.9 | 87.6 |
| d6db8b9e | consonants v1 | 08:48 | 54.7 | 75.2 | 64.1 | 84.2 |
| 9e37108e | vowels move | 09:00 | 61.5 | 65.8 | 78.6 | 96.6 |
| 9e074375 | front end | 09:35 | 62.0 | 65.8 | 79.1 | 90.6 |
| e1c119ca | tube acoustics | 12:29 | 49.6 | 57.3 | 73.1 | 76.9 |
| 1775e954 | obstruent noise | 13:20 | 20.1 | 32.9 | 32.1 | 41.9 |
| 00d92469 | prominence | 13:32 | 22.6 | 31.6 | 31.2 | 36.8 |
| 90d70148 | onsets | 14:15 | 23.9 | 29.5 | 29.1 | 35.9 |
| 97a2690e | /h/ | 14:44 | 23.9 | 29.5 | 29.1 | 35.9 |
| f3923211 | transitions | 14:49 | 20.5 | 24.8 | 26.1 | 26.5 |
| 906026c9 | woman voice | 15:35 | 20.5 | 26.1 | 26.1 | 26.9 |
| 4cb0e2b3 | vowel timing | 16:55 | 14.1 | 21.8 | 22.2 | 27.8 |
| 1dacc7d7 | vowel retrain | 16:55 | 14.1 | 21.8 | 22.2 | 31.2 |
| d284a2ec | affricates | 17:53 | 11.1 | 19.7 | 19.7 | 29.9 |
| caaaffec | stressed vowels | 20:00 | 10.3 | 17.1 | 23.1 | 24.8 |
| 00770818 | stops | 20:17 | 9.0 | 15.0 | 19.2 | 27.8 |
| dcbfb533 | woman voice bar | 21:40 | 9.0 | 16.7 | 19.2 | 26.9 |
| eSpeak NG | en-us / en-us+f3 | | 5.1 | 5.6 | 12.4 | 16.7 |
| CHIMERA | male / female (same 30 sentences) | | 19.7 | 25.6 | 22.2 | 22.6 |
| formant backend | Geckopeach dcbfb533, man | | 17.9 | | 22.2 | |
| hybrid backend | Geckopeach dcbfb533, man | | 15.0 | | 20.9 | |
| real speech | LibriSpeech 10 clips (different sentences) | | 2.8 | | 4.7 | |

Notes:
- The largest single step is the obstruent fit to CMU ARCTIC (1775e954): Parakeet man 50 -> 20%, Whisper 73 -> 32%.
  The tube acoustics commit (e1c119ca) helped Parakeet (62 -> 50) more than Whisper.
- 30 sentences (about 250 words) give a standard error of about 2-4 points per point; moves smaller than that (for
  example Whisper man 19.7 -> 23.1 -> 19.2 over the last three commits) are noise. The two judges agree on the
  trend; Parakeet is the kinder judge throughout.
- Repeated values are real: 97a2690e changes only phrase-initial /h/ (4 of 60 renders differ, no transcript
  changed); 1dacc7d7 changes only the woman (her Parakeet WER is 21.8 again by chance: 14 transcripts differ).
- The woman stays behind the man on every commit, by 6 points (Parakeet) and 9 points (Whisper) at 00770818.
  eSpeak NG is still 4 (Parakeet) to 7 (Whisper) points ahead of the man.
- Time: about 40 minutes of CPU (nice 15, shared 4-core machine), most of it Whisper.

### Hub page and reference engines (2026-12-15, late)

Owner: "Stats should incorporate voices from [the bench] or rather the showcase demo page, i cant remember all these
links." The voice page is now the one page to remember: https://danbri.github.io/glitchcan-minigam/geckopeach/
- Top: the live voice, unchanged (type, Speak, voices, backends).
- Best sentences (https://danbri.github.io/glitchcan-minigam/geckopeach/#best): the held-out sentences the current
  engine says with 0 word errors on BOTH Parakeet-TDT and Whisper small.en. Engine dcbfb533: man 6 of 30, woman 4 of 30.
  Clips `geckopeach/bench/showcase/*.mp3` + `showcase.json`, rebuilt by `geckopeach/tools/showcase.py --work <dir>`.
- Progress (https://danbri.github.io/glitchcan-minigam/geckopeach/#progress): the WER chart, with the bench's other
  engines as reference lines on the same 30 sentences and judges: eSpeak NG (en-us, en-us+f3), CHIMERA male and
  female (rendered here with its CLI, not the bench's 5 sentences), the formant and hybrid backends (man, engine
  dcbfb533), and real speech (LibriSpeech, different sentences: marked so in the key, tooltip and table).
- Links to the bench, the training page, this record, the landscape doc, the skill and the source.
Reading: on Parakeet the tube man (9.0%) is now ahead of CHIMERA male (19.7%) and both Geckopeach backends; on Whisper
small.en the man (19.2%) is level with CHIMERA (22%) and 7 points behind eSpeak NG. The woman (16.7 / 26.9%) is ahead of
CHIMERA female on Parakeet (25.6%) and behind it on Whisper (22.6%).
`wer-history.py` is now incremental: rows already in the CSV are kept; only new commits and references are judged.


## Naturalness (later on 2026-12-15)

Owner: the voice is "comprehensible but computery"; the harness judged only intelligibility (ASR WER). Two automatic
MOS predictors (no reference signal) are now in the harness, `geckopeach/harness/mos.py`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/harness/mos.py), of different designs:
- **UTMOS22 strong** (`utmos22`): wav2vec 2.0 SSL features + BLSTM + listener embedding, winner of the VoiceMOS
  Challenge 2022 main track, trained on BVCC (MOS of TTS and voice conversion samples). MIT (sarulab-speech/UTMOS22,
  tarepan/SpeechMOS). ONNX export: https://huggingface.co/OpenVoiceOS-Model-Exports/utmos-onnx (MIT, 411 MB).
- **DNSMOS** P.835 (`dnsmos-sig`, `dnsmos-ovrl`, `dnsmos-bak`) and P.808 (`dnsmos-p808`): small CNNs trained on crowd
  ratings of noisy and noise-suppressed real speech. MIT (microsoft/DNS-Challenge LICENSE-CODE). Files from
  https://huggingface.co/OpenVoiceOS-Model-Exports/dnsmos-onnx, byte-identical to the DNS-Challenge originals
  (sha256 checked).
Both are ONNX on CPU, no torch. Input level set to -26 dBFS active speech level before scoring.

Test: the 30 held-out Harvard sentences (as "WER history"), the renders of `tools/wer-history.py` (engine dcbfb533 =
current master engine; formant and hybrid woman rendered by `tools/naturalness.py`). Real speech: CMU ARCTIC bdl and
slt, the first 30 utterances of the Hub copy (https://huggingface.co/datasets/MikhailT/cmu-arctic) and LibriSpeech
dev-clean dummy 0-9 (CC BY 4.0), other sentences. Mean over clips +- standard error. Tool:
`geckopeach/tools/naturalness.py --work <wer-history work dir>`; data
`docs/geckopeach-naturalness-20261215.csv`; the hub chart shows UTMOS22 and DNSMOS SIG under the WER panels
(https://danbri.github.io/glitchcan-minigam/geckopeach/#progress).

| system | voice | UTMOS22 | DNSMOS SIG | DNSMOS OVRL | DNSMOS P.808 |
|---|---|---|---|---|---|
| real speech, CMU ARCTIC bdl | man | 4.35 +- 0.02 | 3.49 +- 0.02 | 3.21 +- 0.02 | 3.97 +- 0.03 |
| real speech, CMU ARCTIC slt | woman | 4.32 +- 0.01 | 3.62 +- 0.01 | 3.36 +- 0.02 | 3.90 +- 0.04 |
| real speech, LibriSpeech 0-9 | mixed | 3.81 +- 0.07 | 3.72 +- 0.01 | 3.51 +- 0.01 | 3.98 +- 0.04 |
| Geckopeach tube (dcbfb533) | man | 3.38 +- 0.04 | 3.51 +- 0.01 | 3.27 +- 0.02 | 3.87 +- 0.02 |
| Geckopeach tube (dcbfb533) | woman | 2.99 +- 0.05 | 3.46 +- 0.02 | 3.19 +- 0.03 | 3.66 +- 0.03 |
| Geckopeach hybrid backend | man | 3.31 +- 0.03 | 3.52 +- 0.02 | 3.28 +- 0.02 | 3.88 +- 0.02 |
| Geckopeach hybrid backend | woman | 3.15 +- 0.04 | 3.44 +- 0.02 | 3.19 +- 0.02 | 3.66 +- 0.03 |
| Geckopeach formant backend | man | 3.04 +- 0.05 | 3.38 +- 0.02 | 3.10 +- 0.03 | 3.50 +- 0.03 |
| Geckopeach formant backend | woman | 2.91 +- 0.06 | 3.40 +- 0.02 | 3.13 +- 0.03 | 3.42 +- 0.03 |
| CHIMERA male | man | 3.00 +- 0.04 | 3.17 +- 0.03 | 2.75 +- 0.05 | 3.88 +- 0.03 |
| CHIMERA female | woman | 3.19 +- 0.04 | 3.12 +- 0.03 | 2.82 +- 0.03 | 3.46 +- 0.03 |
| eSpeak NG en-us | man | 2.37 +- 0.04 | 3.05 +- 0.04 | 2.70 +- 0.04 | 3.51 +- 0.03 |
| eSpeak NG en-us+f3 | woman | 1.82 +- 0.04 | 3.07 +- 0.03 | 2.58 +- 0.05 | 3.23 +- 0.03 |
| check: ARCTIC bdl + pink noise 5 dB | man | 1.32 +- 0.01 | 3.25 +- 0.03 | 1.94 +- 0.03 | 2.38 +- 0.01 |
| check: ARCTIC bdl + telephone chain | man | 3.72 +- 0.03 | 3.39 +- 0.02 | 3.12 +- 0.03 | 3.44 +- 0.02 |

Findings.
- UTMOS22 ranks as a listener would: real speech 4.3, then Geckopeach, then eSpeak NG (1.8-2.4); noise at 5 dB SNR
  takes real speech to 1.3 and the telephone band to 3.7. It is the useful naturalness judge.
- The man (3.38) is 1.0 MOS under real ARCTIC speech; the woman (2.99) 1.3 under. The "computery" quality is that gap.
- On UTMOS22 the tube man is above every other synthetic voice here, CHIMERA included (3.00); the woman is under
  CHIMERA female (3.19) and her own hybrid backend (3.15). The formant backend is the lowest Geckopeach voice.
- DNSMOS does not hear synthetic voice quality: Geckopeach SIG 3.51 equals real bdl 3.49. It does rank eSpeak NG
  lowest, and its OVRL and P.808 fall with noise. Use it as a guard against noise, buzz and distortion, not as the
  naturalness objective.
- Intelligibility and naturalness are not the same order: eSpeak NG has the lowest WER and the lowest MOS.

Harness: `naturalness` in the experiment file uses a MOS predictor as a guard (`mode: guard`: a candidate whose MOS
falls more than `max_drop` under the mean's ranks worst; the heldout gate will not adopt a MOS drop) or as a second
objective (`mode: objective`: score = WER + weight x (5 - MOS) / 4). Guide: geckopeach/harness/README.md,
"Naturalness judges (MOS)" (https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/harness/README.md).

## Harness run: man voice, 16 judgement-set knobs (2026-12-16)

Owner direction: knob twiddling with no AI in the loop, many judges, many distortions, so that no one recogniser is
fitted. Config: `geckopeach/harness/examples/man-judgement16.yaml`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/harness/examples/man-judgement16.yaml).
Held-out check: `python3 -m geckopeach.harness.fourjudge RUN` (`geckopeach/harness/fourjudge.py`).

- Knobs (16): defaults set by judgement, not by a measurement against real speech. Left out: every measured knob
  (place shaping `*Pk*`, `*Lp`, voice bar `wall*`, `pGain`, affricates, prominence `prom*`/`effort*`/`dur*`/`reduce*`,
  `VOWEL_KNOBS`, `GESTURE_KNOBS`), all fricative and glide knobs (another session edits them), and vowel durations
  (the judges prefer slow speech: a rate change is not a voice fix). Ranges: the `knobs.ranges` in the config.
- Judges in the loop: Parakeet-TDT, Whisper small.en, Moonshine base (weight 1 each). Distortions: `clean`, `tel`
  (8 kHz mu-law band), `reverb:0.6` (synthetic room, RT60 0.6 s), `pink:15` (15 dB SNR), `stretch:1.05` (WSOLA).
- Search: group-relative ES (`es`), 18 generations, 6 candidates (3 antithetic pairs) + the mean, 3 TRAIN sentences
  per generation (common random numbers), sigma 0.15 decaying 0.97, lr 0.3, seed 7. Safety gate on (`reject`,
  check.mjs stability, crest limit 20 - 1 dB): no candidate was rejected (max crest 14.8 dB).
- Selection: none on held-out. The config's gate set is 6 TRAIN sentences; the result is the final ES mean.
  HELDOUT + HELDOUT2 (30 sentences) were scored only once, at the end, with four judges (HuBERT-large added, never
  in the loop) and UTMOS22 (naturalness guard, coordinator request).
- Cost: 4 shared cores (load average 8-10, other sessions), nice 10. 270-470 s per generation (about 100 s of
  check.mjs, the rest judging 315 jobs at 0.8-0.9 s each); 18 generations 1 h 45 min; held-out evaluation
  about 40 min (man) and 25 min (other voices).

Generation log (minibatch scores; each generation has other sentences, so rows are not comparable):

    gen   0  mean 0.325  group 0.298  best 0.275  rejected 0  crest max 14.7 dB
    gen   1  mean 0.222  group 0.263  best 0.220  rejected 0  crest max 14.4 dB
    gen   2  mean 0.307  group 0.277  best 0.265  rejected 0  crest max 14.4 dB
    gen   3  mean 0.202  group 0.188  best 0.169  rejected 0  crest max 14.6 dB
    gen   4  mean 0.163  group 0.150  best 0.139  rejected 0  crest max 14.8 dB
    gen   5  mean 0.161  group 0.150  best 0.125  rejected 0  crest max 14.6 dB
    gen   6  mean 0.166  group 0.179  best 0.145  rejected 0  crest max 14.5 dB
    gen   7  mean 0.198  group 0.194  best 0.167  rejected 0  crest max 14.5 dB
    gen   8  mean 0.132  group 0.155  best 0.127  rejected 0  crest max 14.6 dB
    gen   9  mean 0.231  group 0.218  best 0.199  rejected 0  crest max 14.8 dB
    gen  10  mean 0.112  group 0.119  best 0.100  rejected 0  crest max 14.7 dB
    gen  11  mean 0.258  group 0.267  best 0.244  rejected 0  crest max 14.7 dB
    gen  12  mean 0.187  group 0.182  best 0.132  rejected 0  crest max 14.6 dB
    gen  13  mean 0.130  group 0.131  best 0.118  rejected 0  crest max 14.6 dB
    gen  14  mean 0.083  group 0.103  best 0.092  rejected 0  crest max 14.7 dB
    gen  15  mean 0.133  group 0.164  best 0.156  rejected 0  crest max 14.6 dB
    gen  16  mean 0.142  group 0.149  best 0.118  rejected 0  crest max 14.4 dB
    gen  17  mean 0.160  group 0.159  best 0.145  rejected 0  crest max 14.4 dB

Moves (start -> final mean; committed rounded as shown):

| knob | start | new | | knob | start | new |
|---|---|---|---|---|---|---|
| CONS burstGain | 0.5 | 0.59 | | VOICE breathiness | 1 | 0.3 (range bound) |
| CONS stopRelease | 1 | 0.87 | | VOICE viscAt | 0.45 | 0.33 |
| CONS vot | 0.065 | 0.047 | | VOICE vowelSpeed | 1 | 1.38 (bound 1.4) |
| CONS codaNoise | 0.05 | 0.025 (bound) | | VOICE accent | 0.8 | 1.37 |
| CONS closureLead | 0.02 | 0.04 (bound) | | VOICE accentStep | 0.88 | 1 (bound: no downstep) |
| CONS nasalGain | 0.5 | 0.9 (bound) | | VOICE declination | 2.5 | 2.1 |
| CONS velumLead | 0.05 | 0.03 | | VOICE microprosody | 0.6 | 0.73 |
| CONS initLead | 0.06 | 0.068 | | CONS vStopExpand | 0.6 | 0.8 (bound) |

Seven knobs ended at a bound of the run's range: a wider range could move them further (next run).

### Held-out result, man (HELDOUT + HELDOUT2, 30 sentences, mean capped WER)

| voice | judge | condition | start WER | new WER | change | paired-bootstrap SE | change / SE |
|---|---|---|---|---|---|---|---|
| man | parakeet-tdt | clean | 0.094 | 0.094 | -0.000 | 0.024 | -0.0 |
| man | parakeet-tdt | tel | 0.186 | 0.166 | -0.019 | 0.026 | -0.7 |
| man | parakeet-tdt | reverb:0.6 | 0.263 | 0.222 | -0.041 | 0.042 | -1.0 |
| man | parakeet-tdt | pink:15 | 0.204 | 0.196 | -0.008 | 0.024 | -0.4 |
| man | parakeet-tdt | stretch:1.05 | 0.096 | 0.097 | +0.002 | 0.021 | +0.1 |
| man | whisper-small.en | clean | 0.197 | 0.202 | +0.005 | 0.028 | +0.2 |
| man | whisper-small.en | tel | 0.283 | 0.262 | -0.021 | 0.029 | -0.7 |
| man | whisper-small.en | reverb:0.6 | 0.332 | 0.267 | -0.065 | 0.041 | -1.6 |
| man | whisper-small.en | pink:15 | 0.319 | 0.305 | -0.014 | 0.033 | -0.4 |
| man | whisper-small.en | stretch:1.05 | 0.218 | 0.193 | -0.025 | 0.031 | -0.8 |
| man | moonshine-base | clean | 0.252 | 0.235 | -0.017 | 0.033 | -0.5 |
| man | moonshine-base | tel | 0.393 | 0.309 | -0.084 | 0.035 | -2.4 |
| man | moonshine-base | reverb:0.6 | 0.434 | 0.323 | -0.111 | 0.042 | -2.7 |
| man | moonshine-base | pink:15 | 0.379 | 0.338 | -0.042 | 0.029 | -1.4 |
| man | moonshine-base | stretch:1.05 | 0.317 | 0.267 | -0.050 | 0.033 | -1.5 |
| man | hubert-large | clean | 0.314 | 0.262 | -0.052 | 0.024 | -2.2 |
| man | hubert-large | tel | 0.352 | 0.282 | -0.071 | 0.024 | -2.9 |
| man | hubert-large | reverb:0.6 | 0.428 | 0.328 | -0.100 | 0.031 | -3.3 |
| man | hubert-large | pink:15 | 0.467 | 0.420 | -0.046 | 0.032 | -1.5 |
| man | hubert-large | stretch:1.05 | 0.316 | 0.268 | -0.048 | 0.024 | -2.0 |

Mean change over the 20 cells -0.0404; worst cell whisper-small.en clean +0.005 (+0.2 SE).
Four-judge rule: PASS. HuBERT (never in the loop, CTC with no language model) gains most (-0.046 to -0.100,
1.5-3.3 SE): the change is in the acoustics, not only in context repair.
UTMOS22, man, clean: 3.379 -> 3.421 (+0.042 +- 0.018): no fall. ACCEPTED.

### Other voices (the knob tables are shared): Parakeet and Whisper small.en, clean and tel, same 30 sentences

| voice | judge | condition | start WER | new WER | change | paired-bootstrap SE | change / SE |
|---|---|---|---|---|---|---|---|
| woman | parakeet-tdt | clean | 0.171 | 0.161 | -0.009 | 0.025 | -0.4 |
| woman | parakeet-tdt | tel | 0.227 | 0.182 | -0.046 | 0.036 | -1.3 |
| woman | whisper-small.en | clean | 0.266 | 0.187 | -0.078 | 0.035 | -2.2 |
| woman | whisper-small.en | tel | 0.301 | 0.245 | -0.057 | 0.031 | -1.8 |
| boy | parakeet-tdt | clean | 0.197 | 0.169 | -0.028 | 0.021 | -1.3 |
| boy | parakeet-tdt | tel | 0.292 | 0.338 | +0.046 | 0.036 | +1.3 |
| boy | whisper-small.en | clean | 0.297 | 0.277 | -0.020 | 0.030 | -0.7 |
| boy | whisper-small.en | tel | 0.394 | 0.418 | +0.024 | 0.039 | +0.6 |
| girl | parakeet-tdt | clean | 0.247 | 0.184 | -0.064 | 0.024 | -2.6 |
| girl | parakeet-tdt | tel | 0.347 | 0.350 | +0.003 | 0.035 | +0.1 |
| girl | whisper-small.en | clean | 0.290 | 0.296 | +0.006 | 0.047 | +0.1 |
| girl | whisper-small.en | tel | 0.458 | 0.433 | -0.025 | 0.045 | -0.6 |

Mean change -0.0206; worst cell boy Parakeet tel +0.046 (+1.3 SE, inside noise). UTMOS22: woman
+0.017 +- 0.035, boy +0.038 +- 0.038, girl +0.012 +- 0.035.
New defaults: `CONS_KNOBS` (src/phonemes.js) and `VOICE_KNOBS` (src/voices.js); check.mjs passes (crest 12.6-14.2 dB).
Not yet done: listening by the owner (accent 1.37 gives about 4.2 st accents for the man; bdl's pitch range was
larger than v3's, so this moves towards real speech, but it was not measured).
