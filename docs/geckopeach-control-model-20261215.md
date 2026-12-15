# Geckopeach: how much is the front end, and a learned control model (2026-12-15)

Owner questions, 2026-12-15: "How much of our problem is the non-systematicity of English pronunciation?" and
"Could we use a dictionary to help but also a small dedicated ML model trained only on ideal Geckopeach control
codes?"

Related: engine record https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md,
landscape https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-landscape-20261215.md,
skill https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md.
Live voice: https://danbri.github.io/glitchcan-minigam/geckopeach/ ; bench: https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html

Code measured: master at f494d9d6 (with the aerodynamic consonant model, d6db8b9e). Voice: man. Judge: faster-whisper
`base.en`, int8, greedy, the `wer()` of `geckopeach/tools/tune.py`. Sentences: the 20 TRAIN and 10 HELDOUT Harvard
sentences of tune.py. Words: the 44 words of `geckopeach/tools/intelligibility.mjs`.

## Part 1: the front end is a small part of the error

### Tools (new)

    node geckopeach/tools/frontend-audit.mjs <dir>            # phones: ours against eSpeak NG 1.51 (en-us)
    node geckopeach/tools/frontend-audit.mjs <dir> --render   # 4 swap conditions x 30 sentences as WAVs
    python3 -I geckopeach/tools/frontend-score.py <dir> --conds clean,tel

The audit maps eSpeak's `-x` phoneme names to ARPAbet (table `E2A` in the tool) and compares segments and primary
stress. The swap renders are:

| condition | phones from | planner and sound from |
|---|---|---|
| gecko-own | our g2p.js (CMUdict, first pronunciation) | Geckopeach |
| gecko-espeak | eSpeak NG, per phrase, in context | Geckopeach |
| espeak-own | eSpeak NG | eSpeak NG |
| espeak-gecko | our g2p.js, given to eSpeak as `[[...]]` phoneme input | eSpeak NG |

### Dictionary coverage

203 different words (30 sentences and 44 test words). 199 come from CMUdict. 4 go to the letter-to-sound rules,
all of them in the h-vowel-d list: hayed, hod, hawed, hoed. Three of the four come out wrong:

| word | ours (rules) | correct |
|---|---|---|
| hayed | HH EY1 EH0 D | HH EY1 D |
| hawed | HH AO1 EH0 D | HH AO1 D |
| hoed | HH AA1 EH0 D | HH OW1 D |

So 3 of the 12 words in the PocketSphinx vowel list were spoken with the wrong phones (an extra syllable, and the
wrong vowel in hoed). That explains part of the low h-vowel-d score in the engine record. Fix: add the 4 words to
the lexicon, or teach the rules that `-ed` after a vowel letter is /d/ and `oe` is /OW/.

### Pronunciations chosen from the dictionary

Segments: our sentence phones differ from eSpeak's in 3.6% of phones (edit distance over eSpeak's phone count).
Most differences are dialect or reduction choices that a listener accepts (often AO1 against AA1, salt AO against
AA, chicken AH0 against IH0). The real errors:

1. Homographs. `data/cmudict.txt` keeps only the first CMUdict entry. "read" is R EH1 D (past tense); HELDOUT has
   the imperative "Read verse out loud for pleasure." (R IY1 D). "live", "lead", "wind", "tear", "close", "use"
   (noun and verb) have the same problem; only "read" is in the test set.
2. Stress by part of speech. "perfect" is P ER0 F EH1 K T (the verb); "far short of perfect" needs the adjective,
   P ER1 F IH0 K T. 1 word in 203.
3. Function words are not reduced. CMUdict gives many function words a primary stress: to T UW1, of AH1 V, was
   W AA1 Z, is IH1 Z, her HH ER1, from F R AH1 M, on AA1 N. The planner reduces a vowel only when its stress is 0
   (`red` in planner.js), so these keep full vowel targets; they only get 0.72 of the duration and no pitch accent.
   Count: 38 of 94 function-word tokens (16% of the 240 word tokens, 14% of the 269 vowels) are spoken with a full
   vowel where eSpeak in context says schwa (t@, @v, w@z). eSpeak also reduces "and" differently (AE0 against our
   AH0); both are reduced.

