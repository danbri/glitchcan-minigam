# What the training on GitHub gave (24 to 28 December 2026)

Results: https://github.com/danbri/glitchcan-minigam/tree/ml/geckospeach-results . Programs: https://github.com/danbri/glitchcan-minigam/tree/wip/geckospeach-ci/geckopeach/ci .
**No person has listened to anything of this folder.** No number here says that a voice is like a person.

## 1. Rule for the choice (written 29 December 2026, 03:04 UTC)
What I had seen when I wrote this: the measures of all legs in `ml/geckospeach-results` (losses, damage measures, words of base.en, distances to Kokoro). So the choice between the arms is not blind to these.
What I had not seen: any score on the new texts of section 5 (24 fresh sentences, two other recognisers), and any picture or clip of the chosen files.

**Sound (arms control, disc, band, period; seeds 0 and 1)**
1. Out: an arm that is worse than the homepage by more than one standard error, in both seeds, in one of the eight damage measures (`bdl_`, `man3_`: level, beat, border level, border beat).
2. Of the rest: the arm with the largest mean gain over the eight measures (mean of both seeds, in % of the homepage).
3. The seed with the smaller `heldout_spectral_ten`.
4. The last leg of that seed whose network file can be read by the page. Not the "best" leg: legs differ by chance.
5. Safety on the fresh texts: more than 1 point more wrong words than the homepage with BOTH recognisers, a click, or a value that is not finite -> the file is out and the next arm of step 2 comes.

**Rhythm (arms h48 to h384, g48 to g144)**
1. The file must be under 1 MB (limit of the contract of 24 December).
2. Arms with `spread` are not candidates: they have more error by their nature, so the same measure cannot compare them. They are a question for the ear.
3. The smallest sum of length error and pitch error, each in % of the homepage, at the last leg; mean of the seeds for the arm, then the better seed.
4. The same safety rule as for the sound.
5. The woman: the arm `g96heart` (one seed only), last leg.

Marks used below: (M) measured, (R) read in the code, (I) inferred, (N) not tested. All CI scores come from the results branch; `scripts/table.py` makes `table.json` from them.

## 2. Gains against the homepage
**Sound (M).** Change in %, a minus is better. "Loss" = spectral loss on held-out sentences of ten persons (homepage 4.2487). "bdl" = a man of the training. "man3" = the homepage man, who has no recordings:
his four measures only say how far the colour moved from the recordings that the test uses. Order of the four numbers: level, beat, border level, border beat. Words = % wrong with base.en, mean of all legs ± spread of the legs; the homepage has 2.2 to 2.9.

| arm-seed | steps | loss | HuBERT | bdl | man3 | words | bad steps |
|---|---|---|---|---|---|---|---|
| control-0 | 677,926 | -4.5 | -5.0 | -6.8 -4.9 -5.4 -4.8 | +1.3 -1.0 -0.3 -0.5 | 3.2 ±0.4 | 209 |
| control-1 | 707,372 | -4.5 | -5.0 | -7.2 -4.5 -5.5 -4.8 | +2.6 -0.2 +0.6 +0.5 | 3.2 ±0.8 | 237 |
| band-0 | 626,246 | -3.5 | -4.1 | -6.2 -0.7 -5.5 -4.5 | -5.6 +3.1 -5.1 -1.9 | 2.7 ±0.5 | 39 |
| period-0 | 544,570 | -3.7 | -4.1 | -5.3 -1.8 -5.8 -6.2 | -4.9 -0.3 -3.1 -1.4 | 3.0 ±0.4 | 12 |
| period-1 | 570,185 | -3.7 | -4.1 | -5.0 -2.3 -5.7 -6.2 | -5.4 -2.1 -1.1 -0.7 | 3.0 ±0.5 | 16 |
| disc-0 | 319,756 | +0.5 | -3.0 | -3.1 +6.3 -1.1 +0.2 | +27.9 +13.8 +34.9 +23.0 | 2.8 ±0.6 | 20 |
| disc-1 | 329,407 | +0.4 | -3.2 | -3.3 -1.3 -1.2 -1.9 | +13.8 +18.1 +30.3 +26.0 | 2.5 ±0.7 | 19 |

