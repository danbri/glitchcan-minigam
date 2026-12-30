# Repair of the fine form with physics, no training (started 30 December 2026, 11:20 UTC)

Branch `wip/geckospeach-fine-physics`, from `wip/geckospeach-fine`. The diagnosis is in [README.md](README.md). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 5 were written and pushed before any number of this work.

## 1. What the records say about a repair by rule (R)
- `README.md`: the irregular part belongs to its pulse. Changes of the correct size but by chance cost as much as our whole source.
- `../where-lost-20261230/README.md`, sections 16, 17 and 22: the lost form changes with the pulses **and follows the speech**. Changes of the harmonics by chance make UTMOS22 fall by up to 1.3. `folds8` (changes by chance) costs 0.15 in UTMOS22. That record says: a rule cannot repair it.
- So chance alone is the wrong start. The first part of this repair has **no chance**: it is a coupling that the engine does not have, and its effect depends on the pitch, the vowel and the loudness of each moment.

## 2. The parts of the repair (option `fine` of a person, off by default)
**A. The gap between the folds is a door between two tubes (no chance).** Today the folds send 90 % of each wave back, always. In a person the folds are open for about half of each period; then the wave of the mouth goes through the gap into the windpipe. The model (I, usual acoustics; numbers from the books, not from a fit):
- Tube of the mouth over the folds: resistance Zt = 40 / (area of the first slice, cm2). Windpipe: 2.5 cm2, so Zs = 16; length L about 14 cm to 18 cm, its lower end sends back a part of the wave with the opposite sign. Gap with the area a (cm2): Rg = 4.3 / a (density of air x speed of the jet at 8 cm of water).
- The part of the flow that the wave takes away: h(t) = 2 Zt / (Zt + Zs + Rg). It is 0 when the folds are closed.
- The tube carries the change of the pressure. So the wave that is taken away is the change of h x (sum of the wave), not h x (wave). It has one more term: when the gap shuts, the pressure of that moment gives an extra kick. This kick depends on the place of the resonance in the period. So each pulse gets another strength and form when the pitch or the vowel moves, without chance.
- Result to expect: resonances that lose their energy while the folds are open, weak resonances of the windpipe, and changes that follow the speech.
**B. The breath follows the gap.** Today it has a measured mean form (strongest at the closing) that is the same in each period. New: its strength follows the size of the gap of this period, and a part of it is in the open part of the period.
**C. Small linked changes from pulse to pulse, with chance from the text.** One chance for the tension (period), one for the gap (how far the folds close). A pulse with a larger gap is weaker, has a softer closing (slacker, less corner) and more breath. The size of the changes follows the loudness as in 72 readers: factor 8 to 9 from the loud to the weak voice, more at the start and at the end.
**D. A softer closing in weak voice** comes from the gap in C and A.

## 3. How I choose
**Texts for the choice:** the 24 sentences `choice` of `../where-lost-20261230/data/texts.json` (not used for a test of a source by rule before, but used for choices). For the number of wrong words: the lists of `men-clear` that are used up.
**Persons:** `man8` and `woman8` first, then `lower8`, `higher8`, with own numbers. `folds8` stays as the repaired folds of today, for comparison.
**Rules for the choice:**
1. Part A first, without chance: gap 0 (today), small, usual, large; windpipe on or off. Then B, then C on top.
2. A step is kept if NISQA or the near frame gets better by 2 standard errors, and UTMOS22 is not worse by more than 0.05.
3. For C this rule can fail (the record says so). Then I keep the smallest C that brings the peak of the cepstrum into the range of real readers and the change of the period into the range, and I say what it costs. The owner gets clips with and without C, because the owner's word "robotic" can be exactly this and the measures do not see a buzz well (NISQA nearly misses it, R).
4. No number of the test before the freeze.

## 4. Limits for the test (one time, 40 new sentences, all four persons, "now" against "new")
| measure | limit |
|---|---|
| NISQA-TTS; UTMOS22; near frame | told; not worse than now by 2 standard errors, UTMOS22 not by more than 0.05 |
| peak of the cepstrum | inside 10 to 90 % of real readers of that sex |
| depth between the harmonics, 4 bands | inside 10 to 90 % of real readers, or nearer than now |
| noise by band in the vowels (no new hiss) | not over the 90 % reader; not more than 1.5 dB over now, over 3.5 kHz |
| change of the period by loudness (`real.py`) | inside the range in 4 of 5 steps |
| hoarseness: share of frames that are more irregular than usual, broken voice | not more than the 90 % reader |
| words, Parakeet and small.en | not more wrong words by over 1 % clear and 2 % in noise |
| likeness to readers | not nearer to one reader than people are to each other (median of the nearest other) |
| clicks; largest sample | none; under 1.0 |
| audio thread | at most 25 % more than now |
| all other persons | equal samples (sha256) |

