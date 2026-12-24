# Which part is the robot: the sound, or the rhythm and melody? (started 2026-12-24)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/which.html (after the merge). Branch `wip/geckospeach-which`. Code letters GL4.
**Do not read this file before you listen: it says what the clips are.**

## 1. Question

In the one-minute test (`../real/README.md`, section 6) one listener heard the speaker that we learn from as a person (9 of 10) and our man 3 as a robot (2 of 10).
Two things are ours in man 3: the **sound** (the network and the engine) and the **rhythm and melody** (the timing file). Which one is heard as a robot, or is it both?

"Rhythm and melody" = the time of each sound and the pitch curve. "Sound" = all the rest, also the loudness of each sound.

| kind | sound | times and pitch | how it is made |
|---|---|---|---|
| R | the recording of bdl | the recording | not changed |
| HH | the recording | the recording | through the tool for changes of time and pitch, with nothing changed |
| HO | the recording | **ours** | the same tool: the recording is stretched sound by sound to our times and gets our pitch curve |
| HX | the recording | **another person** reading the same sentence | the same tool, times and pitch of another speaker of CMU ARCTIC. It is the control for HO: the same amount of change, or more, but the change is human |
| OH | **ours** (man 3) | the recording | step 2 of the ladder |
| OO | **ours** (man 3) | **ours** | from text, with the length and the middle pitch of the recording |
| K | the engine of the page, all its controls fitted to the recording | the recording | step 3 of the ladder |
| P | a second and a third real person | their own | Hi-Fi TTS readers 6097 and 9017, one clip each |

Two clips of each kind, 16 clips. **HX is a further pair, not in place of a clip of P.** Reason: without HX a "robot" for HO can come from the tool; one clip of HX is too few for the rule of two clips; and people must not be rare in the test.
With HX, 6 to 10 of the 16 clips can be heard as people. The sound of 16 clips is about 50 s [estimate], so one pass stays under 75 s.

**Our times and melody** = the new file `data/prosody-man3.json` of `wip/geckospeach-meaning` (commit 3ac08938c). Its record says that it passed all its rules (`meaning/README.md`, sections 5 and 6). It is not on the homepage yet.
So the test asks about the next melody, not about the one of `real.html`. If HO is still a robot, the repair of today was not sufficient.

**Not the same as the homepage:** OO, OH and K have the pitch and the speech rate of the recording. The homepage has pitch 0.8 and rate 1.3. So only the wanted things differ between the kinds.

## 2. What the result will mean (written before any clip was made or measured)

Five answers, Robot 1 to Person 5, two clips for each kind, so 2 to 10 points. The words are those of `../real/README.md`, section 2:
**near person** = 8 or more and no clip under 3; **robot** = 4 or less and no clip over 3; else **in the middle**; **clearly under** = 3 points or more less.
One listener, two clips: **a direction, not a proof.** A part with a missing answer has no result.

**First: did the test work?**

| | result | meaning |
|---|---|---|
| T1 | R not near person | the test did not work: the real person was not heard as a person this time. No line below is used |
| T2 | R near person, HH not near person | the tool alone costs the person. HO and HX say nothing. Only OH, OO and K against R can be read |
| T3 | R and HH near person, HX not near person | a change of time and pitch is heard as a robot, also when the rhythm is human. So HO can be read only against HX: clearly under HX = our rhythm is worse than a human one; else nothing |
| T4 | R, HH and HX near person | the test worked: a low HO is our rhythm and melody, not the tool |

**Then: sound or rhythm?** A **fall of the sound** = OH not near person and clearly under R. A **fall of the rhythm** = HO not near person and clearly under HX (T3, T4 only).
Reason for R and HX as the comparison: OH does not go through the tool; HO and HX go through it with the same amount of change.

| | result | meaning | next work |
|---|---|---|---|
| W1 | fall of the sound, and HO near person | **the sound is the fault** | the network and the engine (see K). No more work on timing and melody now |
| W2 | fall of the rhythm, and OH near person | **the rhythm and melody are the fault** | the timing and the melody. No new sound network now |
| W3 | both falls | **both.** Begin with the larger fall: R minus OH against HX minus HO. If they differ by less than 3 points, no order is known | as in W1 and W2 |
| W4 | OH and HO near person, OO not near person | each part alone is accepted, only both together are heard | the sound first: a better one can carry our melody |
| W5 | OH, HO and OO near person | with this pitch and rate our voice passes. Then the homepage setting (rate 1.3, pitch 0.8) or its old melody made the robot | ask about the setting |
| W6 | all others | no clear pattern | more clips of the kinds in the middle |

**Added after the clips of seven kinds were made, before anybody listened** (the first form gave "no clear pattern" also for a clear fall of one part, if the other part was in the middle):

| | result | meaning |
|---|---|---|
| W7 | fall of the sound; HO not near person, but no fall of the rhythm (or T2) | our sound is a fault; the rhythm and melody are open |
| W8 | fall of the rhythm; OH not near person, but no fall of the sound | our rhythm and melody are a fault; the sound is open |

W6 is then only for answers with no clear fall.

**The engine (K):**

