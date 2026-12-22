# Ladder: from a real man to the live voice, one part at a time (2026-12-22)

The owner said that the live man sounds like a "dalek foghorn", and he heard "ship" as "shit". This folder finds which part causes it.
Nothing in `geckopeach/src` is changed. No person has listened to these steps yet. Marks: **M** measured, **I** inferred.

## 1. The listening file

`ladder-man.mp3` (22 s) has one sentence in six versions, 1 s of silence between them. `ladder-man.txt` has the question, the start times
and, lower on the page, the key. The order is mixed. The owner says at which numbers he hears a robot.

## 2. Answer in short

1. **Our mouth and our timing are farther from real men than our voice source is.** (M, in SD between men.)
2. **Our vowels stand still.** In a real vowel the spectrum moves all the time. Ours jumps at the phone boundary and then stops. The speed
   at the boundary is normal; in the middle of the vowel it is half of the real speed. This is the largest distance to the real men. (M)
3. **All vowels are equally loud, and the pitch does not fall enough.** We also speak slowly, with too large a part of the time in vowels. (M)
4. **Our glottal pulses are too sharp, too equal and too quiet between the pulses.** (M) This is the usual description of a buzz. (I)
5. The mean spectrum, the global variance, the formant bandwidths and the consonant levels are **in** the range of the men. A judge or a
   training target that uses only those averages cannot see the fault. (M; the last sentence I)
6. "Ship" as "shit": after the vowels of "ship" and "sheep", our /p/ leaves the second formant too high. A speech recogniser then hears /t/
   in 13 of 15 words. After other vowels it hears /p/ in 22 of 22. (M)

## 3. Method

- Speakers: CMU ARCTIC bdl, rms, aew, jmk, awb, ahw, ksp (seven men; the same 40 sentences). bdl gives the parts for the exchange.
  Copy used: https://huggingface.co/datasets/MikhailT/cmu-arctic (its card states the licence MIT). No recording other than the steps in the MP3
  is in the repository.
- Exchange (`cross.py`), 16 kHz: a signal goes through the inverse of its own spectral envelope (WORLD CheapTrick, 5 ms). The remainder is
  the "source" with a flat spectrum. The envelope of the other signal then colours it. The loudness is a separate gain for each sample.

| step | envelope (mouth) | source | timing and pitch | loudness contour |
|---|---|---|---|---|
| rec (control) | man | man | man | man |
| src | man | ours | man | man |
| env | ours | man | man | man |
| eng | ours | ours | man | ours |
| engL | ours | ours | man | man |
| pros | man | man | ours | man |
| live | ours | ours | ours | ours |

- Four more steps are in `table.md`: the man's envelope with still vowel centres (smo), our envelope with his fast movement in the centres (var),
  our envelope with his transitions (tran), and the reverse (cent). They have joins inside the vowels, so their movement numbers are not clean.

Checks of the method (M):

- Control: `rec` against the recording not processed: 1.0 to 1.5 dB spectral distance and 18 to 25 dB signal-to-noise on 3 sentences; no measure of
  the table moves outside the range of the men by more than 0.05 SD on 40 sentences.
- His source inside our tube, not at the output (6 sentences, `intract.*`): jitter, period likeness, pulse sharpness and noise agree with
  `env` within the spread of the sentences. The spectra differ by 4.4 to 6.5 dB, against 11 to 12 dB between our tube and the man.
- Phone times: the men have times from an aligner, the live voice from its planner. With the same aligner for both (`realign.txt`) the vowel share
  falls from 51.6 to 46.1 %, thus half of that distance was the method. The other large distances stay or grow. Section 4 uses the same aligner.
- PSOLA makes `pros` and repeats periods in longer vowels. So its jitter, shimmer and noise values are values of the method, not of our timing.

## 4. The list, in the order of the distance to the real men

Distance = SD between the seven men, counted from the edge of their range; "in" = inside. 40 sentences. All phone times from one aligner.

TABLE1

Thus:

- **Mouth, not source: the still vowels.** The value is normal with only our source (1.97) and large with our mouth and source at his timing (2.8 to 3.2).
  With our mouth and his source it is 2.2, because his loudness and his source bring movement. Our slow speech adds the rest: 0.78 x 8.85/12.0 = 0.58,
  and the live voice has 0.60.
- **Over-smoothing on average is not the fault.** At his timing, the movement of our log envelope is 0.96 to 1.10 times his at all rates from 0 to
  100 Hz (`modgain.json`, 99 sentences). The movement is in the wrong place: at the boundaries, not in the vowels.
- **Source:** pulse sharpness and the quiet closed phase come with our source and go away with his source.
- **Timing and pitch:** speech rate, vowel share, pitch fall.
- In the range or less than 0.5 SD outside: tilt, 4 to 7.5 kHz, global variance, B1 to B3, consonant levels, pitch SD.