## 5. Forecasts (I, before any number)
| step | man | woman |
|---|---|---|
| A: NISQA; UTMOS22 | +0.10; 0.00 | +0.05; 0.00 |
| A: peak of the cepstrum | -0.5 dB | -0.5 dB |
| B | under 0.03 | under 0.03 |
| C: NISQA; UTMOS22 | 0.00; -0.08 | 0.00; -0.03 (she has rough folds already) |
| C: peak of the cepstrum | -2.5 dB | -1 dB |
| cost of the audio thread | +8 % | +8 % |
The largest risk: A makes the first resonance weak, so the voice gets thin or the words less clear. The mouth network learned its movements with the constant 90 %.

## 6. Log
- 11:20 to 11:35 UTC, part A (24 choice sentences, `man8`; first trials of 6 sentences for the level of the bands, M). Three faults of my first formulas, found with the level of the bands before any score: (1) the learned pulse already is the flow with the load of the mouth. With the pulse inside the coupling the resonances lost 4 to 10 dB; without it the lowest 60 to 300 Hz came back too strong. The coupling now works only over 300 Hz. (2) A filter for the high part with a delay made the tube unstable. The mass of the air in the gap does it without a delay. (3) The quick shutting of the gap makes a wide kick, and the learned filter of the microphone of this man has a hump of 21 dB at 6.75 kHz: the band 5.5 to 7.5 kHz rose by 12 to 20 dB. The filter `source` of the man is now also in the coupling.
- **Part A fails (M).** Change against `man8`, in brackets standard errors:

| form | NISQA | UTMOS22 | near frame | peak of the cepstrum |
|---|---|---|---|---|
| gap 0.03 cm2 | -0.06 (3) | -0.20 (14) | +0.4 (1) | -0.29 |
| gap 0.08 | -0.04 (2) | -0.51 (20) | +2.5 (5) | -0.25 |
| gap 0.08 and windpipe of 15 cm | -0.02 (1) | -0.54 (19) | +2.8 (5) | -0.28 |
| gap 0.20 and windpipe | -0.03 (1) | -0.89 (21) | +5.2 (7) | -0.22 |
| only a weaker echo at the folds while they are open, 0.9 -> 0.8 | -0.02 (4) | -0.01 (9) | -0.1 | +0.10 |
| the same, 0.9 -> 0.6 | -0.04 (3) | -0.04 (10) | -0.1 | +0.22 |

  My forecast (+0.10) was wrong. The mouth network learned its movements with a constant echo of 0.9, so its bandwidths already hold the mean loss (I). The coupling moves the first resonance and makes it stronger (+1 to +4 dB at 300 to 800 Hz). By rule 2 part A is not kept. A network that is trained with the coupling can give another result (N).
- 11:35 to 11:55 UTC, parts B, C, D (24 choice sentences, M). Change against `man8`; standard errors in brackets.

| form | NISQA | UTMOS22 | peak of the cepstrum, dB (`man8` 24.0) |
|---|---|---|---|
| `folds8`, today | -0.07 (2) | -0.14 (9) | -2.25 |
| only `full: 400` of `folds8` (the breath follows the folds also in weak voice), no changes | +0.02 (2) | **-0.07 (8)**, near frame +1.4 (6) | **+0.32** |
| changes with the loudness law of the readers | 0.00 | -0.11 (12) | -1.54 |
| the same, linked with the gap (C and D) | +0.06 (4) | -0.14 (7) | -1.63 |
| **C and D without `full: 400`** (`mW`) | **+0.05 (3)** | -0.10 (6) | -1.93 |
| and the breath of each pulse follows the gap (factor 1.5), B | -0.11 (2) | **-0.32 (12)** | -2.57 |
| the same with factor 0.5 | +0.04 (2) | -0.11 (7) | -2.06 |
| `mW`, a part of the breath in the open phase, B | +0.05 (2) | -0.09 (6) | -1.90 |
| `mW`, 3 to 4 dB more breath in all voiced sounds | +0.02 (1) | -0.10 (6) | -2.23 |
| `mW`, two times larger changes of the gap | -0.02 (1) | -0.28 (12) | -2.16 |
| sharper closing, 4 and 8 dB | 0.00; -0.02 | -0.02; -0.06 | +0.63; +1.15 |

  The numbers of `real.py` by loudness for `mW` are now all inside the range of real men (`man8` was outside in nearly all rows): period 0.94 1.48 2.72 2.93 3.91 %, strength 0.22 0.34 0.75 1.10 1.61 dB, N under 0.8 kHz -20.7 -19.3 -15.9 -13.8 -12.0 dB. The period changes too much in the loud voice and too little in the weak voice, so the next forms have a steeper law.