### The swap test: Whisper WER, 30 sentences

| condition | clean, all 30 | clean, TRAIN | clean, HELDOUT | telephone band, all |
|---|---|---|---|---|
| gecko-own | **69.8%** | 72.0% | 65.4% | 80.1% |
| gecko-espeak | **63.4%** | 61.7% | 66.8% | 84.0% |
| espeak-own | **27.6%** | 29.2% | 24.3% | 50.6% |
| espeak-gecko | **35.2%** | 34.2% | 37.0% | 57.3% |

Paired differences over the 30 sentences, with bootstrap 95% intervals (5,000 resamples):

- Our phones against eSpeak's, both through Geckopeach: +6.4 points (-3.9 to +17.0).
- Our phones against eSpeak's, both through eSpeak: +7.6 points (-1.6 to +16.9).

Both estimates agree: replacing our front end with eSpeak's lowers WER by about 6 to 8 points, and neither
difference is significant at 30 sentences. With eSpeak's phones, Geckopeach is still at 63%, against 28% for
eSpeak with the same phones.

### Answer to question 1

About one tenth. Of the 70% clean WER (74% was quoted from an earlier tuner run; this run on f494d9d6 gives 69.8%), the front end explains about 6 to 8 points (upper bound about 17 points). The remaining 55 to 60 points are
in the planner and the acoustics: with identical phones, Geckopeach is 36 points worse than eSpeak NG.
English spelling is not the main problem: CMUdict covers 98% of the word types here, and its pronunciations
are right except for homographs, part-of-speech stress and stressed function words.

Cheap front-end fixes, in order of value (each a change to `geckopeach/src/g2p.js` or the planner, not done here
because other agents are changing `src/`):

1. Reduce function words: treat stress 1 in a FUNCTION_WORDS word as stress 0 (with the existing `red` of 0.45),
   except phrase-finally ("what is it FOR"). This touches 14% of vowels.
2. Add hayed, hod, hawed, hoed to the lexicon (3 of 12 vowel-test words are wrong now).
3. Keep all CMUdict variants in `build-lexicon.mjs` and pick by a small rule (sentence-initial "read" + no
   subject is imperative; "the + X" is a noun). Value is low on this test set (2 words).

Caveats: 30 sentences, one voice, one Whisper model; the `[[...]]` input bypasses eSpeak's own reductions, so
espeak-gecko also measures our missing reductions; my eSpeak-to-ARPAbet mapping loses the glottal stop in
"button" and gives "zero" an extra R.

### Part 1b: the three fixes, done and measured (2026-12-15, later the same day)

Code: master at 5678536b (includes the vowel/pitch work 9e37108e). Changes in `geckopeach/src/g2p.js`,
`geckopeach/tools/build-lexicon.mjs`, `geckopeach/data/cmudict.txt`; `geckopeach/src/planner.js` unchanged
(a planner variant was tried and is worse, below).

1. **Weak forms.** `WEAK` in g2p.js: 56 function words get their weak form, all vowels stress 0, when the word is
   not the last of its phrase: a /AH0/, the /DH AH0/ before a consonant and /DH IY0/ before a vowel, and /AH0 N/
   before a consonant and /AH0 N D/ before a vowel, to /T AH0/ (/T UW0/ before a vowel), of /AH0 V/, was /W AH0 Z/,
   is /IH0 Z/, for /F ER0/, from /F R AH0 M/, at /AH0 T/, can /K AH0 N/, pronouns, possessives, auxiliaries.
   Last word of a phrase, or a word alone: strong form (CMUdict's first entry). "can", "will", "must" after
   a/an/the stay strong (nouns). The planner's existing rules then reduce them (stress 0: 0.55 of the inherent
   duration for AH/IH, 0.65 others; function word: x0.72; vowel target 45% towards neutral). Weak schwas come
   out at about 53 ms (man). Function-word tokens with a stressed vowel in the 30 sentences: 38 of 94 before,
   4 of 94 after (these, us, when, out: not in `WEAK`; wh-words, demonstratives and particles are usually stressed).
