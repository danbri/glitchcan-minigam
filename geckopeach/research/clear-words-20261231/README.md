# Clear words in noise, with the learned correction (started 31 December 2026, 00:20 UTC)

Branch `wip/geckospeach-clear-words`, from `wip/geckospeach-correction`, with `wip/geckospeach-correction-half` merged (first state e866d4ca0; all numbers of `sharp` come from its final form, 2b06ee1ae with 8eb2565a5). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

## Answer (31 December 2026, 04:45 UTC)
1. **The fault is not real** (M). On 80 texts, four kinds of noise, three levels and two recognisers, today's correction has 32.9 % wrong words and the man without it 32.8 %: +0.1 points, standard error 0.6. The +3.4 points of the check do not come back.
2. **Under this zero are two effects that cancel** (M, texts A). With the same mean spectrum as before, the corrected voice has 6.7 points **fewer** wrong words (error 0.9). But the correction also makes the voice duller, by about 1 dB at 1 to 2 kHz and 3 to 4 dB at 2.5 to 5 kHz, and that costs as much. Single sounds are not the reason: hisses with the old level or with the level of the teacher did not help. S SH CH are the only group that is clearly heard less (+2.2 points, error 0.6).
3. **The repair `bright` does not pass the rule.** It gives all sounds 2.2 dB more over 1 kHz. Test on 40 new texts (M):

| condition | limit | `bright` | `sharp` |
|---|---|---|---|
| wrong words at 0 dB, points against no correction | +1 or less | **-7.2 (1.2)**, passes | **-7.3 (1.2)**, passes |
| gain of UTMOS22 / NISQA that stays | 85 % or more | **103 % / 129 %**, passes | **110 % / 215 %**, passes |
| hisses at 2.5 to 7 kHz against the teacher | 1.5 dB or less | **+3.2 dB, fails** | **+2.6 dB, fails** |

   The man without a correction stands at +3.5 dB there and today's correction at +1.3 dB. On texts A `bright` was at +0.6 and `sharp` at +0.1 dB: the teacher speaks the hisses of B 3 dB weaker, our voices only 1 dB. So `bright` can sound too sharp on some texts. That is for the ear (N).
4. **`sharp`, the form with the sharper closing of the folds, needs no repair for words.** It has the same number of wrong words as `bright` (difference 0.6 points, error 0.5) and a larger gain in NISQA. Its physical part alone, without a network, takes away 4.3 points (error 0.5, texts A).

What it means (I): do not use `bright` as a repair that passed. `sharp` replaces today's correction for this question. `bright` stays in the engine as an option that is off.

| at 0 dB, texts A and B, 80 sentences | `teacher` | `now` | `today` | `bright` | `sharp` | `man9` |
|---|---|---|---|---|---|---|
| wrong words, % | 28.2 | 33.1 | 32.8 | 26.1 | 26.7 | 31.3 |
| against `now` (standard error) | -4.9 (1.6) | | -0.3 (0.8) | -7.0 (0.7) | -6.4 (0.7) | -1.9 (1.2) |
| UTMOS22 / NISQA on B | 4.261 / 3.804 | 3.944 / 3.250 | 4.103 / 3.392 | 4.108 / 3.433 | 4.119 / 3.556 | 3.900 / 3.144 |