- **Real readers on the same program** (`judge.py`, 38 men and 40 women, 4 sentences each, 10, 50 and 90 %, M): peak of the cepstrum men 17.1, 18.7, 20.8; women 18.0, 20.6, 22.3 dB. Depth between the harmonics at 0.1 to 1, 1 to 2, 2 to 4 kHz: men 18.8 to 23.5, 5.3 to 9.9, 2.2 to 6.2 dB; women 23.7 to 28.4, 10.5 to 17.5, 5.4 to 13.3. `man8`: 24.0; 26.1, 12.4, 4.7. The readers have noise and echo of rooms, which make these values lower; bdl in a quiet room has 20.7. So the limit is strict for us.
- The woman (M): 7 dB less breath over 4.5 kHz (`air`) is a small gain in both, +0.03 (2) and +0.02 (4), and she comes nearer to the readers there. Her `full: 400` must stay: without it -0.04 in UTMOS22, because her pulses are weaker in the network.
- **12:00 UTC, first clips** in `clips-physics/first/` (32 mp3 files: 6 short texts and 2 paragraphs; man and woman, `now` = people-live-8, `new` = first choice: C, D and a part of B, no A). Not the final form. The numbers of the forms: `scripts/physics/` and the table above (`mW` with a part of the breath in the open phase; woman: C with half the size, D, and 7 dB less breath over 4.5 kHz). No person has listened before this commit.
- 12:00 to 12:17 UTC, second round (24 choice sentences, M; change against the person of today; standard errors in brackets):

| form | NISQA | UTMOS22 | peak of the cepstrum, dB |
|---|---|---|---|
| man, law steeper, chance of the softness of each pulse on (0.25), 4 to 6 dB more breath | -0.03 (1) | -0.10 (7) | 21.6 (-2.4) |
| **the same without this chance of the softness** | -0.02 | **-0.04 (3)** | 21.7 (-2.3) |
| 8 to 10 dB more breath | -0.06 (2) | -0.07 (4) | 21.3 (-2.7) |
| **man, chosen: period 0.5** | +0.01 (0) | -0.05 (3) | 21.6 (-2.4) |
| **woman, chosen** | -0.02 (1) | +0.03 (2) | 21.4 (-0.8) |
| **lower man, chosen** | 0.00 | -0.04 (4) | 21.0 (-1.5) |
| **higher man, chosen** | -0.08 (3) | -0.05 (3) | 23.0 (-2.7) |

  So the chance of the form (softness) costs more than half of the UTMOS22 loss and brings nothing. The changes of the period and the strength, linked to the loudness, cost little. A softer closing that follows the loudness stays: it has no chance.
- **What stays and what goes.** Kept: C without the chance of the form, D as a rule (softer closing for each dB of weaker voice), a part of B (40 % and 20 % of the breath in the open part of the period, 3 to 6 dB more breath in loud voice), less breath over 4.5 kHz for the woman. Not kept: A (coupling, windpipe), breath that follows each single pulse, sharper closing. Their code is only in the commits a0572ccc0 and before.
- **The goal for the cepstrum is not reached for three persons in the choice** (limit for men 20.8; man 21.6, lower 21.0, higher 23.0). More breath and more chance bring 0.3 to 0.5 dB more and cost opinion. I stop there: rule 3 asks for the smallest step into the range, but the step that is necessary costs over 0.1 in UTMOS22 and the measures say it gets worse, not better.
- **12:20 UTC, FROZEN: `scripts/physics/new.json`** (`woman8fine`, `man8fine`, `lower8fine`, `higher8fine`). The test texts are `scripts/physics/test-texts.json` (40 sentences, written before the choice was ready; no five equal words in a row with an older list, except short common phrases). No number of the test exists at this moment.
- **12:25 UTC, clips of the frozen forms** in `clips-physics/new/` (48 files: 8 texts; woman, man and lower man; `now` and `new`), before any number of the test.
- 12:23 to 12:40 UTC (M): **other persons do not change.** sha256 of the samples, old engine (origin/wip/geckospeach-fine) against this branch, 48 and 44.1 kHz, three texts, four settings each of folds, speed and pitch: the five persons of people-live-8 are the same in 120 of 120 (`same.mjs`), nine older persons in 216 of 216 (`men-clear-20261230/scripts/same.mjs`).
- **Page** (M, Chromium at 390 px, `page-check.mjs`, all passed): `node scripts/physics/page.mjs <people-live-8> <new folder>` makes a copy of the page with the four new persons beside the persons of today; with `<people-live-9>` as a third folder it makes the same for the newer page (the engine of that page and the changes here go together without a conflict). First sound after 60 to 75 ms, no errors, the page is not wider than the screen. Not tested: a real phone, Safari.
- 12:46 UTC, **test, first result: words, Parakeet, 40 new sentences, wrong words in %** (M; in brackets new minus now, and the range of 90 % when the sentences are drawn again):

