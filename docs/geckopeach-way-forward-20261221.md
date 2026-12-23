# Geckopeach: the way forward (2026-12-21 and 22)

> **THE PLAN IS NOW https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md (2026-12-23): a network that learns the controls through the engine, and a better voice pulse.**
> This document stays as the record of what was tested before. Older items that STOP: section 6, items 3 (the listening test there; the new plan has its own), 4 (speech rate as a knob), 5 (second joint round of the man), 6 (next steps a to d),
> 7 (tract shape and F4 as a separate step; two more shape modes come after milestone 1), 9 and 10 (rate of the woman, pooled step of four voices). Section 4 stays valid for a change of the live voices, but UTMOS22 is only a guard.
> Items that STAY OPEN because they are real faults of the live page: the man can still clip (item 5, his recommended values), and the /t/ before /r/ across words (item 12).

The owner asked on 2026-12-21: "go deep into this crazy speech project. Can we get it on track? The number of parameters is TINY."
Four studies answered, and a fifth agent tried to refute them. This document gives the result after that check. It is the
start point for the next session. Work that still runs is marked "running" (state: 2026-12-22, 13:00 UTC).

| study | record |
|---|---|
| Replacement test (parts of a real recording put into the engine sound, and the reverse) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md |
| Replacement test 2, on the live man voice: movement or shapes? (both; at the phone boundaries, under 2.5 kHz) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap2-20261222.md |
| Likelihood score, map of 374 knobs, one joint step | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md |
| Physics audit of the engine source | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-physics-20261221.md |
| Release, tongue and velum repairs: adopted in all four voices | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release3-20261221.md |
| Independent check of the repairs and of the longer tract | https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/verify-20261222/README.md |
| Own joint steps of the woman, boy and girl | branch wip/geckopeach-voices (running) |
| Tract shape with a correct fourth resonance: built, not adopted, test voice `man168` | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-geometry-20261221.md |
| Combined man setting | https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/combo-20261222 |
| Own values of the woman, boy and girl | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-voices-20261222.md |
| Reference values from seven real men: which faults are real and which are only a difference to one man | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-men-20261222.md |

## 1. Is the project on track?

Yes for clear speech. The method had stopped to work, not the engine.

- On the same 150 sentences, four judges, clean and telephone, from 2026-12-16 to 2026-12-21: man 21.7 to 17.1 %, woman 25.8 to
  19.4 % word errors. That set also decided many changes, so the numbers are optimistic.
- The old rule accepted a change with NO effect 45 % of the time, and refused a true gain of 0.3 points 27 % of the time.
- The setting was not the best nearby point: two different searches found much better ones.

## 2. What is confirmed

1. **Late releases.** The planner starts closing movements early, but not opening movements. The mouth opens 16 ms (tongue tip) and
   23 to 24 ms (tongue body) late.
