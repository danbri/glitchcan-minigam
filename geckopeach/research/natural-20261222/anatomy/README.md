# Anatomy: which extra degrees of freedom do listeners hear? (2026-12-22)

Status: finished as a study. Branch wip/geckopeach-anatomy. Nothing in geckopeach/src is changed. Sections 1 and 2 were pushed before any prototype made sound.

**Short answer.** More parts of the head will most likely not help; the source and the time course can. Two prototypes: breath and lung pressure (B) come near to real readers and
cost almost nothing, with a small loss of words. Folds that oscillate by themselves (A) make the voice almost as irregular as a real man, but they damage other measures, and UTMOS22 falls by 1.0. **A is not ready.** No person
has listened to them yet. Listening file (31 s; the four parts are in section 6): `clips/man-folds-breath-before-after.mp3`.

## 1. Two prototypes

- **A. Folds that oscillate by themselves.** The LF pulse is a fixed curve. It is replaced by three masses in each fold (Story and Titze 1995), driven by lung
  pressure, with collision and with the pressure of the tract above and of the trachea below. The planner stays the same: its pitch sets the tension, its loudness sets the lung
  pressure, its abduction sets the gap. Small random muscle twitches and flow noise come from physical causes.
- **B. Breath in a paragraph.** One lung with a volume. Speech uses air. Between sentences the folds open, air goes in, and the noise of this air is made in the
  present tract. Pressure and level then follow the volume in the lung.

## 2. What is measured, and the expected result (written first)

Real men: the seven men of research/men-20261222/reference.json (100 sentences each) for A. Readers with a free licence for B.
For A the live man is much too regular (measured before, seven men): cepstral peak 4.3 dB against 1.7 (+8.9 SD), harmonics to noise at 2 to 5 kHz 10.7 dB against 4.3 (+4.2 SD),
jitter 1.7 % against 3.2 (-3.3 SD), shimmer 5.4 % against 9.6 (-2.7 SD), level fall 1.5 dB against 4.6 (-3.0 SD).

- A is useful if these five distances become smaller and the vowel and consonant measures do not become worse. Words (Moonshine, Parakeet) must not become clearly worse.
- UTMOS22 is reported, but it does not decide: it did not hear the faults that the owner hears.
- No measure here is a listener. Only the owner can say if it sounds better.

## 3. What Lucid Goose has today (read from the code, commit of 2026-12-22)

| part | what it computes | interface and speed | what it can give the voice |
|---|---|---|---|
| [Tongue gym](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/tonguegym/) (`lucidleangoose/tonguegym`, Rust to WebAssembly) | A soft tongue (132 nodes, 60 hexahedra, 50 g), a jaw hinge with mass, lips (3 numbers), hyoid and larynx (2 numbers), velum port, lung volume, pressure under the folds, flow at folds, mouth and nose, need for air. 22 muscles in pairs, 15 ms up and 50 ms down | `say(v1,c,v2)`, then `tick()` each 10 ms gives 600 numbers (44 tube areas, muscles, jaw, pressures). Measured here: **1.04 ms for one tick of 10 ms** (Node, busy machine), about 10 % of one core | Tube areas, larynx height, lung pressure, jaw and tongue with inertia. It already drives the Geckopeach tract (`synth.js`) |
| Its limits | It learned vowel, /b d g/, vowel only (8 vowels). 99.0 % on held-out goals against 58.1 % for a script, by its own formant judge. **No nasals, no fricatives, no sentences. The folds do not vibrate**: pitch is a formula of tension and pressure | | It cannot speak a sentence now |
| [Faces](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/faces/) (`docs/studies/faces/drive.js`) | 25 pairs of face muscles; designed reflexes from one small object: arousal, danger, effort, tired, breath (-1 to 1), vent, mouth | `reflexes.signal = {...}`, `step(dt)`; about 1.5 ms for one face | Nothing yet. It is the reader at the other end: **`signal` is the natural shared state** |
| Body state (`mood.rs`) | One hand-made level: 0 rest, 0.3 usual, 1 danger. Up in 0.3 s, down in 10 s | One number | Pressure, tension, rate, breath rate |
| Breath in the whole-body code (`anatomy.js`, `gait.js`) | A sine that moves the chest | One number | Nothing: it is not a lung |
| **Only plans or not there** | Heartbeat, hearing and words (the documents say "not built"); tremor; sinuses, chest and neck as sound sources: **no acoustics of these parts is anywhere in Lucid Goose** | | |

So Lucid Goose does not have a better acoustic model to take. It has three things that the voice does not have: a **lung with a volume**, **mass and muscle
delay in jaw and tongue**, and **one body state that a face already reads**.

## 4. Which degrees of freedom do listeners hear?

"Loop cost" is an estimate from the operations of the present engine (inferred), except where "measured" is written. The engine costs about 30 to 50 % of a core of this busy machine in Node.

