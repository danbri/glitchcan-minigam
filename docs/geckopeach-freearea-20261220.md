# Geckopeach: free area function against CMU ARCTIC bdl (2026-12-20)

Question: in vowels and sonorants, the copy-synthesis fit (docs/geckopeach-copysynth-20261220.md) stopped at 6 to 7 dB
log-mel distance to the recording. Is this floor in the articulatory SHAPE MODEL (articulators to area function), or
in the TUBE and the SOURCE (what any area function can make)?

Method: the same 25 bdl sentences, phone times and f0 as the copy-synthesis run. The shape model is replaced by a free
area function. Two fits:
- **Time domain** (`tools/freearea.mjs`): the copysynth.mjs fit (Levenberg-Marquardt every 20 ms, 100 ms receding
  horizon, the real engine renders every candidate), with the 10 articulator offsets replaced by 12 log-area offsets
  on a cosine basis over all 43 sections (A = A_rule x exp(sum c_j cos(pi j x)), clamped to 0.1-10 cm^2). Velum, Rd,
  effort and aspiration stay. Same settings as son2: 4 iterations, prior 0.1, smoothness 0.5. Stage `freesrc` adds
  three source dimensions: the LF return phase, a spectral tilt (y = x - c x[-1]) and the centre of the breath-noise
  band.
- **Closed form** (`tools/freearea-cf.mjs`): per 20 ms frame, the spectrum of a steady voiced frame is computed from
  transfer.js (the same Kelly-Lochbaum line as tract-core.js) and the LF pulse, through the 25 ms Hann window and the
  40 mel bands. Per frame, up to 25 Levenberg-Marquardt iterations, so the result is the parametrisation's floor, not
  the optimiser's. Parametrisations: `shape` (the 4-mode model with tip, body and lips, loose bounds, + Rd), `free12`,
  `free24` (12 or 24 log-area cosines + Rd), `src12` (free12 + tilt, breath noise, LF return phase), `tilt12` (src12
  without the noise), `len12` (free12 on a 17.2 cm tube in place of 15.8 cm), `lat12` (free12 + a closed side branch
  for /l r/). The fitted frames are then rendered through tract-core.js (`cfrender`) and judged.

Nothing in `geckopeach/src/` changed. The four voices render byte-identical (`tools/check.mjs`).

Tools:
- https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/freearea.mjs (fit, render, dist, areas, same)
- https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/freearea-cf.mjs (check, calib, fit, cfrender, framedist)
- results: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/freearea-20261220

## 1. Short answer

1. **The shape model is a real limit, but the old floor was mostly the optimiser.** With a capable per-frame fit
   (closed form), the 4-mode shape model stops at 4.6 dB in vowels and a free area function (24 cosines) at 2.8 dB.
   Rendered through tract-core.js and measured on the same frames, the shape-model fit gives 4.8 dB and the free-area
   fit 3.8 dB. The time-domain fits of the copysynth method stop at 5.4 dB (shape, son2) and 5.1 dB (free 12), so they
   did not reach what their own parametrisation can do.
2. **The shape model's loss is above 2.5 kHz.** Closed form, vowels, per band (<1 kHz, 1-2.5, 2.5-4.5, >4.5 kHz):
   shape 4.1 / 3.9 / 5.3 / 6.4 dB, free24 3.4 / 3.0 / 2.9 / 3.0 dB. The 4 modes and 2 constrictions cannot make the
   F3-F5 region of bdl's vowels.
3. **The tube is not the main limit in vowels.** A free area through the same tube reaches 2.8 dB in the closed form.
   The closed form itself is 2.1 dB from the engine's render at the same control (calibration), so 2.8 dB is near the
   floor of the method.
4. **The freer source gives little.** Time domain: free 12 + source 6.07 dB against 6.21 (vowels, -0.14). Closed
   form: src12 3.31 dB against free12 3.78, but most of that gain came from the breath-noise term, which the engine
   cannot copy, and the rendered src12 is worse than free12 (5.2 against 4.6 dB). See section 4.4 for tilt12.