2. **No tongue-body movement for /t d n s z/**, so an important cue for the place of the consonant is missing.
3. **Repairs and re-tuning must go together.** Man, 105 sentences, loss x1000: both CTC judges: repairs alone -22 +- 17, new timing
   alone -43 +- 13, both -83 +- 21. (Corrected 2026-12-22, 10:20 UTC: with one judge the halves looked like zero. Both parts help; the shares are not known. The release
   repair alone has no measurable effect: -0.4 +- 13.5 on 165 sentences. Record: docs/geckopeach-release3-20261221.md, section 5.)
4. **The repaired man voice (GC, 11 values)**: 150 fresh sentences, one noise seed: -3.4 +- 0.6 points on four judges, all 8 cells
   better, UTMOS22 +0.070 +- 0.011. ARCTIC: -3.2 +- 0.6. The other voices gain 3.7 to 7.6 points; all 64 cells are better. The independent check
   made the man again with three seeds and two judges: -3.0 +- 0.65, every seed and cell better.
5. **One joint step of 359 values** from the old voice: 100 unused sentences: -3.0 +- 0.6 points on four judges. Two thirds of the gain is in
   the telephone band; clean: -2.0 +- 0.6. The gain comes from vowel shapes and consonants. Its acoustic part makes the resonances
   too narrow, gives no words, and is left out from now on.
6. **For the words, only the spectrum below 2.5 kHz matters.**
7. The fourth resonance (F4) of the engine is wrong. This is a question of sound quality, not of words.

## 3. What was refuted or is not proven

- REFUTED: "real parts only help together, and this explains why single steps lose". A mixture of two HUMAN voices gives the same effect, so it
  comes from the mixture. The confirmed reason is point 3 above.
- REFUTED: "the band above 2.5 kHz is not worth work for naturalness". It can wait, but it adds 0.30 when the low band is right.
- NOT PROVEN: "87 % of the naturalness gap is the sound and 13 % is timing and pitch". The split depends on the order of the exchange.
- NOT PROVEN: that the joint step sounds more natural. Only UTMOS22 shows it, and the step was made to raise UTMOS22. No person has judged it.
- NOT PROVEN: that the band at 3-3.5 kHz is too weak. A second real man has the same level as the engine there.
- WRONG at first: "the tongue is too slow". Its speed is normal; the opening time was the fault.

- REFUTED: "the longer tract costs no words in the present man voice". It costs +1.96 +- 0.73 points (Moonshine and Parakeet, 80 screen sentences).
- NOT PROVEN: that the woman's gain is free of the effect of slower speech (her speech is 3.7 % longer now).

## 4. New rule for changes

- Adopt only when the four-judge mean gain is more than 1.645 SE on unused sentences, or when a counted word fault gets better on two texts.
- UTMOS22 counts only for differences over 0.03. Report clean and telephone separately.
- No more tests of one global knob with an expected effect under 0.6 points: 150 sentences cannot see it.
- The CTC loss alone is not sufficient for a change of the tract or of the vowel shapes: it missed the Moonshine fault two times. Add Moonshine and Parakeet, clean and
  telephone, to each such screen.
- Physical values come before fitted values. Fitted values must beat them by the same rule.
- **A fit to recognisers must hold the level of the hiss sounds and bursts, and the peaks, inside real limits** (`check.mjs --only hiss`). The judges and UTMOS22 do not see this fault
  (docs/geckopeach-hiss-20261222.md).

## 5. State on 2026-12-22, 06:50 UTC

- GC is adopted for the man (531835abd): fresh set -3.38 +- 0.63, ARCTIC -3.20 +- 0.61. The woman has it too
  (a80a33c1e): fresh set -5.53 +- 0.78, ARCTIC -3.70 +- 0.75. Boy (7c0cb9bd6): -7.58 +- 0.84, -5.58 +- 0.94.
  Girl (30a4aa04f): -5.93 +- 0.73, -4.60 +- 0.93.
- comboP beat GC on lists 46-55: 12.5 to 9.3 % (-3.22 +- 0.58; clean -3.24 +- 0.58), UTMOS22 +0.105. It is the man voice now. Against the
  voice of 2026-12-21: 16.0 to 9.3 %. Record: research/combo-20261222/README.md.
- Each voice can now have its own values of all shared tables (src/voice-values.js).
- Other engines on the same 100 sentences (lists 46-55), four judges, word errors in % (clean / telephone / both):

  | voice | clean | telephone | both | UTMOS22 |
  |---|---|---|---|---|
  | man voice of 2026-12-21 | 13.8 | 18.3 | 16.0 | 3.64 |
  | man voice now | 8.3 | 10.4 | 9.3 | 3.81 |
  | eSpeak NG 1.51, en-us | 11.7 | 29.3 | 20.5 | 2.30 |
  | Kokoro-82M (int8, am_michael, our phones) | 1.3 | 1.6 | 1.5 | 4.19 |

  Now against eSpeak NG: clean -3.48 +- 1.19, telephone -18.95 +- 1.66. Against Kokoro: +7.85 +- 1.06. The old voice was not better than
  eSpeak NG in clean speech (+2.03 +- 1.38). Kokoro shows that the sentences are easy for the judges: most of the remaining errors come from our voice.
  UTMOS22 was one of the targets of our fit, so it can favour our voice. Scripts: research/combo-20261222/refs.py and refs-table.py.
- The joint step of the man also helps the other voices without a fit to them (two judges, 105 sentences, on top of the repairs):
  woman -5.4 +- 1.0 points, boy -5.4 +- 0.9, girl -5.8 +- 0.9. 70 of the 105 were in the man's fit; on the others: -4.9 +- 1.7, -4.7 +- 1.3, -3.7 +- 1.7. Final test on lists 56-62 of each voice's OWN step, four judges, two seeds:
  all three PASSED and are in the page since 2026-12-22, 13:40 UTC: woman 16.3 to 11.7 % (-4.6 +- 0.8; clean -4.4 +- 0.8; UTMOS22 +0.14), boy 20.8 to 15.4 % (-5.4 +- 0.9;
  clean -4.6 +- 1.0; +0.18), girl 23.9 to 16.3 % (-7.6 +- 1.1; clean -4.7 +- 1.1; +0.15). Against the voices of 2026-12-21: woman 21.2, boy 29.2, girl 30.3 %.
  No person listened. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-voices-20261222.md
- **Fault of all four joint steps (found 2026-12-22, 14:05 UTC): hiss sounds much too loud.** /s/ against the vowel: man +3.8 dB (real man -7.2), woman +3.2 dB (real
  woman -12.5). The recognisers and UTMOS22 do not see it. So a part of the gains above can come from levels that are not physical. REPAIRED for the man, boy and girl (0.7 to 0.8 points of the gain are
  lost): docs/geckopeach-hiss-20261222.md; and for the woman on 2026-12-23: docs/geckopeach-pulse-20261222.md.

## 6a. CHANGE OF DIRECTION (2026-12-22, 21:35 UTC): naturalness first

The owner heard the live man before and after the hiss repair: "Almost indistinguishable. Both sound like 1970s tech demos ... mostly comprehensible ... but appallingly non-natural, dalek
foghorn". So the search with small knob changes against recognisers and UTMOS22 stops. The second round of the man (section 6, item 5) is stopped before its fit; its engine code and
measurements stay on the branches wip/geckopeach-round2 and wip/geckopeach-targets. The repair of real faults (items 11 and 12) is finished, but for the man's values (item 5).
New work (2026-12-22, 21:45 UTC; results in geckopeach/research/natural-20261222/, plan in docs/geckopeach-naturalness-20261222.md):
1. A training signal that hears the machine sound (real against ours).
2. A ladder from a real recording to the engine: which part makes the robot?
3. A differentiable tract, fitted with gradients to real speech: is the fault in the control or in the physics?
4. More anatomy and body state, also from lucidleangoose/, in the order of what listeners hear.
5. Then one plan for a learned controller, its data and its compute. DONE: docs/geckopeach-naturalness-20261222.md.

The independent checks refuted some claims of the records of 2026-12-22. Read them first:
geckopeach/research/swap2-20261222/independent-check.md and geckopeach/research/hiss-20261222/independent-check.md.
The most important: the vowel space of the man is inside the range of seven men (not too small); the releases of /t k g/ are too loud (not too weak), only /p/ is too weak; a mouth speed that
follows the speech rate has no measured gain at a usable rate; WORLD analysis and synthesis makes the raw engine 3.5 +- 1.2 points BETTER in words, reason not known (phase, pulse shape or f0).

## 6. Next steps, in order

1. DONE: GC in all four voices, and the own joint steps of the woman, boy and girl.
2. DONE: comboP against GC on Harvard lists 46-55.
3. A listening test by the owner, short and optional, before more work on naturalness.
4. Speech rate: screen done on the live man voice (2026-12-22, `geckopeach/research/rate-live-20261222/`). 1.1 keeps the words (+0.3 +- 0.5 points,
   UTMOS22 +0.034 +- 0.011); 1.2 loses words (+1.6 +- 0.6). Next: 1.1 as a part of the second round of the man, tested on unused sentences.
5. A second joint round from the new voice, only with physical knobs (vowel shapes, places, consonant timing), clean speech weighted at least
   as much as telephone. Test once on lists 63-72. If the unseen judges gain less than 1 point in clean speech, this search is finished.
   STARTED 2026-12-22, 20:50 UTC (branches wip/geckopeach-round2 and wip/geckopeach-targets). Findings of the independent check of the hiss repair (20:50 UTC) that this round must use:
   - The /t/ before /r/ and the /th/ before /r/ make one pulse of about 1 ms. In the man it is about +5 dB against the vowels (real men -9 to -6 dB). Possibly the click where /t/ goes into
     /b/ has the same cause (not tested). REPAIRED in the other three voices (2026-12-23). For the MAN there are knobs and recommended values; nobody has set them, because the fit of this round is stopped (section 6a).
     KNOBS FOR THE MAN (on master, neutral; found from levels, no judge score; `research/pulse-20261222/settings.json`, `man-P`). Neutral value, then recommended value:
     `CONS_KNOBS.relR` 1, 0.6 (/t/ before /r/); `CONS_KNOBS.relL` 1, 0.25 (/t d/ before /l/); `GESTURE_KNOBS.thrDeg` -1, 0.86 and `CONS_KNOBS.relTHR` 1, 0.9 (/th/ before /r/: a narrow
     gap, not a closure); `GESTURE_KNOBS.rTipWait` 0, 0.04; `SOURCE_KNOBS.returnRoom` 0, 3 (0.2 % of his periods have Te at 1 or later); `SOURCE_KNOBS.hfTop` 0, 3000 (his `hfNoise` above 8 kHz).
   - The man's vowels have 5 to 11 dB too much energy at 8 to 16 kHz. His `hfNoise` (0.0135) is one cause. The recognisers hear only up to 8 kHz.
   - Hold these inside real limits in each fit: hiss levels of all fricatives, peaks with more than one noise seed (the page uses a random seed), the vowel spectrum up to 16 kHz, and the
     closure instant of the glottal pulse (Te under 1).
6. DONE (2026-12-22): the replacement test again on the live man voice, with a second human. Result: both. The gap is at the phone boundaries under 2.5 kHz.
   CORRECTED after the independent check (2026-12-22): do NOT make "articulator speed that follows the speech rate" the next step. It has no measured gain at a usable rate (rate 1.2: -0.6 +- 0.9 points). It
   helps only at bdl's very fast rate (raw audio +2.6 +- 1.2). Do not make /t k g/ releases stronger, and do not make the vowel space larger.
   Next: (a) the replacement test at the engine's own times, with two or more base men; (b) one joint fit of movement and targets at the phone edges under 2.5 kHz, vowels first, then /l r w y/;
   (c) find out why WORLD makes the raw engine 3.5 +- 1.2 points better; (d) flaps (DX for /t d/ before a weak vowel) as a cheap test.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap2-20261222.md, section 7.
   Check: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/swap2-20261222/independent-check.md
7. Tract shape and F4: after measurements of two more real men, and then with a new joint step made in that tract.
8. DONE: output level of the pages (2026-12-22, 13:05 UTC). 40 sentences for each voice through the page's own chain (gain 1.2, limiter at -3 dB) in Chromium:
   no clipped sample in the four voices that were live then, largest output 0.99. With the own joint step of the woman: 5 clipped samples (0.1 ms) in 137 s of
   speech; boy and girl none. CORRECTED at 14:05 UTC: the woman of 13:32 UTC clips in 9 of 70 other sentences
   (20 samples, 0.42 ms in 244 s), at /ch/ and at /t/ before /r/. The hiss repair must remove this. Safari was not tested. Scripts: `geckopeach/research/verify-20261222/scripts/clip.cjs`, `peaks.mjs`.
9. The woman at a rate that gives the old total time: is a part of her gain only slower speech? (The new woman voice is 1.5 % slower than the old one and 2 %
   faster than G, so her gain against G is not from slower speech.)
10. A second step for all four voices together: one pooled design (docs/geckopeach-voices-20261222.md, section 3) from the present voices. The step of
   section 5 was small and its slopes were clear, so more gain is possible (not measured). Only lists 63-72 are unused: get more sentences first.
12. DONE (2026-12-23): the woman's glottal pulse was cut in 43 to 47 % of the voiced periods, because her fitted `returnPhase` 0.42 put the closure instant after the end of the period. Now 0 %; her vowels are
   inside the range of ten real women up to 16 kHz. With the release repair she gained 1.0 +- 0.2 points (recognisers). The release of /t d th/ into /r l/ is repaired in the woman, boy and girl. Record: docs/geckopeach-pulse-20261222.md.
   CORRECTED at 04:49 UTC on 2026-12-23 (independent check, geckopeach/research/pulse-20261222/independent-check.md): the repair works only inside a word. Across words ("did not rush") the pulse is still
   25 to 32 dB over two real speakers. Our voices release almost every final /t d/ before a consonant; the two real speakers mostly do not. The man can still clip.
   OPEN from it: the man's values (item 5); /th/ is a stop in the woman, boy and girl (the tract is shut for 60 to 100 % of the sound; repaired only before /r/); /t/ after /s/ and before /r/ is about 3 dB under real speakers
   (one gain for all contexts); the boy's and girl's breath noise above 5 kHz (no real child was measured).
11. DONE: hiss level. Man, boy and girl: 2026-12-22, docs/geckopeach-hiss-20261222.md. Woman: 2026-12-23, setting U on top of the repaired pulse (+0.67 +- 0.23 points against the repaired pulse, -0.22 +- 0.30
   against the voice before; docs/geckopeach-pulse-20261222.md, section 4). Setting R (the mean of real women) failed again (+1.27 +- 0.26), so she is at the loud end of real women.

Unused Harvard lists: 63 to 72 (reserved for the second round of the man). Used: 4, 7-20 (screen), 21-35 (GC and earlier), 36-45 (joint step), 46-55 (combined setting), 56-62 (own steps of the woman, boy and girl).

## 7. Related work

`lucidleangoose/tonguegym` (another session) has a soft tongue with muscles that says /b d g/ between vowels, with sound from this engine. It can
show how the tongue body moves for /d/. It uses VoiceCore and a copy of the formant calculation: do not change these without a check.