| person | clear | noise 5 dB | noise 0 dB | noise -5 dB |
|---|---|---|---|---|
| woman now | 1.1 | 1.7 | 7.3 | 58.0 |
| woman new | 1.1 (0.0) | 2.2 (+0.6) | 9.5 (+2.2; -0.3 to +5.1) | 60.5 (+2.5; -3.6 to +8.2) |
| man now | 1.4 | 3.1 | 9.0 | 69.7 |
| man new | 0.8 (-0.6) | 3.1 (0.0) | **12.9 (+3.9; +0.8 to +7.2)** | 70.9 (+1.1; -4.4 to +6.4) |
| lower man now | 1.7 | 4.5 | 16.0 | 77.0 |
| lower man new | 1.7 (0.0) | 3.4 (-1.1) | 18.8 (+2.8; -1.7 to +7.2) | 79.0 (+2.0; -3.0 to +6.9) |
| higher man now | 1.7 | 2.2 | 12.0 | 66.7 |
| higher man new | 1.7 (0.0) | 2.8 (+0.6) | 10.6 (-1.4) | 65.0 (-1.7) |

  Clear: inside the limit for all. **In noise at 0 dB the limit of 2 % is not kept for the woman, the man and the lower man**; only for the man is the difference more than chance. Means of the three noises: +1.8, +1.7, +1.2, -0.8.

## 7. Test (12:20 to 13:20 UTC, one time, 40 new sentences, forms frozen at 0b5094923; M)
New minus now; in brackets the number of standard errors (pairs of the same sentence).

| measure | woman | man | lower man | higher man | `folds8` minus `man8` |
|---|---|---|---|---|---|
| NISQA-TTS | 3.63 -> 3.68, +0.05 (1.6) | 3.17 -> 3.16, -0.01 (0.6) | 3.17 -> 3.15, -0.02 (1.1) | 3.03 -> 3.03, 0.00 | -0.03 (1.1) |
| UTMOS22 | 4.13 -> 4.11, -0.02 (1.0) | 3.89 -> 3.85, -0.04 (3.6) | 3.70 -> 3.69, -0.01 (1.0) | 3.67 -> 3.62, -0.05 (4.2) | **-0.13 (10.7)** |
| near frame (lower is nearer) | -0.7 (1.9) | -0.4 (1.2) | **+0.9 (2.2)** | -0.3 (0.6) | +0.9 (2.4) |
| peak of the cepstrum, dB | 22.7 -> 21.9 | 24.0 -> 21.6 | 22.5 -> 21.0 | 25.6 -> 23.2 | 24.0 -> 21.6 |
| the same, 10 to 90 % of real readers | 18.0 to 22.3: **inside** | 17.1 to 20.8: outside | outside by 0.2 | outside | outside |
| depth between the harmonics, dB: 0.1 to 1; 1 to 2; 2 to 4 kHz | 25.8; 15.4; 9.8: inside | 23.3; 8.7; 2.5: inside (now 26.8; 13.3; 4.3) | 19.5; 6.1; 2.5: inside | 23.8; 11.0; 5.1: near (now 27.1; 15.9; 8.3) | |
| change of the period: steps of loudness inside the readers' range | 5 of 5 (now 5) | 4 of 5 (now **0**) | 5 of 5 (now **0**) | 5 of 5 (now **0**) | |
| level in the vowels, dB: 3.5 to 5.5; 5.5 to 7.5; 7.5 to 11 kHz | -1.2; -2.6; -0.6 | +0.9; -0.5; -0.6 | +0.8; -0.4; -0.6 | +0.2; -0.4; -0.6 | |
| hoarse frames, % (`hoarse.py`; 90 % reader: men 57, women 37) | 13.7 -> 13.9 | 13.8 -> 15.3 | 13.5 -> 14.1 | 17.4 -> 20.1 | 20.3 |
| harmonics to noise, dB (middle reader: men 7.5, women 11.0) | 13.7 -> 13.3 | 10.7 -> 9.8 | 10.1 -> 9.6 | 10.3 -> 9.4 | 8.8 |
| clicks; largest sample | 0; 0.60 | 0; 0.77 | 0 (now 1); 0.81 | 0; 0.76 | |
| audio thread, least of 6 runs in turn | +3 % | +1 % | -3 % | +3 % | |
| wrong words, Parakeet: clear; 0 dB | 0.0; **+2.2** | -0.6; **+3.9** | 0.0; **+2.8** | 0.0; -1.4 | |

