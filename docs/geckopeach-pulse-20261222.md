# Geckopeach: glottal pulse of the woman, and /t d th/ before /r l/ (2026-12-22)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/
Data, scripts, scores, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/pulse-20261222
The independent check that found the faults: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/hiss-20261222/independent-check.md

## 1. Result

@@RESULT@@

## 2. The cut pulse (woman)

**Cause.** The LF pulse has one closure instant (Te) in each period. After Te there is a return phase of length Ta. A short return phase (`returnPhase` 0.42) together with a high Rd (median
1.5) puts Te after the end of the period. So the pulse does not close: it jumps from about -0.94 to 0. On 20 sentences this was 43 % of her voiced periods.

**Repair.** `SOURCE_KNOBS.returnRoom` = 3 (`lfShape()` in `src/tract-core.js`): the return phase becomes just so long that three of its time constants are between Te and the end of the
period. Then the flow is 95 % back at zero. The condition moves Te and Ta together, without a step. Over all Rd (0.3 to 2.7) and `returnPhase` (0.05 to 1.6): no Te at 1 or later. A pulse that
already has this room does not change.

- The live value is 3 for the woman, boy and girl. The boy and the girl are sample-identical with it (13 texts, three seeds; they always had the room). It protects them in later fits.
- The man is not changed (0). 0.2 % of his periods are cut (12 of 5841).
- `lucidleangoose/tonguegym` does not change: the default is 0. Its pulse is cut too when its Rd is over 1.7 (inferred from the formula, not measured there).

**Vowel spectrum** (24 sentences; median over the vowels, dB re 50 to 1000 Hz of the same vowel). Real: ten women with US accents (VCTK, microphone 2, up to 45 sentences each).

| | 1-2 kHz | 2-3.5 | 3.5-5 | 5-6.5 | 6.5-8 | 8-10 | 10-12 | 12-16 | H1-H2, dB | HNR, dB | HNR 2-5 kHz, dB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ten women, lowest | -20.2 | -26.6 | -39.9 | -57.3 | -60.6 | -60.3 | -60.3 | -62.3 | -2.3 | 13.4 | 5.1 |
| ten women, highest | -13.4 | -14.9 | -24.4 | -33.9 | -42.5 | -46.4 | -43.7 | -44.3 | -0.4 | 18.8 | 8.6 |
| woman, before | **-11.6** | **-13.4** | **-21.4** | **-23.5** | **-31.2** | **-31.0** | **-28.8** | **-27.8** | **-3.0** | **19.3** | **12.8** |
| valid pulse only | -15.7 | -20.2 | -30.6 | **-33.4** | **-40.5** | **-41.3** | **-39.0** | **-38.8** | -1.1 | **20.9** | **12.9** |
| P (on test) | -16.5 | -20.9 | -31.3 | -35.1 | -44.0 | -46.8 | -46.6 | -47.5 | -1.0 | **21.6** | **11.0** |

Bold: outside the range of the ten women. Bands at the noise floor of a recording are left out, so 8 or 9 women count above 8 kHz.

- The valid pulse alone is not sufficient above 5 kHz. So P also has `returnPhase` 0.8 (was 0.42) and a new low-pass on the breath noise (`hfTop` 3000 Hz, `hfNoise` 0.05, was 0.022). The noise
  was flat up to 24 kHz. These values come from this table, not from the recognisers.
- Not repaired: her vowels have less noise than those of real women (HNR 21.6 dB against 13.4 to 18.8).

## 3. The pulse of noise before /r/ and /l/

**Causes** (one part of the sound switched off at a time, five seeds):

1. **/t/ before /r/ and /t d/ before /l/: the release noise.** The gain of the release noise is fitted to an opening into a vowel, which takes about 5 ms. Before /r/ and /l/ the tongue tip does not go
   away. It moves back along the palate, and the gap stays under 0.1 cm^2 for 15 to 25 ms under full pressure. So the same gain makes 10 to 20 dB more noise.
2. **/th/ before /r/: a false closure.** In the woman, boy and girl the fitted degree of the /th/ constriction (1.00) shuts the tract for 60 to 75 % of the sound: silence, then a release under
   full pressure. A real /th/ has a narrow gap all the time. In the man the gap stays open, but the tip touches the palate for a moment on its way to the /r/ place. The engine takes this as a
   stop and adds a burst.

**Repair** (only before /r l/):

- `relR`, `relL`: lower release gain of /t/ before /r/ in a word, and of /t d/ before /l/. /d/ before /r/ was in range and is not changed.
- `thrDeg` 0.86, `relTHR` 0.15, `rTipWait` 0.04 s: /th/ before /r/ has a gap of about 0.06 cm^2, a weak noise all through, and the tip opens before it moves to the /r/ place.

