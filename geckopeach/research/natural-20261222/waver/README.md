# The waver: what is it, how large, where does it come from? (started 2026-12-24)

Branch `wip/geckospeach-waver`. Voice: man 3, homepage setting (rate 1.3, pitch 0.8).

The owner heard the 20 clips of https://danbri.github.io/glitchcan-minigam/geckopeach/ladder.html (17 times "Machine") and then said: "Some sounded way more robotic but there was a waver in the voice which i read as robotty".
It is not known which clips had the waver. Everything below is measured in sound files by programs; no person has listened during this work.

## 1. Measures and forecast (written before any value was computed)

All sounds get the same treatment (16 kHz mono) and the same rules, because ordinary readers have no phone labels.
**Voiced stretch:** Praat finds pulses (cross-correlation), at least 0.2 s without a break. **Vowel part:** inside a voiced stretch, where the level at 300 to 3000 Hz is less than 8 dB under the peak of the syllable, at least 60 ms.

| name | what | suspect |
|---|---|---|
| `slow` | pitch movement at about 2 to 6 Hz in voiced stretches, semitones (RMS) | (a) (c) |
| `quick` | the same at about 6 to 15 Hz | (a) (c) |
| `jit` | period to period, after a local curve over 11 periods, % | (a) (b) |
| `jumps` | places for each second of voice where the pitch leaves the line through its surroundings (0.15 s) by more than 1.5 semitones, and comes back | (b) (c) |
| `loud` | level of single periods, 4 to 20 Hz, in the vowel part, dB (RMS) | (d) |
| `env` | shape of the spectrum (mel bands, level removed), 5 to 30 Hz, in the vowel part, dB (RMS) | (e) (g) |
| `form` | the same for the first three formants (Praat, Burg), % | (e) (g) |
| `noise` | part of the sound that does not repeat from period to period, and how much this part goes up and down | (f) |

Sounds: the 20 clips of the ladder (MP3 as heard); man 3 at the homepage setting on 20 everyday sentences (`texts.json`, written before any render); real people: bdl and rms (CMU ARCTIC, 40 sentences each) and at least two ordinary readers.
The comparison: for each measure the distance of our clips from the ordinary readers, in units of the spread between sentences of the readers. The rule for "the waver": the measure with the largest distance that (1) a switch in our engine can bring to the range of the readers, and (2) is larger in step 1 or in some of the 20 clips than in readers.

**Forecast:**
- Read in the code before measuring: `irr` in `data/prosody-man.json` is a slow wander of the periods. Its size is drawn new for each voiced stretch (ln SD 0.65), so 1 stretch in 40 has 3.6 times the usual size: about 0.7 semitones. Steps 2, 2b and 3 have the periods of the recording, so they have none of it.
- Also read: the table `dips` (real pitch curves in consonants) has values at its limit of +5 semitones: 10 % of the curves of B and DH, 7 % of V, 5 % of W, Y, G, JH. They look like faults of the measurement and not like a voice. In a sentence with 10 such consonants one jump of 5 semitones is probable.
- So I expect: `jumps` and `quick` separate step 1 and the homepage voice from readers most; the cause is (c) with (a) second. For steps 2, 2b, 3 and 4 I expect bdl's own pitch (creak at the ends), smaller. I do not expect loudness, noise or MP3 to be the cause. For the tube (e) I have no opinion: it can be as large as the pitch.

## 2. The four sentences for the pairs (rule before any sound)

`pick.py`: the 20 sentences in the order of length, four equal groups, a shuffle with the seed 20261224, the first of each group: 
- e14 Our neighbours gave us a bag of apples.
- e17 The baby woke up very early this morning.
- e05 My sister is coming to stay with us next week.
- e16 She has worked in the same office for eleven years.

## Stopped (2026-12-24, about 19:14 UTC)

The owner said: "Ignore waver comment". So this search stopped before its result, and there is no slider and there are no clips.
One thing found on the way stays open, as a possible fault of our data and not as an explanation of what the owner heard: in the table `dips` of `data/prosody-man.json`, 5 to 10 % of the curves of B, DH, V, W, Y, G and JH are at the limit of +5 semitones [read in the file, not measured in the sound].
