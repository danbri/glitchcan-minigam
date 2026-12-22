# Geckopeach: the way forward (2026-12-21 and 22)

The owner asked on 2026-12-21: "go deep into this crazy speech project. Can we get it on track? The number of parameters is TINY."
Four studies answered, and a fifth agent tried to refute them. This document gives the result after that check. It is the
start point for the next session. Work that still runs is marked "running" (state: 2026-12-22, 04:20 UTC).

| study | record |
|---|---|
| Replacement test (parts of a real recording put into the engine sound, and the reverse) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md |
| Likelihood score, map of 374 knobs, one joint step | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md |
| Physics audit of the engine source | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-physics-20261221.md |
| Release and tongue repair | branch wip/geckopeach-release3 (running) |
| Tract shape with a correct fourth resonance: built, not adopted, test voice `man168` | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-geometry-20261221.md |
| Combined man setting | https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/combo-20261222 (running) |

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
3. **Repairs and re-tuning must go together.** Man, 105 sentences, loss x1000: repairs alone -13 +- 21, new timing alone -28 +- 18,
   both -95 +- 25. This is why one change at a time found nothing.
4. **The repaired man voice (GC, 11 values)**: 150 fresh sentences, one noise seed: -3.4 +- 0.6 points on four judges, all 8 cells
   better, UTMOS22 +0.070 +- 0.011. The other seeds, the ARCTIC set and the other voices are running.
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

## 4. New rule for changes

- Adopt only when the four-judge mean gain is more than 1.645 SE on unused sentences, or when a counted word fault gets better on two texts.
- UTMOS22 counts only for differences over 0.03. Report clean and telephone separately.
- No more tests of one global knob with an expected effect under 0.6 points: 150 sentences cannot see it.
- Physical values come before fitted values. Fitted values must beat them by the same rule.

## 5. State on 2026-12-22, 05:10 UTC

- GC is adopted for the man (531835abd): fresh set -3.38 +- 0.63, ARCTIC -3.20 +- 0.61. Woman, boy and girl are in test.
- comboP beat GC on lists 46-55: 12.5 to 9.3 % (-3.22 +- 0.58; clean -3.24 +- 0.58), UTMOS22 +0.105. It is the man voice now. Against the
  voice of 2026-12-21: 16.0 to 9.3 %. Record: research/combo-20261222/README.md.
- Each voice can now have its own values of all shared tables (src/voice-values.js).

## 6. Next steps, in order

1. Finish the tests of GC for the woman, boy and girl. Adopt per voice.
2. DONE: comboP against GC on Harvard lists 46-55.
3. A listening test by the owner, short and optional, before more work on naturalness.
4. Speech rate 1.1 and 1.2 on the repaired voice, four judges, two seeds.
5. A second joint round from the new voice, only with physical knobs (vowel shapes, places, consonant timing), clean speech weighted at least
   as much as telephone. Test once on lists 56-65. If the unseen judges gain less than 1 point in clean speech, this search is finished.
6. The replacement test again on the repaired engine, with a second human in every condition. It decides between a better movement
   law and a better shape model.
7. Tract shape and F4: after measurements of two more real men.

Unused Harvard lists: 56 to 72. Used: 4, 7-20 (screen), 21-35 (GC and earlier), 36-45 (joint step), 46-55 (combined setting).

## 7. Related work

`lucidleangoose/tonguegym` (another session) has a soft tongue with muscles that says /b d g/ between vowels, with sound from this engine. It can
show how the tongue body moves for /d/. It uses VoiceCore and a copy of the formant calculation: do not change these without a check.