**Correction by the independent check (README.md, section 11):** the row "change of the period" above and `data/physics/loud.txt` come from only 5 of the 40 sentences, because `real.py` cut the names of the `.wav` files. On 24 other sentences with the repaired program the man and the woman are inside the range in 5 of 5 steps (M). The lower and the higher man are not measured again. The loss of words of the man in noise (+3.9 %) did not come back (-0.4 % and -1.6 %).

Against the limits of section 4:
- **Kept (M):** NISQA; UTMOS22 (loss not over 0.05); no new hiss (at most +0.9 dB over 3.5 kHz, limit 1.5); period; hoarseness; words clear (Parakeet); clicks; largest sample; cost; pieces of 3, 10 and 37 steps give equal samples; other persons equal.
- **Not kept (M):** peak of the cepstrum of the three men; near frame of the lower man (2.2 standard errors, limit 2); wrong words in noise at 0 dB with Parakeet of the woman, the man and the lower man (small.en: only the lower man, see below); likeness of the woman, who was over this limit before too. The harmonics to noise of the new voices are still higher than the middle reader, so the new voices are not hoarse by this measure.
- **Against my forecasts:** part C was near (man NISQA 0.00 and UTMOS22 -0.08 expected, -0.01 and -0.04 measured; cepstrum -2.5 and -2.4 dB). Part A was wrong (+0.10 expected, a loss measured). The cost was smaller than expected.
- **What it says:** our folds are now as irregular as real readers at each loudness, and this costs a third of what `folds8` cost in UTMOS22. **But no measure of quality gets better by more than chance.** So this does not repair the loss that the diagnosis found (NISQA 0.55 for the man). It is a repair of one measured fault (too regular). Whether it takes away the "buzz" is a question for the ear only.

**small.en** (the second judge of words; wrong words in %, new minus now, range of 90 %):

| person | clear | noise 0 dB |
|---|---|---|
| woman | 1.1 -> 1.4 (+0.3) | 7.8 -> 8.4 (+0.6; -1.7 to +2.9) |
| man | 1.4 -> 1.4 | 13.4 -> 12.0 (-1.4; -3.9 to +1.1) |
| lower man | 1.4 -> 1.4 | **16.8 -> 24.9 (+8.1; +3.3 to +13.4)** |
| higher man | 1.4 -> 1.7 (+0.3) | 14.6 -> 15.4 (+0.8; -2.6 to +4.2) |

- **The lower man is clearly worse in noise** (both judges: +2.8 and +8.1). His form is not good enough to replace `lower8`. The loss of the man in Parakeet (+3.9) does not come back with small.en (-1.4), so it is not proved.
- Possible cause for the lower man (I, not tested): his pulses are far apart, so changes of the period and more breath fill the gaps between his weak harmonics first. A next form for him: a smaller `period` (0.35) and no `rough.breath`, chosen on other sentences and tested on new ones. I did not change the form after the test.
- **Likeness (M, 78 readers, three recognisers):** nearest reader for the woman 0.49, 0.49, 0.44 (now 0.46, 0.49, 0.43); men 0.28 to 0.37 (now 0.26 to 0.38). Real readers to their nearest other: middle 0.44, 0.41, 0.43; 95 % 0.56, 0.52, 0.53. So the men are under the limit. The woman is over the middle reader, now and before, and under the 95 % reader. New and now are the same person to the recognisers (0.97 to 0.99).

## 8. Open
- No person has listened. First question for the ear: man and woman, `now` against `new` in `clips-physics/new/`: is there less buzz, or only more roughness?
- The peak of the cepstrum of the three men is still over the 90 % reader. The rooms and the noise of LibriTTS make the readers' value lower (I), so I do not know if this rest is a fault.
- Part A (coupling with the windpipe) can only be judged with networks that learn with it (N).
- The physics gives irregular folds, but it does not give the form that belongs to each pulse and each sound. The larger part of the loss from the diagnosis stays.
- What the test did not cover: words only in whole sentences (no single words), noise with the spectrum of speech only; near frame against the reference of `../where-lost-20261230/`; the page only in Chromium.