**In the browser.** Persons `manclear` (`bright` with today's correction) and `mansharpclear` (with `sharp`; its number is 0 dB, so it is `sharp` itself). One number `bright` in each correction file; code in `correction.js`. Same cost (M: audio thread 0.21 and networks 0.13 of real time in Node). Four other persons give the same samples as before; no bad samples at speeds 0.7 and 1.5, pitches 0.7 and 1.5, and 44.1, 48 and 96 kHz (M, `scripts/same3.mjs`). The page of `scripts/page3.sh` passes in Chromium at phone size: first sound after 169 ms or less (M; in a first run, with other work on the machine, 373 ms). The page is not published.
**Likeness** to the ten readers, from text (M, limit 0.35): `bright` 0.22 / 0.30 / 0.18, `sharp` 0.23 / 0.29 / 0.18, both with 0 of 200 draws over the limit. The man without a correction is at the limit in the second model (0.35, 90 of 200 draws over it).
**Clips:** [clips/](clips/), k1 to k6 and p1, commit b46052a1c48ad87cd2266711ed1c4d6cdcc2a104.
**Learning used:** none.

### Forecasts against results
| | forecast | result |
|---|---|---|
| `teacher`, `now`, `today` at 0 dB on A | 22, 32, 34 % | 26.7, 33.9, 34.5 % |
| `today` minus `now`, A | +2.0 | +0.6 (0.9): wrong, and I had thought that the fault was real |
| largest difference in | `white` | `pink` on A, `white` on B, none clear: wrong |
| `sharp` minus `now` | +1 | -5.7 (0.9): wrong |
| `man9` minus `now`, A | 0 | -3.1 (1.6) |
| `today-c` | half of the difference | -6.7 (0.9), a new effect: wrong |
| S SH CH F TH more than the vowels | yes | S SH CH yes, F TH no |
| R1 `floor`, R2 `levels` against `today`, A | -1, -1.5 | +1.0, +0.7: wrong |
| R3 `bright` against `today`, A | -5 | -7.5 |
| `bright` minus `now`, B | -4 | -7.2 (1.2) |
| `sharp` minus `now`, B | -4.5 | -7.3 (1.2) |
| hisses of `bright` / `sharp`, B | +0.8 / within 0.5 dB | +3.2 / +2.6 dB: wrong |
| a repair passes the whole rule | 45 % | no |

### Limits
- Recognisers are not people. How well a person follows this voice in noise is not tested.
- A brighter voice wins this measure at equal loudness, because the level of a voice comes from the parts under 1 kHz. `bright` and `sharp` have fewer wrong words than the teacher on B. This does not say that they are better voices.
- The noise is set against the level from 70 Hz to 7.2 kHz, and the recognisers hear up to 8 kHz.
- `bright` was made after two repairs had failed, and `sharp` was judged beside it: two candidates in one test. The word results are 6 standard errors from the limit, so this does not change them.
- The split by level (-2 dB worse, 3 dB better for today's correction) was not planned. It is a hint.
- The controls for the colour were made on A only.
- 80 texts, one speaker of the engine, one teacher. Other speeds were not tested for words.

## 1. Question
With the learned correction ([record](../learned-correction-20261230/README.md), [check](../learned-correction-20261230/check.md)) the man perhaps gives more wrong words in loud noise, from text: 917 to 1,019 of 2,986 at 0 dB (+3.4 points, standard error 2.1; Whisper small.en, one kind of noise). Without noise there is no change.
1. Is this real?
2. Which sounds become unclear, and why?
3. Does a small physical or simple repair remove it, and does the gain in naturalness stay?

Possible reasons (I, from the check): hisses at 2.5 to 5 kHz are 3.9 dB weaker than before and 2.4 dB weaker than those of Kokoro; vowels over 1 kHz are weaker; bursts of T, K, P are weaker or smoothed; or only the loudness, against which the 0 dB is measured, changed.

## 2. Forms, all from plain text
| name | what |
|---|---|
| `teacher` | Kokoro `am_michael` with its own times (synthetic voice, Apache-2.0) |
| `now` | the plain man, no correction (`manplain`) |
| `today` | the same with the learned correction, after the repair over 7.3 kHz (`mancorrect`) |
| `sharp` | the new correction of the other job: sharper closing of the folds, less noise in voiced sounds (`correct: 'sharp'`) |
| `man9` | the man of the live page |
| `today-c`, `now-c` | controls for the loudness and the colour: `today` through one filter for each sentence that gives it the mean spectrum of `now`, and the opposite |

The engine makes the whole sound at 48 kHz through its audio thread. Each form uses the same noises of the engine (5, 6, 7, 8).

## 3. Measures
**Texts.** A: the 40 sentences of the check (16 + 24), for the diagnosis and for the choice of a repair. B: 40 new sentences, `data/texts-b.json`, written now, in no other file of `geckopeach/` or `docs/` (M). No choice uses B: one test at the end.

**Wrong words.**
- All sounds first through `ear/scripts/norm.py` (70 Hz to 7.2 kHz, silence cut, one level of the active parts, one floor). The level of the noise is set against the level of the active parts.
- Four kinds of noise from fixed files (`scripts/noise.py`, always the same samples for the same sentence): `many` = 16 streams of seven other Kokoro voices that say other texts; `white`; `pink`; `room` = the voice and a noise with the spectrum of speech, both in a room with an echo of 0.5 s.
- Levels 0 dB (two noises of the engine for each kind), -2 dB and 3 dB (one noise of the engine for each kind).
- Two recognisers of different kinds: Whisper small.en (encoder and decoder with a language model, beam 5) and Parakeet TDT 0.6B v2 (transducer).
- A sentence can have at most as many wrong words as it has words.
- Standard error: the sentences are drawn by lot 4,000 times, paired between two forms. A point = 1 % of the words.

**Which sounds.** Each wrong word against what was heard, sound by sound (dictionary of the engine). Counts for S SH CH, F TH, P T K, B D G, V DH Z, nasals, L R W Y, vowels; `today` minus `now`.

**Levels.** At 48 kHz, for each kind of sound, from the times of the sounds: 0.1 to 1, 1 to 2.5, 2.5 to 5, 5 to 7.3, 7.3 to 10, 10 to 12 (and to 14) kHz, in dB against the active level of the sentence. Bursts: the strongest 10 ms after the release. The file of the teacher ends at 12 kHz.

**Naturalness.** UTMOS22 and NISQA-TTS, mean of four noises (5 to 8), from text.

**Likeness** to the ten CMU ARCTIC readers (`woman-mouth-20261229/scripts/range.py`): 0.35 or less in all three speaker models, before clips are named for publishing.

## 4. Order and rules
1. `teacher`, `now`, `today`, `sharp`, `man9` on A. **The fault is real** if `today` has more wrong words than `now` by more than 1 point and more than 2 standard errors (mean of the noises, levels and recognisers, A; then A and B together). It is **not real** if the difference is under 1 point. Else: not certain.
2. The controls and the sounds on A. If `today-c` is as good as `now`, the reason is colour or loudness and not the detail of the sounds.
3. At most three repairs, no learning. Each works on the numbers of the correction, so it works with `today` and with `sharp`. Choice on A.
4. **Test on B, one time.** The repair is good if: wrong words at 0 dB (mean of the four noises, both recognisers) not over 1 point more than `now`; **and** at least 85 % of the gain of UTMOS22 and of NISQA from text stays, each; **and** hisses (S SH F TH) at 2.5 to 7 kHz within 1.5 dB of the teacher.
5. If yes: an option in JavaScript, finite samples, all other persons the same samples, and the page tested in Chromium. If no, or if the fault is not real: I say so plainly.

## 5. Repairs that I have in mind (the diagnosis can change them; each gets its forecast before its number)
- **R1 `floor`:** in sounds without voice the correction must not make the noise weaker (sizes of the noise under 0 become 0).
- **R2 `levels`:** a fixed number of dB for each kind of sound and band is added to the correction, so that its mean level is that of the teacher. Measured on A, one table for each correction.
- **R3 `burst`:** no correction of the noise from the release of a stop until 40 ms after it.

## 6. Forecasts (I, before any number)
| | forecast |
|---|---|
| wrong words at 0 dB on A, mean of all: `teacher`, `now`, `today` | 22 %, 32 %, 34 % |
| `today` minus `now`, all levels and both recognisers | +2.0 points (standard error 1.2): the fault is probably real, but smaller than +3.4 |
| the largest difference is in | `white` |
| `sharp` minus `now` | +1 point |
| `man9` minus `now` | 0 |
| `today-c` | half of the difference stays |
| the sounds | S SH CH F TH more than the vowels |
| R1 `floor` | -1 point against `today`; 90 % of the gain stays |
| R2 `levels` | -1.5 points; 95 % stays |
| R3 `burst` | -0.3 points |
| chance that a repair passes the whole rule on B | 45 % |

## 7. Log
- 00:28 UTC, a fault of the measure found before any count of words: the page waits 43 ms longer before the first sound when a correction is on (the audio thread waits for the numbers of the correction). A program that puts the times of the sounds on such a file reads each sound 43 ms too early. `say.mjs` now cuts the wait. I do not know if the levels of the check (hisses 3.9 dB weaker) had this shift; my own first table without the cut gave wrong values (hisses 7 dB weaker). Wrong words and opinion are not touched: `norm.py` cuts the silence.
- 00:30 UTC, **levels** (M, texts A, 40 sentences, 48 kHz, `data/levels-a.json`), dB against the teacher:

| sounds, band | `now` | `today` | `sharp` | `man9` |
|---|---|---|---|---|
| hisses S SH F TH, 2.5 to 5 kHz | +1.8 | **-1.5** | 0.0 | -6.6 |
| hisses, 2.5 to 7 kHz (the band of the rule) | +1.2 | **-1.4** | -0.1 | -6.8 |
| S only, 2.5 to 7 kHz | +1.0 | -2.2 | -0.2 | -7.0 |
| SH only, 2.5 to 7 kHz | +0.2 | -2.2 | -0.4 | -10.3 |
| bursts of P T K, 1 to 2.5 / 2.5 to 7 kHz | -1.0 / -1.4 | -2.1 / -1.5 | -0.9 / +0.2 | +2.2 / -2.6 |
| V DH Z, 2.5 to 7 kHz | -1.1 | -1.3 | -1.4 | -7.1 |
| vowels, 1 to 2.5 / 2.5 to 5 kHz | +1.0 / -0.6 | +0.2 / -0.8 | +2.1 / +2.3 | +3.7 / +0.9 |

  So today's correction makes the hisses 2.6 dB weaker than `now`, but `now` was 1.2 dB too strong. The four hisses together are already inside the 1.5 dB of the rule; S and SH alone are not. `sharp` has the level of the teacher. The vowels lose 0.8 dB at 1 to 2.5 kHz, less than the check said for its band.
- 00:55 UTC, changes before any count. (1) Whisper looks at 10 s and not at 30 s (no sentence is longer than 7 s): seven times faster on this shared machine. So its numbers are not those of the check. (2) All five forms get the cells at 0 dB; -2 and 3 dB only for `now`, `today` and the repair. (3) Two more forms for the reason, made from `today`: `voicedonly` = no correction in sounds without voice (S SH F TH CH HH P T K), `quietonly` = the correction only there.
- 01:12 UTC: the other job finished `sharp` with another network (`split2`, commit 2b06ee1ae). Merged; all sounds of `sharp` made again. `now`, `today` and `man9` give the same samples in both pages (M).
- 01:40 UTC, **first counts** (M, texts A, 40 sentences, 439 words, 16 cells with noise, two recognisers: 14,048 words for each form; wrong words in %, in brackets the standard error of the difference):

| form | all in noise | `many` | `white` | `pink` | `room` | -2 dB | 0 dB | 3 dB | without noise | Whisper | Parakeet |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `now` | 33.1 | 43.9 | 13.6 | 28.5 | 46.5 | 52.4 | 33.9 | 12.4 | 1.1 | 36.1 | 30.2 |
| `today` | 33.7 | 45.6 | 14.4 | 30.6 | 44.3 | 55.1 | 34.5 | 10.7 | 0.8 | 37.7 | 29.7 |
| difference | **+0.6 (0.9)** | +1.7 (1.5) | +0.7 (0.9) | +2.1 (1.5) | -2.2 (1.4) | +2.7 (1.8) | +0.7 (1.2) | -1.7 (0.9) | -0.3 (0.2) | +1.6 (1.3) | -0.4 (0.9) |

  By the rule of section 4 the fault of +3.4 points is **not there** on A. But one group of sounds is really worse (M; part of the sounds that was not heard, %): **S SH CH 11.0 -> 14.1 (+3.1, standard error 0.9)**; B D G +2.1 (1.0); V DH Z +1.5 (0.9); F TH +0.9 (1.2); P T K +0.4 (1.1); vowels +0.2 (0.7).
- 01:43 UTC, the repairs as programs (`scripts/repairs.mjs`; they change only the noise numbers of the correction). R1 `floor` as planned: hisses at 2.5 to 7 kHz then stand 1.8 dB OVER the teacher (M), because the correction also makes some moments louder and that stays. R2 `levels`: a table of three numbers of dB (1.6, 3.6, 6.1 kHz) for S, SH CH, F TH, P, T, K, and V DH Z ZH, made from the levels of A (`data/levels-table.json`; for `today` S +0.3, +2.6, +1.5 dB; for `sharp` nearly nothing: S -0.9, +0.3, 0). R3 `burst` is left out: P T K are not worse (+0.4, error 1.1).
  Forecasts now (I, before their numbers; 0 dB, A, against `today`): R1 -0.5 points, S SH CH as good as `now`; R2 -0.5 points, S SH CH half of the way back; both keep 90 to 100 % of the gain. With a standard error of about 1 point these differences can not be proved in the sum of all words, only in S SH CH.
- 02:48 UTC, **the reason is not the level of the hisses, and `sharp` is much clearer** (M, texts A, 8 cells at 0 dB, two recognisers, 7,024 words for each form; difference to `now` in points, standard error in brackets; UTMOS22 / NISQA with four noises):

| form | wrong words, % | against `now` | Whisper | Parakeet | UTMOS22 / NISQA |
|---|---|---|---|---|---|
| `teacher` | 26.7 | -7.1 (2.3) | -6.5 | -7.8 | 4.263 / 3.846 |
| `now` | 33.9 | | | | 3.925 / 3.253 |
| `today` | 34.5 | +0.7 (1.2) | +1.3 | 0.0 | 4.110 / 3.428 |
| `voicedonly` | 36.3 | **+2.5 (1.0)** | +2.0 | +2.9 | 4.104 / 3.415 |
| `quietonly` | 35.3 | +1.4 (0.7) | +1.9 | +1.0 | 3.919 / 3.281 |
| R2 `levels` | 35.2 | +1.3 (1.0) | +1.1 | +1.5 | being scored |
| **`sharp`** | **28.2** | **-5.7 (0.9)** | -5.6 | -5.8 | 4.111 / 3.654 |

  1. `voicedonly` has the strong hisses of `now`, and S SH CH are still worse (9.0 -> 12.9 at 0 dB, error 1.1), V DH Z too (+4.0, error 1.2). R2 gives the hisses the level of the teacher and helps nothing. So my forecasts for the repairs were wrong, and the reason that the check inferred is wrong too.
  2. All of the gain in opinion comes from the sounds with voice (`voicedonly` keeps it, `quietonly` has none).
  3. `sharp` takes away six of the seven points between `now` and the teacher. The third repair is therefore `sharp` itself: the sharper closing of the folds, with its own correction. This choice comes from A; B is untouched.
  4. Two questions for the reason, before their numbers. (a) `sharp` has 1 to 2 dB more over 1 kHz in the vowels than `now` (table of 00:30). Is it only this colour? Controls `now-s` = `now` with the mean spectrum of `sharp`, `sharp-c` = `sharp` with that of `now`, one still filter for each sentence. (b) `close` = `now` with only the sharp closing of the folds and no network: is the physical part enough? Forecasts (I): `now-s` -2 points, `sharp-c` -3.5, `close` -3.
- 02:55 UTC, **decision before the test on B:** the repair is `sharp` (commit 2b06ee1ae, nothing changed by me). R1 and R2 are not tested on B, because they gave nothing on A. The test: `now`, `today`, `sharp` with all 17 cells, `teacher` and `man9` with the cells at 0 dB; UTMOS22 and NISQA for all; levels at 48 kHz. The gain that must stay is the gain of `today`. Forecast (I): `sharp` minus `now` -4.5 points at 0 dB; `today` minus `now` +0.5; UTMOS22 of `sharp` 1.0 times and NISQA 2 times the gain of `today`; hisses inside 0.5 dB.
- 03:03 UTC, **the reason is found: the colour, not single sounds** (M, texts A, 8 cells at 0 dB, two recognisers):

| form | wrong words, % | against `now` | Whisper | Parakeet |
|---|---|---|---|---|
| `today` | 34.5 | +0.7 (1.2) | +1.3 | 0.0 |
| **`today-c`** = `today` with the mean spectrum of `now` (one still filter for each sentence) | **27.2** | **-6.7 (0.9)** | -6.8 | -6.5 |
| `now-c` = `now` with the mean spectrum of `today` | 40.4 | +6.5 (1.0) | +6.2 | +6.8 |

  So the learned correction does two things that cancel: with the same colour its words are 7 points **clearer**, and its colour is duller and costs 7 points. The mean spectrum (M, `scripts/spectrum.py`, equal level of the active parts): `today` has 1.7 to 2.3 dB less than the teacher at 1 to 2.5 kHz and 1.3 to 3.2 dB less at 2.5 to 7 kHz (`now` 0.4 to 1.4 dB less, and about equal over 2.5 kHz; `sharp` within 1.2 dB in all bands from 1 to 7 kHz). 1 dB of noise is worth 8 points here (52.4 % at -2 dB, 12.4 % at 3 dB), so 1 or 2 dB of colour are much. The level of a voice comes from the parts under 1 kHz; so "0 dB" gives a dull voice less over 1 kHz, where the words are.
  My table of single sounds (00:30) did not show this: it is a mean of dB, and each weak moment counts as much as a strong one.
- 03:04 UTC, **R3 is now `bright`** in place of `burst`: one number. The sizes of the pulses and of the noise over 1 kHz get the same dB in all sounds (0 at 700 Hz, all from 1,300 Hz to 7.3 kHz, back to 0 at 9.5 kHz), so that the mean at 1 to 7 kHz is that of the teacher. From A: `today` **+2.2 dB**, `sharp` **0 dB** (it is right already). `sharp` itself is not my repair; it is measured as the other form. R1 and R2 stay rejected; R2 leaves the engine again.
  Forecast (I, before its number), A: -5 points against `today`; 95 % of the gain of UTMOS22 and 95 % of NISQA stay; hisses 0.8 dB over the teacher. On B: `bright` minus `now` -4 points.
- 03:10 UTC, two corrections of this log. (1) The times of the last five entries were estimates that were up to 26 minutes ahead of the clock; they are now the times of the commits. (2) **The plan for B of 02:55 changes, before any score or count on B was read** (only the likeness to the ten readers was measured on sounds of B: `sharp` 0.23 / 0.29 / 0.18). The repair that the rule judges is **`bright`** (R3, on `today`). `sharp` is judged by the same rule beside it, as the other form. These are two candidates and one test, so a pass near the limit is weak. `bright` was chosen from A alone.
- 03:14 UTC, **the third condition of the rule fails on B** (M, 40 new texts, 48 kHz, hisses S SH F TH at 2.5 to 7 kHz against the teacher; limit 1.5 dB): `now` +3.5, `today` +1.3, **`bright` +3.2**, `sharp` +2.6, `man9` -3.9 dB. On A it was +1.2, -1.4, +0.6, +0.1, -6.7. Written before any word count on B was read. The limit and the 2.2 dB are not changed after this. Next: a check of the measure itself, the same on A and B.
- 03:15 UTC, the measure of the hisses is right: teacher, `now` and `today` all have the most at a shift of 0 ms, on A and on B (`scripts/shift.py`). With another reference for the loudness (the stronger half of all 10 ms parts) the numbers on B are `now` +2.4, `today` +0.2, `bright` +2.0, `sharp` +1.5 (standard error by sentence 0.4 each). So `bright` fails with both references; `sharp` is at the limit with the second one. The teacher speaks the hisses of B about 3 dB weaker than those of A; our voices follow this only by 1 dB. A number of dB fitted on 40 texts is therefore good to about 2 dB on other texts.
- 03:24 UTC, **the two questions of 02:48** (M, texts A, 8 cells at 0 dB, two recognisers, points against `now`):

| form | wrong words, % | against `now` | forecast |
|---|---|---|---|
| `close` = only the sharp closing of the folds, no network | 29.5 | **-4.3 (0.5)** | -3 |
| `now-s` = `now` with the mean spectrum of `sharp` | 31.2 | -2.7 (0.6) | -2 |
| `sharp-c` = `sharp` with the mean spectrum of `now` | 30.2 | -3.7 (0.9) | -3.5 |
| `sharp` | 28.2 | -5.7 (0.9) | |

  The gain of `sharp` is about half colour and half something else (with the same colour 3.7 points stay). The sharp closing alone, which is physical and has no network, gives 4.3 of the 5.7 points.
- 04:03 UTC, **is it real? No.** (M; `today` minus `now` in points of wrong words, standard error by sentence; 16 cells with noise, two recognisers)

| texts | all in noise | `many` | `white` | `pink` | `room` | -2 dB | 0 dB | 3 dB | without noise | Whisper | Parakeet |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A, 40 | +0.6 (0.9) | +1.7 | +0.7 | +2.1 | -2.2 | +2.7 (1.8) | +0.7 (1.2) | -1.7 (0.9) | -0.3 | +1.6 | -0.4 |
| B, 40 new | -0.4 (0.8) | 0.0 | +0.8 | -0.7 | -1.7 | +2.9 (1.4) | -1.5 (1.0) | -1.5 (0.9) | 0.0 | +0.2 | -1.0 |
| **A and B, 80** | **+0.1 (0.6)** | +0.9 (1.0) | +0.8 (0.7) | +0.8 (1.0) | -2.0 (1.0) | +2.8 (1.1) | **-0.3 (0.8)** | -1.6 (0.6) | -0.2 (0.1) | +0.9 (0.8) | -0.7 (0.6) |

  By the rule of section 4 the fault is not real. What is left: in the loudest noise (-2 dB) `today` has 2.8 points more wrong words on both groups of texts, and at 3 dB 1.6 points fewer. This split was not planned, so it is a hint only. S SH CH stay the only group that is clearly worse (11.1 -> 13.3 % not heard, +2.2, error 0.6), then V DH Z (+1.3, error 0.6); F TH, P T K and the vowels are not worse.
- 04:28 UTC, R3 and the last forms on A (M, 8 cells at 0 dB, two recognisers; against `now`): **`bright` 27.0 %, -6.9 (0.9)**, better in all four noises and with both recognisers; R1 `floor` 35.5 %, +1.7 (1.0); `man9` 30.8 %, -3.1 (1.6). UTMOS22 / NISQA of `bright` on A: 4.110 / 3.464 (`today` 4.110 / 3.428), so all of the gain stays.
- 04:44 UTC, **the test on B** (M, 40 new texts, 384 words, 17 cells, two recognisers; against `now`): `bright` -6.2 (0.9) in all noise, -7.2 (1.2) at 0 dB, -5.9 at -2 dB, -4.5 at 3 dB, 0 without noise; Whisper -5.0, Parakeet -7.4; `sharp` -5.9 (0.9), -7.3 (1.2), -5.6, -3.3, 0; -4.2, -7.6. Against `today`, `bright` hears every group of sounds better, by 3.2 (S SH CH) to 5.6 points (L R W Y). `teacher` -2.3 (2.1) and `man9` -0.5 (1.7), 8 cells. Gain of opinion of `bright` against that of `today`: UTMOS22 1.03 (95 %: 1.01 to 1.05), NISQA 1.29 (1.16 to 1.49). Hisses +3.2 dB: **the rule is not passed.**

**Clips taken away (31 December):** the seven clips `*-no-correction.mp3`. The man without a correction has a likeness of 0.36 to one of the ten ARCTIC readers in one of three models, over our limit of 0.35 (found by the check). They stay in the history of this branch.