| | result | meaning |
|---|---|---|
| K1 | K near person, OH not near person and clearly under K | the engine can pass; **the network** (or its mix of four speakers) does not reach the controls |
| K2 | K not near person and clearly under R | **the engine, or our way to fit it,** is a limit. A better network alone cannot repair it |
| K3 | K and OH near person | with real times the engine and the network both pass |
| K4 | all others | nothing can be said |

K2 cannot divide the engine from the fit: a fit can stop in a bad place. K1 is the stronger result.

**P** is a check only: if P is not near person, the listener is strict today, and the words "near person" are hard to reach for all kinds.
The end of the page and `count.mjs` use exactly these rules (`geckopeach/which/code.js`).

**Forecast [inferred], so that the result can surprise us:** R, HH, P near person; HX in the middle or near person; HO in the middle; OH and OO robot; K in the middle. So W1 or W3, with the larger fall in the sound.

## 3. The choice of the sentences (rule written before any sound or measurement)

- **Pool:** the sentences T20 and V of CMU ARCTIC `bdl`: no network and no timing file learned from them (`../r3spk/split.json`; `new.py final` of the timing file uses the split "train" only). V was used to compare versions, so V is a little less clean than T20.
- **Out:** sentences of `real.html` and `ladder.html`, sentences of older listening files, names of persons, places and peoples, wounds and killing, speech under 1.8 s or over 3.2 s,
  and three with old or rare words (b0027 "no chivalry, no quarter", b0107 "of but few things", b0141 "the ambush of those black pits"). The lists are in `pick.py`. I chose by the text only.
- **Exactly 14 are left**, 14 different sentences for the 7 kinds with bdl. So no choice is left. b0061 and b0144 are not very plain; I keep them, because without them there are too few.
- **Which sentence goes to which kind:** sorted by length, cut in seven short and seven long ones; each kind gets one of each, by a shuffle with the seed 20261224.
- **P:** the rule of `../real/README.md`, section 3 (B and C), without the sentences used there; one clip of each reader; 1.8 to 3.2 s of speech; a new random order with the same seed; I take the first text that fits.
- No clip is left out or made again for its sound or its score, only for a technical fault, and then this file says so.

## 4. The tool, the times and the amount of change (rules written before any sound)

**Two tools are tried:** WORLD (pyworld 0.3.5: Harvest, StoneMask, CheapTrick, D4C) and PSOLA (Praat's overlap-add, by parselmouth). WORLD makes the sound again from a spectrum, a pitch and a noise part; PSOLA moves the periods of the recording and keeps their wave.
- **Choice:** on eight held-out sentences that are not in this test (b0017, b0019, b0027, b0048, b0070, b0107, b0141, b0147). Each one goes to the times and the pitch of `rms` and **back** to its own. A perfect tool gives the recording again.
  Measure 1: distance to the recording (`../ladder2/dist.py`, 80 mel bands). Measure 2: the regular part of the voiced sound (harmonics to noise, Praat), change against the recording. The tool that is nearer in both is taken. If they do not agree: PSOLA, because it keeps the wave of the person, and the question is about the human sound.
  The machine scores (`ear`, UTMOS) are written down, but they do not decide.
- **Units:** the borders between a vowel and a next /w y r l/ are not certain in the recording and in the aligner, so they are not used; a vowel with such neighbours is one unit. If a unit would be stretched by more than 2.5 or less than 0.4, it is joined with the neighbour that brings it nearer to 1. Inside a unit the time is stretched evenly.
- **Pitch:** measured with Praat in both sounds, in semitones from the middle (median) of the sentence, put on the middle of the recording. The small irregularity of the periods of the recording stays (part of the sound).
- **Pauses** belong to the rhythm: they get our length or the length of the other person. A new pause is filled with the room noise of the recording.
- **Total length:** all changed clips and OO have the length of the speech in the recording. OO also has its middle pitch (`../ladder2/step1.py`).
- **The other person of HX:** of `rms`, `slt` and `clb` (same sentence, not in any training either), the one with the smallest amount of change that is not under the amount of HO for the average of the two HO sentences. If no one reaches it, the one with the most.
  Amount = spread (SD) of the logarithm of the stretch over the time of the sentence, and the mean difference of the pitch curves in semitones. Both are written down for HO and HX.

**Second round for the tool (written 20:22 UTC, after the first scores, before any new form was heard or scored).** PSOLA was chosen by the rule. But the machine scores say that also a HUMAN change with it costs much (section 5). A tool that costs the person makes HO useless. So other forms are tried on the same eight sentences, only with the times and the pitch of `rms`:
a smaller limit of the stretch (0.55 to 1.8), Rubber Band (R3 with formants kept), and an own PSOLA that mixes the two nearest periods and takes the hiss from places by chance, so that no period is heard two times.
Here the rhythm is human and the voice is human, so a bad score can only come from the change; for this one purpose `ear` is used. A form replaces Praat's PSOLA only if its `ear` is lower by 10 points or more and by 2 SE. It is then used for HH, HO and HX in the same way.

**The checks of each clip:** words by two recognisers (Whisper small.en, Parakeet), loudness -18.4 LUFS as in `real.html`, band 60 Hz to 7.3 kHz, silence at both ends, no click (largest jump between samples against the recordings).