| rank | item | evidence from listeners | loop cost, new numbers | verdict |
|---|---|---|---|---|
| 1 | Noise in the source and small irregularity (flow noise in each period, muscle twitch) | **Strong.** Klatt and Klatt 1990 ([DOI](https://doi.org/10.1121/1.398894)): noise is the strongest cue of breathiness, and small departures from a perfect period may be important for naturalness. Kreiman and Gerratt 2005 ([DOI](https://doi.org/10.1121/1.1858351)), 2012 ([DOI](https://doi.org/10.1121/1.3665997)): listeners agree on the amount of noise, **not** on jitter and shimmer as separate things | very small, 4 to 6 | Do it. Our man is 4 to 9 SD too regular |
| 2 | Movement of the source through a sentence: pressure, level, pitch, voice quality at the ends | Good, mostly indirect: Klatt and Klatt 1990 (voice quality changes inside a sentence). We found no listener test of the pressure fall alone | none in the loop, 3 to 5 | Do it: level fall -3.0 SD, pitch fall -3.8 SD in our man |
| 3 | Folds that oscillate by themselves, coupled to the tract | Moderate. Childers and Wong 1994 ([DOI](https://doi.org/10.1109/10.301733)): interaction of source and tract helps naturalness. **We found no direct test against an LF pulse** | measured in section 5, about 20 that are the same for all sentences | Useful because items 1 and 2 come from it; not proved better to an ear |
| 4 | Inhalation in a paragraph | Mixed. Whalen 1995 ([DOI](https://doi.org/10.1121/1.411875)): breaths before synthetic sentences helped listeners to write or remember them in some of the experiments. Yang 2024 ([arXiv 2402.00288](https://arxiv.org/abs/2402.00288), 40 listeners in each test): total quality 3.35 to 3.37 (no gain); quality of the breath itself 3.34 to 3.55 | none during speech, 6 | Cheap. Good for a character with a face. It does not repair a bad voice |
| 5 | Dynamic shapes: articulators with mass | Indirect: Gully 2017 ([DOI](https://doi.org/10.1109/TASLP.2017.2774921)) found moving 3D diphthongs more natural than 1D and 2D | none in the sound loop | Our vowels stand still (F2 speed -3.7 SD), so the movement is a real fault. The target job works on it |
| 6 | Lip radiation | Physical, large error in level and bandwidth before our repair | done | Already in the engine |
| 7 | Room and microphone | We did not search for a listener test here. A dry signal is not what readers record | 1 short filter, 2 to 4 | Cheap, but it hides faults. Last step, not a repair |
| 8 | 3D modes over 4 to 5 kHz | **Weak and mixed.** Monson 2011 ([DOI](https://doi.org/10.1121/1.3557033)): listeners hear small level changes in the octave of 8 kHz. Blandin 2023: 3D more natural only for /o/ and /u/. Blandin 2024: no significant effect on seven static sounds | not possible in the loop; a fixed filter: 1 to 4 | Use a fixed filter for the level at the top. Not a 3D model |
| 9 | Yielding walls | In our tests +0.08 UTMOS22 (woman). See item 10 | done | Already in the engine |
| 10 | **Piriform sinuses, coupling through the velum, vibration of the larynx wall** | **Against.** Birkholz and Drechsel 2021 ([DOI](https://doi.org/10.1016/j.specom.2021.06.002)), ten German words: these features made the speech **less** natural, or listeners had no preference with a tense voice. "A minor role" compared with the voice source | small, 4 to 8 | **Not progress.** Do not add more |
| 11 | Nasal sinuses | We found no listener test for naturalness. They change nasal sounds | small, 4 to 8 | Only for /m n/, later |
| 12 | Resonances under the glottis | Klatt and Klatt 1990: a cue in breathy voices. Flat or negative in our UTMOS22 tests | small, 3 (part of the fold model) | Comes free with item 3 |
| 13 | Sound from neck and chest | No listener test found. It is audible mainly in closures of voiced stops, which the engine has (`wall`) | done | Not progress |
| 14 | **Heartbeat in the pitch** | **Not audible.** Orlikoff and Baken 1989 ([DOI](https://doi.org/10.1044/jshr.3203.576)): the heart makes 0.5 to 20 % of jitter (mean 6.9 % men, 2.4 % women), and listeners do not agree on jitter | none, 2 | **No value for the sound.** Good for a neck artery or a red skin that eyes can see |
| 15 | Better turbulence model | No listener test found | small, 2 to 4 | The level and colour of the noise matter (hiss job), not the model |

Sources for items 1, 3, 4, 8 (Monson) and 14: according to PubMed (abstracts). Birkholz 2021 and Blandin 2023, 2024: abstracts only; the full papers were not opened.

**The answer to the owner.** More parts of the head (sinuses, chest, skull) will most likely not help: the one direct listener test says so, and it says that the voice source is what
matters. The freedom that is missing is **in the source and in time**: a pulse that is not the same each period, noise that is born in the flow, and a breath that runs through the sentence.

## 5. Prototype A: folds that oscillate by themselves (`scripts/folds.mjs`)

Three masses in each fold, a glottis that closes from front to back, a gap that stays open, a trachea, noise from the flow, collision, a small correction of the pitch in each period. It
replaces the LF pulse; the planner and the tract are the same. Tuned by hand on 8 to 16 sentences (24 first ARCTIC prompts); **measured on 76 other sentences**. The present man was measured
on the first 50 of them for the acoustic measures. Voice: man. The woman was not tried.

Real men: mean and SD between seven men. In brackets: distance from the men in SD.

| measure | seven men | present man (50) | with folds (76) |
|---|---|---|---|
| cepstral peak, dB | 1.73 (0.29) | 4.42 (+9.2) | **2.15 (+1.4)** |
| harmonics to noise, dB | 11.7 (2.0) | 19.5 (+3.9) | **14.6 (+1.4)** |
| the same at 2 to 5 kHz | 4.34 (1.5) | 10.0 (+3.8) | **4.9 (+0.4)** |
| jitter, % | 3.22 (0.45) | 1.78 (-3.2) | 2.20 (-2.3) |
| shimmer, % | 9.57 (1.5) | 5.68 (-2.5) | 7.57 (-1.3) |
| level fall in the sentence, dB | 4.6 (1.1) | 1.64 (-2.8) | -0.05 (**-4.4, worse**) |
| bandwidth of F1, Hz | 88 (30) | 75 (-0.5) | 129 (+1.4, worse) |
| F1 mean, Hz | 475 (28) | 515 (+1.4) | 534 (+2.1, worse) |
| voice in the closure of /d/, dB | -7.7 (2.9) | -8.4 (-0.2) | -12.4 (-1.6, worse) |
| VOT of /k/, ms | 43 (15) | 60 (+1.1) | 75 (+2.1, worse) |
| **all 10 source measures, RMS distance, SD** | | 2.71 | **1.26** |
| all F1 bandwidth measures / all stop measures, RMS distance | | 1.43 / 2.67 | 3.00 / 2.83 (worse) |

| judge (76 sentences, 713 words, clean) | present | with folds | difference (SE) |
|---|---|---|---|
| Moonshine base, word errors | 9.8 % | 12.3 % | +2.5 (1.4) points: not clear |
| Parakeet, word errors | 1.0 % | 0.7 % | -0.3 (0.3) points |
| UTMOS22 | 3.64 | 2.63 | **-1.01 (0.02)** |

Cost in Node, CPU time: 11.3 % of a core for the present voice, 12.7 % with the folds (4 runs each, one sentence, busy machine).

**What this says.**
- Against the plan: the source comes much nearer to real men, but vowels and stops become worse, so A does not pass its own rule. The probable cause of the level fall of zero: the pressure range was made
  small so that weak vowels keep their voice.
- The fall of UTMOS22 is large. This judge gives real men 4.36, so it does not punish the irregularity of real men. With no added noise it stays (2.79), and with no muscle ripple (2.84;
  16 sentences each; 2.64 with all, 3.61 for the present voice). So the cause is mostly in the **pulse and its pitch**: in steady parts 5 % of the periods are 228 cents or more too low, the pulse closes
  slowly, and F1 dies early in the long open phase. Of six other settings on 8 sentences the best had less noise, less ripple, a smaller gap and a faster pitch correction (3.04 against 2.59; present 3.63).
- **Equal mean values are not equal voices.** A voice can have the noise and jitter of a man for the wrong reason. A target for training must compare the shape of the periods, not five averages.
- Without the coupling to the tract the folds do not oscillate well (27 % of the vowels without pitch; 16 sentences). The coupling is necessary for this model.
- Faults found and repaired on the way: clicks at the start of the voice (gap moved in a step), voice 20 ms late, weak vowels with no voice (the "to" of the owner's sentence; 0.3 % of 617 vowels
  are still more than 10 dB too weak).

## 6. Prototype B: a chest (`scripts/lungs.mjs`)

Lung volume goes down while the man speaks; before each sentence the planner takes in the air that the next sentence needs. The lung pressure falls by 1.9 cmH2O in a sentence and
takes level and pitch (3.5 Hz for each cmH2O) with it. The inhalation is noise at the open folds through the present tract. It works with the present source and with the folds.

Readers: 76 files (23 minutes) of 39 readers, LibriSpeech dev-clean (CC BY 4.0). Man: 12 paragraphs, 36 sentences, 24 inhalations. Median (middle half). Same detector for both.
The level, the time and the falls were fitted to these readers, so the agreement is a fit, not a test.

| measure | readers (212 inhalations) | present man | man with chest |
|---|---|---|---|
| inhalation, level against the voice, dB | -30.9 (-35.5 to -25.7) | none | -28.2 (-30.3 to -26.4) |
| its length above the detector level, s | 0.22 (0.17 to 0.28) | none | 0.26 (0.23 to 0.28) |
| pause, s | 0.55 (0.43 to 0.72) | silent | 0.52 (0.48 to 0.57) |
| level fall, first to last third of a breath group, dB | 3.1 (1.3 to 5.3) | 2.4 ± 0.3 (SE) | 3.6 ± 0.4 (SE) |
| pitch fall, semitones | 2.2 (0.8 to 3.9) | 1.3 ± 0.2 (SE) | 1.9 ± 0.3 (SE) |

Judges, 12 paragraphs, 361 words: UTMOS22 3.50 to 3.47 (-0.03, SE 0.03: no change). Moonshine: 28 to 34 word errors (+1.7 points, SE 0.8): **a small loss**, probably because the last words
are weaker. A smaller fall (1.2 cmH2O) is a sensible next value; it was not tried. Parakeet was not run on B.

The spectrum of the inhalation is near at 1 to 4 kHz (within 4 dB in each band) and has 9 dB less energy under 500 Hz; a part of that is room noise in the recordings.
The first sentence also starts with an inhalation.

**Listening file, four parts:** 0.0 s "She chose the cheap ship to Chelsea", present man; 3.4 s the same with folds (A); 7.6 s two sentences, present man; 19.7 s the same with the chest (B), present source.

## 7. One body for the voice and the face (proposal)

**Idea.** One small record, 100 times in a second, owned by one module. The voice and the face only read it. Nobody copies a value from the sound to the face or back.

```
BodyState (100 Hz): t; lung volume V (l); lung pressure ps (cmH2O); air flow U (l/s, minus = in); inhale 0..1;
                    fold gap, fold tension; larynx height; jaw angle; lips; velum; arousal, effort (0..1)
```

| writer | what it sets |
|---|---|
| Planner of the text (exists) | wanted pitch, gap, tract shape, loudness, times of the breaths |
| Chest (`lungs.mjs`, this work) | V, ps, U, inhale, from the length of the next group of words |
| Mood (`mood.rs`, exists in Lucid Goose) | arousal and effort. They move ps, tension, breath rate and flow noise. **These rules do not exist and need real emotional speech** |

| reader | what it uses |
|---|---|
| Geckopeach | ps, gap, tension, jaw, lips, velum |
| Face reflexes (`drive.js`, exists) | `signal.breath` = -U / 1.5; `signal.mouth.jaw`; `signal.effort`; `signal.arousal` |
| Body (`anatomy.js`) | V moves ribs and belly, in place of the sine |

**First step, tested here in Node** (`scripts/shared.mjs`): the record that made the breath and the voice of the paragraph also drove the unchanged face reflexes. The nostril muscle and the
jaw start in the same 10 ms step as the air and have their peak in the same step. The reflexes cost about 0.03 ms for each 10 ms. No face was drawn and nobody looked at it.

**Order of work.**
1. Lung record in the planner, with inhalation and pressure fall. The page of a talking face reads it. About 40 lines; no training.
2. Audio time: the worklet must send its clock, and the face must read the record at `clock - output delay`. Without this the lips are early.
3. Jaw and lips of the face from the articulators of Geckopeach (they exist in the engine at the control rate). The face then shows the shape that makes the sound.
4. The tongue gym as the body of the mouth: muscles move the tongue, its 44 areas go to the tract. This needs a tongue that can say all the sounds. It knows 3 consonants of 24 now. This is
   the large step (nasals, fricatives and sentences are not trained), and the reward must come from real speech, not from a formant table.

Do not start with step 4. Steps 1 to 3 give the same moment of voice and face, and the voice does not need to wait for the muscles.

## 8. What was not done

No person listened. The woman, songs and the browser were not tried. The folds were tuned by hand, not with gradients. No test of A and B together with judges. No test of arousal or emotion. No
listener study of the pressure fall was found. Papers behind a paywall were read as abstracts only.

## 9. Files

`folds.mjs` (A), `lungs.mjs` (B), `shared.mjs` (one state for voice and face), `render.mjs`, `clip.py`; measures: `eval.sh`, `quick.py`, `show.py`, `onset.py`, `dead.py`, `clicks.py`, `breath.py`,
`groups.py`, `judge.py`; first tuning: `iso.mjs`, `scan.mjs`, `scan2.mjs`, `tune.sh`. Numbers: `results/`.
Recordings (CMU ARCTIC, LibriSpeech) are not in the repository.