Limits: `relR` and `relL` are gains, not a new movement. A slower or later movement of the tip did not help for /t/ (three waiting times tested: +5 dB worse in the man).

**Levels**: the largest 1 ms at 2 to 7.5 kHz, dB re the mean vowel power; median over the tokens.

| | /t r/ | /th r/ | /d r/ | /t l/ | /d l/ | not changed: /t/ + vowel | /d/ + vowel |
|---|---|---|---|---|---|---|---|
| three real men (bdl rms aew) | -10.2 to -8.7 | -16.0 to -11.5 | -20.6 to -15.4 | -21.9 to -14.8 | -21.2 to -8.2 | -9.2 to -2.9 | -6.8 to -4.2 |
| four real women (slt clb lnh ljm) | -9.4 to -8.2 | -18.8 to -15.3 | -16.4 to -8.7 | -28.9 to -21.1 | -28.2 to -7.2 | -9.1 to -6.8 | -9.4 to -7.8 |
| woman, before; P | +8.2; **-9.1** | +5.4; **-16.6** | -16.4; -16.6 | +0.1; **-18.6** | +0.2; **-16.9** | +1.2; +1.6 | -6.4; -7.0 |
| boy, before; P | -1.6; **-9.3** | +1.2; **-15.1** | -12.8; -11.5 | -2.5; **-19.3** | +3.0; **-13.5** | -4.8; -4.7 | -6.1; -5.9 |
| girl, before; P | +0.8; **-8.6** | +1.1; **-15.5** | -10.9; -11.0 | -7.1; **-20.7** | -4.1; **-17.2** | -6.5; -5.7 | -10.0; -8.0 |
| man: live; recommended values | -5.2; -9.6 | +1.5; -17.5 | -12.4; -11.6 | -7.3; -19.7 | -3.1; -13.9 | -0.4; -1.1 | -4.7; -5.0 |

- 75 ARCTIC sentences. Before: two seeds. P and the recommended values: five seeds, so 235 tokens of /t r/, 55 of /th r/, 65 of /t l/ and 15 of /d l/ for each voice. Real speakers: 47, 11, 13 and 3
  tokens each. The real /d l/ values are weak, because each speaker has three tokens.
- The differences in the last two columns come from the other seeds; for the woman also from the new pulse. The code does not touch these sounds.
- /t l/ of the woman and boy is 2 dB over the women and in the range of the men. /th r/ of the boy is 0.2 dB over the loudest woman.
- NOT repaired: the woman's /t/ before a vowel is 8 dB over the loudest woman. That is her hiss level (section 4).
- The largest 30 ms of /t r/ is now 3 to 5 dB under the real speakers (-17 to -19 against -14 to -15 dB): our release noise after the repair is short. A longer, weaker noise is the better form (open).

## 4. Test with sentences

@@TEST@@

## 5. The man: values for his next fit

His voice on master is not changed. Neutral value, then the recommended value (levels only, no judge score):

| knob | neutral | recommended | effect |
|---|---|---|---|
| `CONS_KNOBS.relR` | 1 | 0.6 | /t r/: -5 to -9.5 dB; his highest quarter of the tokens was +4 dB and more |
| `CONS_KNOBS.relL` | 1 | 0.25 | /t l/: -7 to -20 dB |
| `GESTURE_KNOBS.thrDeg`, `CONS_KNOBS.relTHR`, `GESTURE_KNOBS.rTipWait` | -1, 1, 0 | 0.86, 0.9, 0.04 | /th r/: +1.5 to -17.6 dB |
| `SOURCE_KNOBS.returnRoom` | 0 | 3 | 0.2 % cut periods to 0 |
| `SOURCE_KNOBS.hfTop` | 0 | 3000 | vowels at 12 to 16 kHz: -46.5 to -52.2 dB (limit from two men: -55.6); 8 to 10 kHz: -41.1 to -42.9 (four men: -47.9 or lower). Not sufficient |

## 6. The check

`node geckopeach/tools/check.mjs --only hiss` (about 1 minute) now also looks at /z jh th f/, the 1 ms pulse of /t th/ before /r/ (three noise seeds), Te of every period, and the vowel spectrum
at 5 to 6.5, 8 to 10 and 12 to 16 kHz.

- It fails on the voices of commit 28b6b0b30 (man: hiss; woman: release, Te, spectrum; boy: hiss, peak, release; girl: hiss, release). It fails when only the man's old /z/ gain (1.12) or only his
  old /th/ gain (1.0) comes back. The /z/ limit has no margin, because the old /z/ gain was only 3 dB over the loudest man.
- FAULT (known), not FAIL: the man's release, peak, Te and spectrum (section 5); the spectrum of the boy and the girl (section 7).

## 7. Open

@@OPEN@@