Limits: seven men are few; an SD from seven values has a relative error of about 30 %. Many measures depend on each other. A distance is not a proof of
what the ear hears: the owner's answer to the listening file decides. aew, ahw and others have different accents.

## 5. UTMOS22 of the steps

TABLE2

## 6. Why "ship" is heard as "shit"

Letter test (`llr.py`): HuBERT-large, letters, no language model. Score = log P(text with p) - log P(text with t). Above 0 = heard as /p/.

| words | n | mean score +- SE | heard as /p/ |
|---|---|---|---|
| four real men, ARCTIC words with /p/ before a consonant | 102 | median +11.5 to +12.4 per man | 102 of 102 |
| live voice, the same words | 25 | 5.0 +- 0.9 lower than the men (paired) | 24 of 25 |
| live voice, ship lip sip cheap heap, in 3 sentences | 15 | -3.6 +- 1.3 | **2 of 15** |
| live voice, cap cup hop map rap soup top and "ship to Chelsea" | 22 | +8.2 +- 1.6 | 22 of 22 |

"The ship should be in the garden" is written down as "THE SHIT SHOULD BE IN THE GARDEN". The owner's own sentence is written down with SHIP, with "cheap"
as "CHIEF": the recogniser and the owner do not agree on that sentence.

Acoustics, word-final /p/ before a consonant (medians; men: 30 to 35 tokens each, live voice 36):

| | four men | live voice |
|---|---|---|
| closure | 65 to 80 ms | 90 ms (SE 15) |
| level of the release re the vowel | -22 to -29 dB | -28 dB |
| second formant at the end of IH and IY before /p/ (6 or 7 tokens each) | 1450 to 1610 Hz (SE 110 to 150) | **1840 Hz (SE 90)** |
| the same before /t/ | 1970 to 2290 Hz | 2140 Hz |
| /t/: level of the release | -18 to -31 dB | **-12 dB** |

- For the ear, the main sign of /p/ after a front vowel is the fall of the second formant. Ours falls in the correct direction, but it starts too high
  (2030 Hz against 1480 to 1760 Hz in IH before /p/) and stops at a value that is near /t/.
- "cheap ship", "ship should": the lips open at the same time as the tongue goes to the next consonant. In the articulator record the /p/ then has almost no
  release of its own: the burst goes into the /sh/. In "trip to" our /p/ has a release of -54 dB (men -25 to -39) and a closure of 140 ms (men 45 to 75).
- Splice test: vowel from the /p/ word, release from the /t/ word: 22 words that are not front stay /p/ (21 of 22). Vowel from the /t/ word, release from the
  /p/ word: 2 of 22. Thus the end of the vowel decides, not the release.
- Test of the cause, by a change of the score only (`ipvar.mjs`, 10 renders with ship, lip, sip): vowel nearer to the schwa +1.5 +- 0.8; next tongue movement
  25 ms later +1.6 +- 0.8; lips 15 ms earlier -0.3 +- 0.5; a softer next consonant -0.1 +- 0.3; vowel, lips and tongue together **+3.8 +- 0.9**
  (heard as /p/: 3 to 6 of 10), and the /t/ words stay /t/ (-0.1 +- 0.2). It repairs a part, not all. It was not tested on complete speech.

"cheap ship" and "ship to" occur in the text of the men only as "ship should", "friendship for" and "trip to". So the comparison is with these.

## 7. What I would do next (I)

1. Wait for the owner's numbers. If 5 is a robot and 2 is not, work on the mouth; if 2 is a robot, work on the source.
2. Vowels that move: a target with a direction, not a plateau (onset and offset targets for each vowel, slower approach). Train against the
   movement in vowel centres, not only against the average spectrum.
3. Loudness for each syllable and a larger pitch fall. Faster speech with shorter unstressed vowels.
4. Source: a less sharp closure and noise that is not locked to the pulse, with more change from period to period.
5. Final /p/ after IH and IY: lower second formant, and the next tongue movement later. Softer final /t/.

## 8. Not done

No listening test by a person. No step for the woman, boy or girl. No sound above 8 kHz. Only one recogniser for /p/ and /t/. The accents of the
men are not from a source. The exchange at the output was used for all numbers; the source in the tube only for the check.

## 9. Files and how to run

`table.md`, `table.json`: 49 measures for 13 conditions. `m-*.jsonl.gz`: rows for each sentence. `stop-table.txt`, `stop.json.gz`: final stops.
`llr-table.txt`, `llr.jsonl.gz`, `llr-ip.jsonl`: letter test. `realign.*`: aligner check. `utmos.jsonl`: UTMOS22.
Order: `men-20261222/scripts/prep.py` (recordings, times), `mkref.py`, `render.mjs`, `run.py` (steps and measures), `table.py`, `short.py`, `realign.py`;
`stop_pick.py`, `stop.py`, `stop_table.py`; `pairs.py`, `llr.py`, `llr_table.py`; `ipvar.mjs`, `ipvar_table.py`. Each header tells how.
