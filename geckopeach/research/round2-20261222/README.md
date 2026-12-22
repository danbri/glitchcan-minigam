# Round 2 of the man voice (2026-12-22)

## Part "targets": how real men move between sounds

Status: PLAN. This part was written and pushed before any value of a man or of the engine was read (the scripts and the definitions can be corrected, but each
correction is listed below with its time). Measurement only: nothing in `geckopeach/src` or `geckopeach/data` changes.

### Speakers

| code | corpus | sex and accent, and the source of this | texts |
|---|---|---|---|
| bdl, rms | CMU ARCTIC | US male; card of https://huggingface.co/datasets/Matthijs/cmu-arctic-xvectors | the ARCTIC prompts |
| jmk | CMU ARCTIC | Canadian male; same card | the same prompts |
| aew | CMU ARCTIC | NOT confirmed by a source that I could read (festvox.org is not reachable from this machine); earlier records call him a US man from memory. Used, but each result is also given without him | the same prompts |
| p311, p334, p345, p360 | VCTK 0.92 | US male; fields `accent` and `gender` of the corpus rows (https://huggingface.co/datasets/sanchit-gandhi/vctk) | their own newspaper sentences; the engine then says these texts |

Engine: the live man at its own rate (main), at rate 1.35 (rate check), and with the VCTK texts. Phone times: PocketSphinx forced alignment for men AND engine
(`men-20261222/scripts/prep.py`). ARCTIC prompts: only prompts whose text is already in a file of this repository, so that no unused test sentence is lost. No Harvard list.

### Definitions (fixed now)

- Tracks: F1 to F3, Burg LPC at three ceilings, one path by dynamic programming in each run of vowels and /l r w y/. The weights are set on 20 engine sentences where the true formants are
  known from the tract (closed form, velum shut); the error is measured on other sentences.
- Speaker scale: g = mean of log F1, log F2, log F3 over the medians of ten vowels. Values "scaled" are multiplied by exp(G - g), with G = the mean g of the men. Raw g is reported.
- Centre of a phone = median from 40 to 60 % of its time.
- Position of /l r w y/ before a vowel: `init` (start of a word), `inter` (between vowels, in a word), `stop` (after a stop in the word), `fric` (after a fricative in the word).
  `coda` = /l r/ after a vowel and not before a vowel. Dark /l/ is the coda one.
- Half time: the time where a formant has done half of the way from the centre of the consonant to the centre of the vowel, minus the phone boundary. Only when the change is over
  15 % (F1), 12 % (F2), 8 % (F3).
- Speed: T = time from 20 to 80 % of the same change. D = time from centre to centre. Exponent = slope of log T on log D inside one speaker, one intercept for each pair type.
  Two estimates: least squares, and with the D of the OTHER men for the same token as instrument (error in D makes the first one too small). Controls: a simulated articulator with
  constant speed, and one that follows D fully, both with the engine's phone times.
- Vowel centre model, for F1 and F2: F = T_v + sum over both sides of s_p exp(-(D/2)/tau) (L_p - T_v). One slope s_p and one locus L_p for each place (labial, coronal,
  palatal, velar, l, r, w), one tau, one target T_v for each vowel.
- Size of the context effect: the slope of a voice's token deviations (log F minus its own vowel median) on the mean deviation of three OTHER men for the same token.
- SE: bootstrap over sentences.

### Rule for the limits of the fit (fixed now)

A number can become a limit when
1. the engine is outside the range of all men with the same prompts, and outside the range of the four VCTK men where they give the number;
2. the error of the tracker (tracked minus true, on the engine) is less than 1/4 of the distance to the nearest man;
3. on the 30 prompts of the fit the distance to the nearest man is more than 2 SE.

Those are ranked by the distance to the nearest man divided by the SD between men. At most two numbers from one group (glides; vowel space; context; speed and time;
movement inside vowels). The first three or four become the limits.

### Changes after this plan

- 21:20 UTC, before any number of section "Definitions" was read. The first setting of the tracker (tuned on the engine alone) lost F1 or F2 when they are near each other (/w ao/ of the real men; found by a
  comparison with Praat Burg on the centres of seven phones, so I saw raw centre formants of bdl, rms, jmk and aew for these). New: a second, harder test voice with known formants (`synth.py`), costs set on both, LPC order 15.