One standard error (20 sentences, not paired): level 2 %, beat 6 %, border level 4.3 %, border beat 4.8 %. So only the level of bdl (all arms but disc: about 3 errors) and the level of man 3 (band, period: about 2.5 errors)
are clearly more than chance. The two seeds agree within these errors, except for disc. No arm has fewer wrong words than the homepage.

**Rhythm (M).** Distance to the rhythm of Kokoro on 1,000 held-out sentences, in % against the homepage (a minus is nearer): length / pitch.
g144 -58.5/-56.7 and -58.2/-55.8 (780 kB); g96 -57.2/-55.0 and -56.9/-54.2 (417 kB); g48 -50.5/-47.7; h384 -50.8/-44.9; h192 -49.3/-43.4; h96 -47.4/-41.8; h48 -43.1/-40; g96heart (woman) -53.8/-54.2; the two `spread` arms about -45/-45.
**Against two human readers (bdl, rms) the new rhythms are farther away than the homepage** for all arms of the man: length +20 % and +11 %, pitch +13 to +16 % and +4 to +6 %. So the network learned Kokoro, not people in general.

## 3. When did it become flat? (M)
- Sound: 95 % of the whole gain was there at leg 12 (control-0, 367,000 steps, about 44 h), 12 (control-1), 11 (band), 12 and 14 (period). Then 9 to 10 more legs gave under 5 % of the gain.
  Control had 44 % of the gain after 3.6 h and 83 % after 14.6 h. One reason (R): the learning rate halves each 50,000 steps down to a floor of 5 %, reached at about 216,000 steps.
- Rhythm: nearly all of the gain was there after the first leg (3.2 to 3.5 h; the woman 0.4 h). The rule "two parts without progress" stopped the g arms.

## 4. The judges, and the faults
**Judges (M).** In the test runs judges-0 and judges-1 (frozen voice, 1,000 steps, pieces that they did not train on) the share of right answers for windows of 64 to 2,048 samples was, with chance = .50:

| rate | 64 | 128 | 256 | 512 | 1024 | 2048 |
|---|---|---|---|---|---|---|
| 1e-5 (the plan; arm disc used it) | .519 | .517 | .512 | .523 | .507 | .506 |
| 1e-4 | .675 | .659 | .624 | .587 | .539 | .531 |
| 3e-4 | .708 | .697 | .671 | .638 | .560 | .532 |
| 1e-3 | .736 | .746 | .713 | .695 | .597 | .533 |
| 3e-4, 32 channels | .739 | .733 | .710 | .665 | .605 | .545 |

Two equal sounds give .500 to .502, a known defect (echo) up to .914. So the judges can learn, with a rate 100 times larger than the one of arm disc. In the real arm disc the rate also fell to 5e-7 (R); "right" stayed at .573 to .587 on
training pieces, and the weight of the judges was fixed at about step 1,000, when they were at chance. For 78 h they pushed the voice with almost no knowledge, and the colour of man 3 became worse. The jobs were not changed after the test.
A corrected version (`sound/train.py`: rate 0.3 times that of the voice, a gate, held-out right answers) is on `wip/geckospeach-ci` (1c896b5f9). It passed a syntax check only and never ran.

**Steps that are not finite: found (M).** I ran 23,040 training crops with the weights of control-0 (`scripts/hunt.py`): 3 were not finite. In all 3 the fault starts in the glottis pulse, function `lf()` of
`natural-20261222/diff/scripts/model.py`, in one single period: the closing time `Te` was exactly 1.0 in 32-bit numbers (Rd 1.334 with return phase 0.281; 1.251 with 0.200; 1.562 with 0.440).
Then the return phase has no room, `D = 1 - sh = 0`, and 0/0 follows. The tube is finite there. Repair: `scripts/lf-not-finite.patch` (one line). With it all three crops and their gradients are finite.
The trainer drops such a step, so the damage was small. The browser has the same formula with 64-bit numbers: the same event is about a billion times less probable there (I).
Why the first legs had none, and why control had about ten times more than band and period, is not tested.
- A second fault of the same kind, found on made-up tubes only: with four closed places at once the noise part of `tract.c` overflows. `scripts/tract-overflow.patch` repairs it; on three real crops the gradient stays the same (8e-8). No real crop showed it.