2. **Missing words.** `EXTRAS` in build-lexicon.mjs adds hayed HH EY1 D, hod HH AA1 D, hawed HH AO1 D, hoed
   HH OW1 D. Letter-to-sound rules now serve 0 of the 203 test words.
3. **Homographs.** build-lexicon.mjs now keeps every CMUdict pronunciation: `word(2) ...` lines, 9,042 variants
   (the file grows from 3.29 MB to 3.58 MB; the page fetches it). `wordVariants()` reads them. Rules
   (`HOMOGRAPH`, `STRESS_SHIFT` in g2p.js) look only at the previous and next word of the same phrase:
   - read: after to/modals/do/please/subject pronouns R IY1 D; after have/be forms R EH1 D; first word of a
     phrase R IY1 D (imperative); else R EH1 D. live, lead, wind, tear, close, use: similar cue lists.
   - 47 stress-shift words (perfect, record, present, object, content, project, progress, ...): verb (later
     stress) after to/modals/pronouns, or when an object follows (the, it, them ...) and the word is not first;
     noun/adjective (first-syllable stress) after a determiner, possessive, preposition, be form or degree word;
     else noun. "content" after a be form takes final stress (con-TENT).
   - Limits: no part-of-speech tagger, no look past one word, phrases only. Fails on "put it to use" (verb
     /z/), "I read" with no auxiliary (past chosen), "a tear" (crying chosen, never rip), noun-noun compounds
     ("record player" works only by default), "does" (deer), "bow", "row", "bass", "wound", "minute", "Polish".

Weak forms are off by default (9e074375); turn them on with `textToPhrases(text, { weakForms: true })`. Turn the homograph rules off with `{ homographs: false }`, or
`frontend-audit.mjs <dir> --render --only gecko-own --off weakForms`.

**A fault in the judge, found doing this.** tune.py's `Judge` keeps faster-whisper's temperature fallback
(0.2 ... 1.0): when the greedy result fails the compression or log-probability test, it SAMPLES. The same WAV
gave different transcripts on two runs (3 of 28 identical renders changed, up to 0.28 WER each). So the swap-test
numbers above carry run-to-run noise as well as sentence noise. `frontend-score.py --seed 0` sets CTranslate2's
seed before each file: same scale as tune.py, repeatable (checked: identical renders gave identical text).
`--temp0` is repeatable too but keeps repetition loops (one sentence above 2.0 WER). All numbers below use
`--seed 0`. tune.py itself is unchanged (a tuner was running); it should take the same seed.

Whisper base.en WER, man, 30 sentences, `--seed 0` (cap1: each sentence capped at 1.0):

| front end | clean, all 30 | clean TRAIN | clean HELDOUT | clean cap1 | telephone band |
|---|---|---|---|---|---|
| before (5678536b) | **69.8%** | 74.3% | 60.9% | 67.5% | 78.9% |
| + missing words + homographs | 70.9% | 74.3% | 64.3% | 68.6% | 83.3% |
| + weak forms (committed, then turned off by default in 9e074375) | 72.2% | 75.8% | 65.0% | 69.4% | 88.4% |
| weak forms, planner without the x0.72 on weak words (not kept) | 75.4% | 76.2% | 73.8% | 71.4% | |
| eSpeak NG's phones through Geckopeach (gecko-espeak), 5678536b | 80.2% | 82.6% | 75.3% | 74.5% | 90.0% |

Paired over the 30 sentences (bootstrap 95%): homographs +1.1 points (-1.7 to +5.0; only 2 sentences change:
"Read verse" 0.50 to 0.33, better; "far short of perfect" 0.50 to 1.00, worse: with the correct adjective stress
P ER1 F IH2 K T Whisper hears "her feet"); all three fixes +2.4 points (-2.3 to +7.0) clean.

Result: the fixes are right as phonetics and do NOT lower Whisper WER with the present tract. Weak forms cost
1.3 points clean (not significant) and 5.1 points in the telephone band. The same holds for eSpeak's phones on
this code: they now cost 10 points (clean) and 11 (telephone) against ours, where on f494d9d6 they gained 6.4.
eSpeak reduces more than we do. Reading: Geckopeach's reduced vowels (short, 45% towards the neutral tube) are
less recognisable than its full vowels, so a listener model that has the right words in its language model
gets less from them. The "6 to 8 points" of part 1 does not hold on 5678536b; with the noisy judge it may never
have. The front end is not where the WER is; the acoustics of short and reduced vowels are a candidate target.