5. **Unlike the shape-model fits, the free-area fits are MORE intelligible.** Four-judge mean WER: son2 (shape fit)
   19.5 %, free (same fit, free area) 14.2 % (-5.3 +- 2.4 against son2), cf-shape 17.4 %, cf-free24 12.9 %
   (-4.5 +- 1.5 against cf-shape), A (from text) 14.5 %, B 21.1 %. But UTMOS22 falls: son2 3.07, free 2.89, cf-free24
   2.07. The frame-by-frame fits are rough; smoothing them over 60 ms raises UTMOS22 to 2.58 and costs 1 dB.
6. **/l/**: the free fit wants a narrower tongue-tip constriction (sections 36-37 at 0.22-0.26 of the shape model's
   area) with a wider space in front of it, and a narrower lower pharynx (0.69-0.72): a dark, pharyngealised /l/. See
   section 6 for the lateral side branch.

## 2. Data

As docs/geckopeach-copysynth-20261220.md, section 2: CMU ARCTIC bdl, the first 25 sentences with 6 or more words, 262
words, PocketSphinx phone times on the planner's phones, YIN f0. The base score is condition B (the planner's score
on the recorded times, recorded f0). Data directory: `ref.json` in
https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/copysynth-20261220 . The audio is not
committed.

## 3. Checks

- transfer.js against tract-core.js (`freearea-cf.mjs check`): the impulse response of `Tract` (43 sections, velum
  closed) and `responseAt` agree to 2e-9 dB from 100 to 7600 Hz. The extended copy with a side branch (`respX`)
  equals `responseAt` exactly when the branch is off.
- FreeEngine (the time-domain override) with no override renders byte-identical to `Engine` (`freearea.mjs same`).
- Closed form against the render (`calib`): with B's areas, f0 and Rd at each frame, the closed-form log-mel frame is
  2.13 dB from the B render in vowels (R 2.71, L 3.27, W Y 2.10; per-frame level removed, one static offset per band
  removed). Closed form at B's state against the recording: 7.44 dB; the B render against the recording on the same
  frames: 7.31 dB. So the closed form is a good model of the render at the rule's control.
- At fitted control the closed form is 2.7 dB from the render (free24) and 3.0 dB (free12), 4.2 dB for src12 (the
  noise term, section 4.4).
- Jitter, shimmer and breath noise off in the rendered fitted frames: no change (6.31 dB both ways). The rendered
  floor does not come from the source's random parts.

## 4. Spectral floors

### 4.1 Measures

Three measures, all on 40 log-mel bands (60-7600 Hz, 25 ms Hann, 10 ms hop):
- **TD dist** (as copysynth.mjs `dist`): every 10 ms frame in the class, each signal normalised by its own per-band
  utterance mean, floor 60 dB under the peak. First number: RMS dB; second: per-frame level removed.
- **Fitted frames**: the 1876 frames that the closed form fits (vowels, /l/, /r/, /w y/; voiced, no closure inside;
  every 20 ms), render against recording, per-frame level removed, one static offset per band and class removed.
  This is the fair measure for the floor: the same frames for every condition.
- **Closed form**: the fit's own residual (model against recording) on the same frames.

### 4.2 Floor table (dB)

| condition | what | vowel | /l/ | /r/ | /w y/ | nasal |
|---|---|---|---|---|---|---|
| B | rule control, TD dist | 9.74 / 7.64 | 10.83 / 8.67 | 10.86 / 8.32 | 10.55 / 8.26 | 9.28 / 7.77 |
| son2 | shape model, TD fit, TD dist | 6.25 / 5.53 | 6.66 / 5.98 | 6.64 / 5.95 | 6.81 / 6.08 | 6.01 / 5.49 |
| free | free area (12), TD fit, TD dist | 6.21 / 5.34 | 6.21 / 5.36 | 6.42 / 5.66 | 6.75 / 5.77 | 5.95 / 5.27 |
| freesrc | free area + source, TD fit, TD dist | 6.07 / 5.22 | 6.15 / 5.34 | 6.25 / 5.54 | 6.74 / 5.75 | 5.81 / 5.16 |
| B | fitted frames | 7.31 | 7.66 | 8.10 | 8.15 | - |
| son2 | fitted frames | 5.39 | 5.94 | 6.30 | 6.31 | - |
| free | fitted frames | 5.10 | 5.54 | 5.86 | 6.03 | - |
| freesrc | fitted frames | 5.00 | 5.57 | 5.84 | 6.09 | - |
| cf-shape | closed-form shape fit, rendered, fitted frames | 4.84 | 5.99 | 5.80 | 5.50 | - |
| cf-free12 | closed-form free 12, rendered, fitted frames | 4.62 | 5.38 | 5.37 | 5.42 | - |
| cf-src12 | closed-form free 12 + source, rendered (no noise), fitted frames | 5.20 | 5.53 | 5.80 | 6.16 | - |
| cf-free24 | closed-form free 24, rendered, fitted frames | 3.80 | 3.99 | 4.41 | 4.88 | - |
| shape | closed form, model residual | 4.60 | 5.62 | 5.51 | 5.30 | - |
| free12 | closed form, model residual | 3.78 | 5.19 | 4.71 | 4.58 | - |
| src12 | closed form, model residual | 3.31 | 3.95 | 3.96 | 3.70 | - |
| free24 | closed form, model residual | 2.76 | 3.18 | 3.17 | 3.70 | - |
| calib | closed form at B's control vs the B render | 2.13 | 3.27 | 2.71 | 2.10 | - |

Self-test (time domain; target: the engine's own son2 render of 4 sentences, start B; TD dist, vowels): B to target
6.87 dB; shape fit 2.04; free-area fit 3.23. The free area of 12 cosines cannot copy every detail of the shape model
(the lip end and the narrow constrictions), but it gets within 3.2 dB of it; on bdl it gets no closer than the shape
model in the time domain (6.21 against 6.25).

Nasal frames are not in the closed form (transfer.js has no nose). The closed-form renders keep the rule's nasals;
their TD dist in nasals is worse (8.8 dB) because the fitted vowels around them move the utterance means and the
ramps at the edges of the fitted runs cross into them.

### 4.3 Per band, vowels

| condition | <1 kHz | 1-2.5 kHz | 2.5-4.5 kHz | >4.5 kHz |
|---|---|---|---|---|
| B, TD dist | 10.0 | 11.0 | 11.9 | 10.7 |
| son2, TD dist | 6.9 | 6.5 | 8.0 | 7.5 |
| free, TD dist | 7.0 | 6.6 | 7.8 | 7.3 |
| freesrc, TD dist | 6.8 | 6.6 | 7.6 | 7.2 |
| shape, closed form | 4.07 | 3.88 | 5.30 | 6.42 |
| free12, closed form | 4.02 | 3.70 | 4.11 | 4.68 |
| src12, closed form | 3.40 | 3.11 | 3.50 | 4.63 |
| free24, closed form | 3.42 | 2.99 | 2.87 | 2.99 |

Envelope and fine structure (TD dist, vowels; the difference split into the first 13 DCT coefficients over the 40
bands and the rest): son2 envelope 5.40, fine 2.85 dB; free 5.41 / 2.75. The residual is in the smooth envelope, not
in the harmonics.

### 4.4 The source

- Time domain: freesrc (free 12 + LF return phase, tilt, breath-noise band centre) against free: -0.14 dB (vowels),
  -0.17 (/r/), -0.06 (/l/). Four-judge WER +1.4 points (not significant), UTMOS22 2.88 against 2.89.
- Closed form: src12 against free12 -0.47 dB in vowels, most of it below 2.5 kHz. But the fit drives the breath-noise
  level and band to their limits (log level s.d. 4.8, band centre at the 6 kHz clamp, tilt at +-0.8): the noise term
  fills the spectrum between harmonics and the valleys between formants. The engine's breath noise has a fixed band and
  is not calibrated to that term, so `cfrender` leaves it out; the render is then 4.2 dB from the closed form and 5.2
  dB from the recording (worse than cf-free12, 4.6).
- tilt12 (the same, noise held at 0): TILT12

So a freer source does not lower the floor in this test. The time-domain fit, which renders the engine's real noise,
gains 0.1 dB.

### 4.5 Tube length

len12 (free 12 on a 17.2 cm tube, 47 sections, instead of the man's 15.8 cm): LEN12

## 5. Judges

Four judges (Parakeet-TDT 0.6B v2, Whisper small.en, Moonshine base, HuBERT large) x clean / telephone band, and
UTMOS22. Corpus WER over the 262 words; paired bootstrap SE over sentences (2000 resamples).
Tables: `research/freearea-20261220/table-vs-B.md`, `table-vs-son2.md`; transcripts `hyp-*.json`.

| condition | four-judge mean WER % | UTMOS22 | vs B | vs son2 |
|---|---|---|---|---|
| rec | 2.0 | 4.36 | | |
| A (from text) | 14.5 | 3.41 | -6.6 +- 3.3 | -5.0 +- 3.6 |
| B | 21.1 | 3.18 | | +1.6 +- 2.9 |
| son (shape, gentle fit) | 17.5 | 3.22 | -3.6 +- 3.0 | -2.0 +- 1.2 |
| son2 (shape, TD fit) | 19.5 | 3.07 | -1.6 +- 2.9 | |
| free (free 12, TD fit) | 14.2 | 2.89 | -6.9 +- 2.4 | -5.3 +- 2.4 |
| freesrc | 15.6 | 2.88 | -5.5 +- 2.2 | -3.9 +- 2.3 |
| cf-shape (shape, closed form, rendered) | 17.4 | 1.89 | -3.7 +- 2.5 | -2.1 +- 2.6 |
| cf-free12 (free 12, closed form, rendered) | 20.6 | 1.41 | -0.5 +- 3.1 | +1.1 +- 2.9 |
| cf-src12 (free 12 + source, closed form, rendered) | 18.9 | 1.40 | -2.2 +- 2.6 | -0.5 +- 2.4 |
| cf-free24 (free 24, closed form, rendered) | 12.9 | 2.07 | -8.2 +- 2.3 | -6.6 +- 2.6 |

UTMOS22 changes: free -0.18 +- 0.05 against son2; cf-free24 -1.00 +- 0.06 against son2, +0.18 +- 0.06 against
cf-shape. cf-free24 against cf-shape (the same fit and render, only the parametrisation differs): WER -4.5 +- 1.5.
cf-free24 with its tracks smoothed over 3 points (60 ms): UTMOS22 2.58 (+0.51), fitted-frame distance 4.79 dB (+1.0).

**The closed-form renders are rough, so their judge results mix two effects.** Mean RMS change of the log area per
20 ms in the fitted frames: rule (B) 0.22, time-domain fits 0.32 (free) and 0.34 (son2), closed-form fits 0.83
(shape), 1.02 (free24), 1.26 (src12), 1.28 (free12). Each frame is fitted alone, and many area functions give the same
spectrum (the inverse problem has no single answer), so the fit jumps between them from frame to frame. The order of
UTMOS22 follows it (free12 1.41, cf-shape 1.89, free24 2.07), and cf-free12 is less intelligible than cf-shape
(+3.2 +- 2.2) although it is closer in spectrum (4.62 against 4.84 dB). The clean comparison is the time-domain pair,
where both tracks are smooth: free against son2, -5.3 +- 2.4 points.

Per sentence (mean of the 8 judge cells, son2 -> free): a0016 45.0 -> 21.2, a0001 43.8 -> 17.2, a0020 65.0 -> 22.5,
a0009 47.2 -> 23.6; worse: a0002 31.2 -> 60.9, a0010 4.2 -> 10.4, a0004 22.2 -> 13.9 (better), a0011 1.9 -> 6.7.

## 6. /l/ and /r/

Mean area ratio, free-area fit over shape-model fit, per section (glottis 0 to lips 42, 0.37 cm each), fitted frames
(`area-ratios.json`):
- /l/ (263 frames): sections 36-37 (13.2-13.9 cm from the glottis, the alveolar contact) 0.22-0.26, sections 38-39
  1.5-2.0, sections 6-10 (lower pharynx) 0.69-0.72, sections 20-21 0.63-0.68. The free fit makes a narrow, sharp
  tip constriction with a wider space in front, and a narrower pharynx: a dark /l/.
- /r/ (147 frames): section 31 (11.4 cm, palatal) 0.45, sections 13-16 (upper pharynx) 1.2-1.3, sections 33-37
  1.2-1.5.
- Nasals (415 frames): sections 36-37 0.13 with sections 39-40 at 3.6-5.9: a sharper alveolar closure.
- Vowels (1499 frames): no strong mean change (0.81-1.18 per section); the root-mean-square log ratio is 0.58 per
  section, so the free fit changes the shape frame by frame, not on average.

Lateral side branch (closed form, `lat12`: free 12 + a closed side branch at 0.6, 0.7, 0.8 or 0.9 of the tract, 1.5,
3 or 4.5 cm long, area fitted; the best of the 12 per frame): LAT12

## 7. What it means for the next engine work

NEXT

## 8. Clips (64 kb/s MP3, engine renders only)

Each sentence: son2 (shape-model fit, time domain), free (free-area fit, time domain), cf-shape and cf-free24 (closed-
form fits rendered). In brackets: mean WER over the 8 judge cells.

CLIPS

## 9. Files

`research/freearea-20261220/`:
- `dist-td.json`: TD dist per class (dB, level-free, static-free, envelope, fine, 4 band groups) for B, son, son2,
  free, freesrc, cf-shape, cf-free24; `selftest-td.json`: the time-domain self-test.
- `framedist.json`: render against recording on the closed-form frames.
- `cf-*.json`: closed-form summaries per stage (floor per class and band, the static offset, settings).
- `fit-free.json`, `fit-freesrc.json`: time-domain corrections per 20 ms knot (relative to the planner's B score at
  master 26fd8c4f).
- `areas-free.json`, `areas-son2.json`: area functions (cm^2, 43 sections, glottis to lips) every 20 ms in the
  fitted frames of 5 sentences (a0001, a0002, a0010, a0016, a0024), free-area fit and shape-model fit.
- `area-ratios.json`: mean free / shape area ratio per section and class (25 sentences).
- `hyp-*.json`, `table-vs-B.*`, `table-vs-son2.*`: transcripts and tables.

## 10. Limits

- 25 sentences, one speaker, the man voice only. The SE of a four-judge mean difference is 1.5 to 2.6 points.
- The closed form is a model of a steady frame: no time variation inside the 25 ms window, no nose, no voice bar,
  no noise sources except the optional breath-noise term. It is 2.1 dB from the render at the rule's control and 2.7
  to 4.2 dB at fitted control.
- The closed-form renders interpolate the per-frame fits linearly in time (20 ms apart) and add a per-frame output
  gain (the closed form ignores level). They are not smooth control: the low UTMOS22 is partly that.
- The free area changes every section within 0.1-10 cm^2; nothing keeps it anatomical (no tongue, jaw or lip model).
  A free area is an upper bound for an area-function model, not a model.
- Static f0 per frame in the closed form (refined on a +-10 % grid against the recording). Using the engine's f0 in
  its place changes the residual by 0.03 dB.

## 11. How to run again

    S=<dir from tools/ceiling-ref.py>; # with B/ and son2/ renders from ceiling.mjs and copysynth.mjs
    node geckopeach/tools/freearea.mjs same
    nice -n 10 node geckopeach/tools/freearea.mjs fit $S <i> free|freesrc         # i = 0..24, 50-100 s each
    node geckopeach/tools/freearea.mjs render $S free
    node geckopeach/tools/freearea.mjs dist $S B,son2,free,freesrc out.json
    node geckopeach/tools/freearea-cf.mjs check
    node geckopeach/tools/freearea-cf.mjs calib $S
    nice -n 10 node geckopeach/tools/freearea-cf.mjs fit $S free24 cf-free24.json --frames frames.json --passes 2
    nice -n 10 node geckopeach/tools/freearea-cf.mjs fit $S shape cf-shape.json --frames frames.json --bias cf-free24.json
    node geckopeach/tools/freearea-cf.mjs cfrender $S cf-free24.json cf-free24 --frames frames.json [--smooth 1]
    node geckopeach/tools/freearea-cf.mjs framedist $S cf-free24.json B,son2,free,cf-free24 --frames frames.json
    python3 -I geckopeach/tools/copysynth-score.py score $S free,cf-free24 --threads 2

Wall time on 4 cores: time-domain fit 25 sentences 25 min with 3 processes; closed-form frames 75 s; one closed-form
stage 3 to 4 min (free24 8 min per pass, src12 18 min, lat12 about 10 min for 378 frames); judging one condition
6 to 8 min.