**What this fault showed about man 3 (M).** His return phase is at the lower limit of its range (0.200) in the homepage voice and in every new arm. With this value `Te` is past the end of the period for 92 % of his periods (new sound: 83 %; 27 texts, 5,409 periods),
and over Rd of about 2 the pulse model has no solution: the code uses a limit value. The LF model then gives only 2 % of the energy of his pulse (new sound: under 1 %). The five learned curves give 97 % (99 %). So the "model of the folds" of man 3 is in fact a learned table of pulse shapes.
What this does to the ear is not tested. More training with the same range does not change it: after 700,000 steps it is still at the limit.

**Leg 22 of control-1 (3.11 in place of 4.07): it is not another set of sentences and the leg was not cut short (M).** The leg had 227.5 minutes and 24,560 steps, and the test sentences are the same. The last test of person slt was not a number (the fault above).
`train.py` writes it as `null`, and `result.mjs` adds it as 0: (4.563 + 4.395 + 0 + 3.474) / 4 = 3.108. The test 2,372 steps before in the same leg gives slt 3.840, and so four persons 4.068, as in leg 21. The same fault is in leg 14 of control-1 and leg 2 of band-0.
The same NaN in the header of the network file breaks `JSON.parse`, so these three legs have no clips and the page cannot read their networks. Repair: leave such a person out of the mean with a mark, and write `null` in the header.

## 5. Choice, and the safety test on fresh texts
By the rule of section 1: sound = **period-0, leg 21** (`net/sound-period-0-leg21.bin`, 339 kB, as large as today); rhythm = **g144-1, leg 6** (`net/rhythm-g144-1-leg6.json`, 780 kB; the file of today has 224 kB); woman = **g96heart, leg 3** (`net/rhythm-g96heart-1-leg3.json`, 418 kB).

**Safety test (M).** Wrong words in points of % against today (± one error of the difference). Whisper small.en / Parakeet. Today has 0.9 / 1.3 % on the 24 fresh sentences, 0.7 / 0.7 % on all 78 texts (24 fresh, 40 of the w list, t1 to t8, k1 to k6).

| | 24 fresh: small.en | 24 fresh: Parakeet | all 78: small.en | all 78: Parakeet |
|---|---|---|---|---|
| sound | -0.4 ±0.4 | -0.9 ±0.6 | -0.1 ±0.1 | -0.3 ±0.2 |
| rhythm | **+1.8 ±1.0** | +0.4 ±1.0 | **+1.8 ±0.6** | +0.6 ±0.5 |
| both | -0.4 ±0.4 | 0.0 ±1.1 | +0.8 ±0.6 | +0.3 ±0.5 |
| both-top | -0.4 ±0.4 | -0.9 ±0.6 | +1.0 ±0.6 | 0.0 ±0.4 |
| woman-rhythm against woman-today | +0.9 ±0.6 | +0.9 ±0.6 | +0.7 ±0.3 | +0.3 ±0.3 |

No click and no value that is not finite in 8 x 79 files (a made-up click was found in 20 of 20 files). The rule needs more than 1 point with BOTH recognisers, so both files stay. **But the rhythm passes only just: small.en hears it clearly worse (18 wrong words in place of 5).**
The errors are nearly all short words and one consonant: "the" heard as "a", "left" as "lift", "car" as "part". Measured reason that fits: at the rate of the page (1.3) the middle length of AH, DH and IH falls from 31 to 25 ms (woman, rate 1.0: 40 to 30 ms);
17 % of all sounds are under 30 ms (today 14 %). All wrong sentences: `words-wrong.json`; sums: `words.json`.