The weak forms stay on (the planner, the bench and a later learned model should see correct phonology; a human
listener has not been asked). Turn them off with `weakForms: false` if a listening test or a larger sentence set
says otherwise.

## Part 2: a small model trained on ideal control codes

### What the control codes are (planner.js and engine.js at f494d9d6)

`plan()` returns `{ events, duration, segments }`. Each event is `{ t, pri, a?, s?, f0?, label? }`:

| field | members | meaning |
|---|---|---|
| `t`, `pri` | seconds, priority | when the target is set; equal times apply in `pri` order |
| `a` (articulator targets, `ART` in articulators.js) | q0, q1, q2, q3, lipAp, lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg, velum | 4 cosine shape-mode weights (vowel shape, from data/vowels.json), lip opening (cm) and lip-region length, tongue-tip place (0 glottis..1 lips) and degree, tongue-body place and degree, velum opening |
| `s` (source targets) | lung, voicing, aspiration, abduct, fricGain, fricFreq, teeth, jaw, lips, burstGain, Rd, vibratoHz, vibratoDepth | subglottal drive, voicing gate, glottal noise, glottal abduction, turbulence scale and corner, obstacle flags, burst scale, LF voice quality, vibrato |
| `f0` | Hz | pitch target |
| `label` | phone | for display |

Hidden in the code and not in the score: per-articulator stiffness `OMEGA` (articulators.js), source smoothing
`SMOOTH` (engine.js), the planner's timing constants (`DUR` per phone, stress and phrase-final factors,
`LEAD_BODY` 70 ms, `LEAD_LIPS` 40 ms, `LEAD_VELUM` 70 ms, `PAUSE`), constriction degrees (1.45 stops, 0.9
fricatives), the declination and accent rules, and the 24 `CONS_KNOBS` in phonemes.js that tune.py searches.

### The design: rules plus a learned residual

The dictionary and the rule planner stay. A small model predicts, per phone segment, a **delta** on what the rules
emit. The planner applies the delta when it builds events. Proposed delta vector per segment (16 numbers):

- timing: log duration factor; onset shift of the main gesture (lead);
- vowels: deltas on q0..q3, lipAp, lipLen (the target), and a reduction amount;
- consonants: constriction degree, place shift (tip or body), fricGain and burstGain factors, VOT factor;
- source and pitch: Rd offset, f0 at the vowel midpoint (semitones from the rule contour), accent on or off.

With the rules as a baseline, a model that outputs zero is today's voice, so the model can never start worse than
the rules and can be trained on little data.

### (a) Ideal control codes per utterance

Black-box search per utterance, as tune.py does for global knobs, but over per-segment deltas:

- Objective 1, dense and cheap: spectral distance to a recording of the same sentence. Log-mel (or MFCC) distance
  after alignment of segments; the recording's phone boundaries give the alignment. Because each segment's delta
  changes mostly its own frames, the loss is nearly separable: optimise each segment (16 dimensions) in a window of
  the neighbouring segments, not 400 dimensions at once.
