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