## 6. Together in the browser (M)
The compact engine of the homepage does not know the new rhythm network (it reads the whole sentence in both directions). `scripts/compact-engine.patch` adds it to `geckospeach.js` (30 lines) and `tools/make-compact-data.mjs`; the homepage itself is not changed.
- With the old files the patched engine gives the same as before; with both new files `tools/compact-check.mjs` finds 0 faults in 91 cases, largest difference to `src/` -135.5 dB.
- In Chromium, with the page `index.html`, a press on Speak and the sound taken at the loudspeaker: correlation with the sound of Node 0.999999 for the three texts t2, k3, f14; no error of the page (`scripts/browser.mjs`).
- Files to load: 3.40 MB in place of 2.99 MB (gzip 1.46 in place of 1.12). Text to times for 12 s of speech: 148 ms in place of 73 ms (busy machine). The work of the audio thread does not depend on the weights.
- The woman with the new rhythm was rendered in Node only, not in the browser. Safari and iPhone: not tested.

## 7. Clips
`clips/<name>/<id>.mp3`, all at -20 LUFS, 64 kb/s. Texts: t1 to t8 (the eight sentences), k1 to k6 and p1 (the texts used for Kokoro); see `scripts/texts.json`. Names: `today`, `sound`, `rhythm`, `both`, `woman-today`, `woman-rhythm`, and `sound-top`, `both-top`. Picture: `k3.png`. Numbers: `clip-numbers.json`.
What the numbers say (M, 78 texts):
- Rhythm: 29 pauses inside sentences in place of 5; the pitch moves 3.45 semitones in place of 2.84; the speech is 2.7 % longer; median pitch 91.7 Hz in place of 90.5. The woman becomes 14 Hz lower (155 in place of 169 Hz).
- Sound: 2 to 3 dB more from 1.5 to 4 kHz, and **7 to 9 dB less over 7.5 kHz**: a duller voice. This is in all arms, already after leg 1 (5 to 8 dB). The training hears recordings with 16,000 samples per second, so it cannot learn anything over 8 kHz, and it pulls the filters down there (I).
- `sound-top` and `both-top` are my addition AFTER the choice, not part of the rule: the new network with the four fixed filters of today over 7 kHz (`scripts/keep-top.py`, `net/sound-period-0-leg21-top.bin`). The high part is then within 1.5 dB of today.

## 8. Limits
Nobody listened. The recognisers do not measure quality. The error of the damage measures is not paired. The arms were compared on scores that I had seen. The full-precision weights (needed to go on with a training) exist only as GitHub artifacts,
`state-sound-*` and `state-rhythm-*`, until 14 to 18 January 2027. This machine cannot fetch them (its proxy blocks the host).

## 9. What to do with this kind of training (my inference, for the coordinator)
1. Do not start more hours of the same training. The loss was flat after about 44 hours of 80, and no arm has fewer wrong words.
2. The ear first: a blind test of today, `both`, `both-top`, `rhythm`, with the names hidden. The rhythm is the larger change. The sound alone is small, and its loss over 7.5 kHz is probably a step back.
3. Before the rhythm goes to the page: a lower limit for the length of weak vowels at rate 1.3, or a rate of about 1.2; then the two recognisers again. Teach it from people too, not from Kokoro only.
4. If the sound training goes on: (a) both repairs of section 4 and the count of NaN; (b) keep the filters over 7 kHz fixed, or use recordings with 44,100 samples per second; (c) the return phase of the pulse must have room (`Te` under 1) so that the model of the folds makes the sound again, and the learned curves get a cost;
   (d) judges only with rate 1e-3 (or 3e-4 with 32 channels) and the gate; (e) a new start of the learning rate.
5. Copy the `state-*` artifacts to a branch or a release by a workflow before 14 January 2027 if any training shall go on.