- Objective 2, sparse, the goal: Whisper WER (tune.py's judge), and a Whisper log-probability of the correct
  transcript (smoother than WER). Use it to select among spectral-search results and as a guard, not as the only
  signal: one number per sentence for 400 parameters is too little.
- Search: CMA-ES or the group-relative ES of tune.py, per segment window; Nelder-Mead from src/fit.js for the
  6 vowel dimensions.

Corpora, reachable now (huggingface.co is allowed; checked 2026-12-15 with the Hub API):

| corpus | content | licence | notes |
|---|---|---|---|
| CMU ARCTIC, Hub dataset `MikhailT/cmu-arctic` (parquet per speaker: bdl, slt, rms, clb, awb, ...) | 1,132 phonetically balanced sentences per speaker, US English, studio | dataset card: MIT; the original CMU release is a free BSD-style licence | best first target: one speaker (bdl, man), the same sentences for every speaker. The original Festvox release has phone labels; festvox.org did not answer from this container, so labels would come from a forced aligner |
| LibriTTS-R, Hub dataset `mythicinfinity/libritts_r` | 585 h, 2,456 speakers, restored audio | CC BY 4.0 | the corpus diffTLM used; many speakers, no phone alignments |
| Reference TTS (eSpeak NG, CHIMERA, a neural TTS) | any text | per engine | gives a reference for any sentence; eSpeak is in the container |

Alignment: ARCTIC phone labels, or the Montreal Forced Aligner (pip/conda), or Whisper word timestamps split by the
planner's duration ratios (cheap and rough).

### (b) Distil into a small browser model

Inputs per segment: phone id (one-hot of 40), stress (0/1/2), function word, position in word and phrase,
phrase type (. , ?), and the same for 2 phones each side (a window of 5). Output: the 16-number delta.

| model | size | runtime in the browser |
|---|---|---|
| gradient-boosted trees (LightGBM, 16 outputs x 100 trees x depth 5) exported as JS arrays | about 0.3 to 0.6 MB as JSON, less as Float32 | microseconds per segment |
| 1-D convolution over the phone window, 2 layers of 64, or a GRU of 64 | about 30k parameters: 120 KB float32, 30 KB int8 | under 1 ms per sentence in plain JS |

Both fit under 1 MB and run in `plan()` before events are emitted (no worklet change). Start with trees: they
show feature importance, need no tuning, and need few examples per phone context.

### (c) How to evaluate

- Held-out sentences and a held-out speaker. Compare rules, rules + model, and the per-utterance optimum (the
  ceiling) on: Whisper WER with two models (`base.en` and `small.en`, both cached here) so that the result is not
  specific to one recogniser; PocketSphinx closed-set words (tools/asr-score.py); spectral distance to the held-out
  recordings; tools/check.mjs (stability, vowel formants).
- A listening test by the owner on the bench page (https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html)
  before any claim that it sounds better.

### (d) Compute: this 4-core container against a GPU

Measured here (load average 8 to 12 from other sessions): Geckopeach renders a Harvard sentence in about 0.2 s on
one core; Whisper `base.en` int8 took about 1.9 s per sentence (240 transcripts in 7.7 minutes, shared CPU).

- Spectral objective: 1 render + distance per evaluation, about 0.2 s. A per-segment search of 200 evaluations x
  25 segments = 5,000 evaluations, about 17 minutes per sentence per core, or about 4 minutes on 4 cores. Faster:
  render only the window around the segment (0.3 s of audio instead of 2.5 s), about 8x less. 100 ARCTIC sentences:
  about 1 to 7 hours here.
- Whisper objective alone: about 2 s per evaluation, 10x the cost; use it only to pick among finalists.
- A GPU: Whisper becomes about 0.05 s per sentence. The time-domain tract is sequential per sample and does not
  benefit; a differentiable frequency-domain surrogate (our `src/transfer.js`, the diffTLM chain-matrix method)
  on WebGPU would give gradients and replace ES for the vowel and constriction targets. All 1,132 ARCTIC sentences
  in about 1 day on one GPU, against weeks on this CPU.
- Training the trees or the small network: minutes on this CPU.

### (e) Risks

- Reward hacking Whisper. A model trained on one recogniser learns what that recogniser accepts, including
  non-speech cues. Guards: spectral distance to real speech as the main objective, two Whisper sizes plus
  PocketSphinx for evaluation, a listening check.
- Overfitting per utterance: the optimum can push targets beyond physiological ranges (q weights, lip opening
  under 0, closures that never release). Clamp to the trained-vowel ranges and `CONS_KNOB_RANGES`, and penalise
  distance from the rule targets.
- Unlearnable optima: if per-utterance optima differ from sentence to sentence for the same phone context (noise of
  the search), the model learns the mean, which is the rules. Measure the variance of the optima per context
  first.
- Ceiling set by the acoustics: if the tube cannot make a sound (/l/ and /r/ in a 1-D tube, sibilant spectra),
  no control code fixes it. Part 1 says the acoustics and planner own most of the error, so measure this ceiling
  before building any model.
- Speaker mismatch: ARCTIC bdl has his own tract length and f0; the spectral distance must be normalised (vocal
  tract length normalisation, or per-speaker mean removal).

### Comparison with other approaches (details in the landscape doc)

| approach | what is learned | how it gets targets | fits us? |
|---|---|---|---|
| VocalTrax (Mo et al., 2024) | Pink Trombone controls, by differentiable simulation | gradient through the synth | its AudioMNIST re-synthesis is at chance (10.0%): differentiating a time-domain tract is hard |
| Convolutional VocalTrax (Zang et al.) | a convolutional net to Pink Trombone controls | same | 14.5% on AudioMNIST: better, still far from real (86.7%) |
| diffTLM (Chen, Lee, Sitzmann, 2026) | Wav2Vec 2.0 encoder to area functions | gradient through a frequency-domain tract | 5.30% English WER in copy-synthesis: the strongest evidence that tube shapes from real speech are enough. It is copy-synthesis (audio in), not text to speech |
| SPARC (Cho et al.) | 50 Hz EMA articulatory features plus a neural vocoder | inversion from real speech | 5.43% WER, but the sound comes from a vocoder, not a tube |
| This plan | per-phone deltas on a rule planner, from text | per-utterance black-box search against recordings | text in, tube out; cost is in the search, model is tiny |

The diffTLM result says the tube can carry intelligible speech when its control is right. Our plan takes the same
idea (fit control to real speech) but distils it into a text-driven residual, so no audio is needed at run time.

### Recommendation: the smallest first experiment

Measure the ceiling before building a model, in three steps on 10 CMU ARCTIC `bdl` sentences (man voice):

1. **Oracle timing and pitch, no search** (about 1 hour of work, minutes of compute). Take phone durations and
   f0 from the recording (forced alignment or Whisper word times, and a pitch tracker) and put them into the plan.
   Score Whisper WER: rules against oracle timing and pitch.
2. **Oracle segment targets by search** (about 1 to 2 hours of compute here). Per-segment ES on the 16-number
   delta against log-mel distance to the recording, then Whisper WER of the result.
3. **Decide.** If step 2 brings the 10 sentences from about 70% to under about 40% WER, the control is the
   problem and a distilled model can pay: run (a) to (c) on 300 to 1,000 sentences. If WER stays above about 55%,
   the acoustics are the limit (part 1 already points there): spend the effort on the tube (frication, spectral
   balance, the CHIMERA-style airway), not on a model.

Before any of this, take the three free front-end fixes of part 1 (function-word reduction, the 4 missing words,
homograph variants): they cost minutes and remove a known 6 to 8 points of noise from every later measurement.
Done the same day (part 1b): they did not lower WER (+2.4 points clean, not significant), and the judge needs a
fixed seed (`frontend-score.py --seed 0`) before any of these comparisons mean anything.

## Part 3: the ceiling experiment, done (2026-12-15)

Question: if the control of the man voice were right, how intelligible would Geckopeach be? Answer from 10 CMU
ARCTIC sentences: **better, but not enough**. Recorded timing, recorded pitch and a per-segment search of the
articulator targets bring Whisper `base.en` WER from 67.5% to 53.3%. That is above the 40% threshold and just under
the 55% line of the decision rule. Decision: **put the next effort into the tube acoustics, not into a learned
control model** (details and caveats below).

### Data

- Recordings: CMU ARCTIC speaker `bdl` (US man), Hugging Face dataset `MikhailT/cmu-arctic`, file
  `data/bdl-00000-of-00001-0c683a89629915f1.parquet` (97 MB, 1,131 sentences, 16 kHz, text and audio only, no phone
  labels). Licence on the dataset card: MIT (the original CMU release has a BSD-style free licence). The audio is not
  committed; it is in the session scratch directory only.
  https://huggingface.co/datasets/MikhailT/cmu-arctic
- The Hub copy is trimmed of leading and trailing silence and has no label files; festvox.org did not answer from the
  container. So the phone times come from a forced aligner (below).
- Sentences: the first 10 in file order with 6 or more words and every word in our lexicon: a0001, a0002, a0003,
  a0004, a0006, a0007, a0008, a0009, a0010, a0011 (a0005 has 4 words). Names (Philip, Whittemore, Gregson, Phil) are
  in CMUdict, so they stay.

### Method

Tools (new, in `geckopeach/tools/`; nothing in `src/` changed):

    python3 -I geckopeach/tools/ceiling-ref.py <bdl.parquet> <dir>        # WAVs, phone times, f0 -> <dir>/ref.json
    node geckopeach/tools/ceiling.mjs render <dir> A|Bt|B|C                # condition WAVs -> <dir>/<cond>/
    nice -n 10 node geckopeach/tools/ceiling.mjs search <dir> <i> 200      # condition C search, sentence i
    seq 0 9 | xargs -P 3 -I{} sh -c "nice -n 10 node geckopeach/tools/ceiling.mjs search <dir> {} 200 2><dir>/search-{}.log"
    python3 -I geckopeach/tools/ceiling-score.py <dir> --conds A,Bt,B,C [--model small.en]

- Phone times: PocketSphinx 5.1.1 (en-us model) forced alignment. Each word gets OUR g2p pronunciation (stress
  removed) as a unique dictionary entry, so the aligned phone list is exactly the planner's segment list
  (`ceiling.mjs` checks this and stops on a mismatch). Pass 1, a JSGF grammar with an optional pause token between
  words, finds pauses; pass 2 aligns phones. In these trimmed files it found no pause of 100 ms or more, so the
  "phrased" text has no commas and the planner makes one phrase per sentence. Phones have the aligner's 30 ms minimum;
  the alignment is rough (no hand check).
- f0: YIN (de Cheveigne and Kawahara 2002) in numpy, 10 ms hop, 60-300 Hz, threshold 0.15, a gate 35 dB below the
  loudest frame, 3-frame median. bdl medians 118-138 Hz (our man voice: 108 Hz).
- Condition **A**: `plan()` on the original text, unchanged (the rule planner).
- Condition **Bt**: the same plan, every event moved onto the recorded phone times by a piecewise-linear map whose
  knots are the segment edges (rule time to recorded time). The rule pitch events move with it.
- Condition **B**: Bt, but all pitch events are replaced by the recorded f0 every 10 ms (unvoiced gaps bridged
  linearly; the engine still smooths with `f0Smooth`).
- Condition **C**: B plus a correction per segment, 12 numbers: offsets on the articulator targets q0..q3, lipAp,
  lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg, a log factor on fricGain, and an offset on Rd. The offset applies
  to the rule target over the segment's window (recorded start minus 50 ms to the next window). Bounds: 2.5 search
  steps (steps 0.4, 0.15, 0.15, 0.2, 0.5 cm, 0.04, 0.08, 0.4, 0.08, 0.4, 0.8, 0.3). This is the 16-number vector of
  part 2 without the timing and pitch entries (B supplies those from the recording).
- Search objective: log-mel distance (40 bands 60-7600 Hz, 25 ms Hann, 10 ms hop, dB; per-band mean removed for
  speaker and channel, the synthesis mean taken from the B render and fixed; floor 60 dB under the loudest frame),
  mean over the frames from 20 ms before the segment to 60 ms after it, frame against frame on the recording's
  clock, plus 0.05 x the sum of squared offsets in step units. The render stops at the end of the scored frames
  (0.06 s per evaluation on a busy core).
- Search: cyclic coordinate search per segment, left to right; a success grows the step by 1.5, a full cycle with no
  success halves it. Two sweeps over the sentence: 130 evaluations per segment, then 70 more with a smaller step
  (later segments' offsets in place). 67,500 evaluations over 356 segments. The mean window loss fell from 11.2 dB
  (B) to 8.4 dB. 2% of the offsets ended at a bound.
- Scores: the `Judge` and `wer()` of `tools/tune.py` at 0cde5961 (faster-whisper int8, seeded decode), clean audio;
  and the log-mel distance to the recording, both along a DTW path (`lm_dtw`, fair for A) and frame by frame on the
  recorded clock (`lm_direct`, fair only for B, Bt and C).

### Results (10 sentences, man voice, engine as on master 9e074375 for `src/`)

| condition | WER base.en | WER small.en | log-mel DTW (dB) | log-mel direct (dB) |
|---|---|---|---|---|
| recording (bdl) | 6.5% | 4.0% | 0 | 0 |
| A rules | **67.5%** | 57.9% | 8.73 | 17.85 |
| Bt recorded timing | 55.0% | 63.2% | 8.60 | 11.49 |
| B recorded timing and f0 | **60.5%** | 59.0% | 8.66 | 11.53 |
| C B + searched targets | **53.3%** | 47.0% | **7.00** | **7.92** |

The recordings' 6.5% is from normalisation ("twentieth" against "20th", "Steels" against "Steele's", "'em" against
"them") and one name ("Whittemore" against "with more"), not from the audio.

Paired differences over the 10 sentences, bootstrap 95% intervals (5,000 resamples), WER points:

| difference | base.en | small.en |
|---|---|---|
| B - A (oracle timing and pitch) | -7.1 (-22.4 to +8.4) | +1.1 (-8.6 to +10.6) |
| Bt - A (oracle timing only) | -12.5 (-24.8 to -0.1) | +5.3 (-9.2 to +18.9) |
| C - B (searched targets) | -7.2 (-27.0 to +11.8) | -12.0 (-28.9 to +1.9) |
| C - A (all) | -14.2 (-35.8 to +4.0) | -10.9 (-34.5 to +9.4) |

C is better than B on 5 sentences and worse on 2 (base.en); 5 and 3 (small.en). None of the WER differences is
significant at 10 sentences; the spectral distance moves clearly (DTW 8.7 to 7.0 dB, direct 11.5 to 7.9 dB).

Judge noise: the same B WAVs scored 70.5% with the judge before 0cde5961 (unseeded) and 60.5% after it; base.en
and small.en disagree by up to 10 points per condition. On 10 sentences, a 10-point change is within the noise.

### Reading

1. Timing and pitch from a real speaker do little for Whisper: B is 7 points better than A with base.en, 1 point
   worse with small.en. The rule prosody is not the main problem (it can still be the main problem for a listener:
   the owner's "odd pitch").
2. The per-segment target search gives the largest step (C - B: 7 to 12 points) and the clearest spectral gain, but
   C is still at 47-53% WER while the speaker is at 4-7%. With the right timing, the right pitch and targets tuned
   per segment against the speaker's own spectrum, the tube is still misheard on half the words.
3. Typical C errors are consonants and weak syllables ("came just in time" to "paid yesterday in time", "faced
   Gregson" to "Faith bragged son", "needed a fighter" to "meet with a fighter"). Vowel-led words mostly survive.

### Decision

By the rule of part 2: C is at about 50% (53.3% base.en, 47.0% small.en), not under 40%, and at the 55% line, not
well above it. The result is in the grey band and reads towards the acoustics side:

- A learned control model can at most reach C, and C is a 10 to 15 point gain that is not significant here. That
  does not pay for a corpus search over 300 to 1,000 sentences now.
- **Next effort: the tube acoustics** (frication spectra and levels, the release bursts, spectral balance above
  2.5 kHz and the narrow F4-F7 peaks noted in the skill, the airway model), then rerun this experiment unchanged: if
  better acoustics move C under 40%, the control model is worth building on top.

Caveats (the ceiling is a lower bound on what control can do): a local coordinate search, 200 evaluations per
segment, 12 numbers per segment (no per-segment timing lead, no velum, no voicing or aspiration control); the
objective is log-mel distance to a different speaker (longer tract and other formants, only the band means are
removed), not WER; a rough automatic alignment with a 30 ms phone minimum; one voice, 10 sentences, two Whisper
models. A search against Whisper itself was not run (risk of reward hacking, part 2 (e)).

### Compute

Search: 64 minutes wall, 105 CPU minutes (3 processes, `nice -n 10`, shared with a running tuner and a Whisper
scorer; load average 8 to 15 on 4 cores). A first start at 360 evaluations per segment was stopped after about 10
minutes (about 25 CPU minutes) because its projection was over 2 hours. References: 5 s. Renders: 3 s per condition.
Scoring: 1 minute (base.en) and 2.5 minutes (small.en). Total about 2.3 CPU hours.
