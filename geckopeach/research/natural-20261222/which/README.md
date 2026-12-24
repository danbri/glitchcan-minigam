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

## 5. The tool as it is [measured 2026-12-24, eight held-out sentences that are not in the test; `choice.txt`, `tool-scores.txt`]

| | nothing changed: distance to the recording | to the times and pitch of `rms` and back: distance | the same two, change of harmonics to noise |
|---|---|---|---|
| **PSOLA (Praat)** | **0.73 dB** | **1.99 dB** | +0.4, +1.5 dB |
| WORLD | 2.13 dB | 2.91 dB | +1.6, +2.3 dB |

PSOLA is nearer in both measures in the mean (and in the distance in all eight sentences), so it is taken. Two sounds with other noise but the same controls are 1.5 to 2.1 dB apart (`../ladder2/README.md`), so the loss of PSOLA is about that size.

**What the machine judge says about a change** (`ear` x 100: 0 = real speech, 100 = our live voices of 2026-12-22; difference to the same recordings, n = 8, +- 1 SE):

| | `ear` | difference |
|---|---|---|
| the recordings | 1 | |
| PSOLA, nothing changed (the way of HH) | 9 | +7 +- 2 |
| PSOLA, times and pitch of `rms` (the way of HX) | 57 | +56 +- 3 |
| PSOLA, our times and pitch (the way of HO) | 50 | +49 +- 4 |
| only the times of `rms` (6 sentences) | 53 | +50 +- 5 |
| only the pitch of `rms` (6 sentences) | 30 | +28 +- 4 |
| WORLD, nothing changed | 64 | +62 +- 5 |
| WORLD, times and pitch of `rms` | 83 | +82 +- 6 |
| second round: smaller limit of the stretch | 55 | +54 +- 4 |
| second round: own PSOLA with mixed periods | 72 | +71 +- 4 |
| second round: Rubber Band R3 | 188 | +187 +- 7 |

- **The danger is real: a human rhythm on a human voice costs as much as ours.** So a "robot" for HO alone would prove nothing. HX is necessary, and HO is read only against HX.
- No form of the second round is 10 points better, so Praat's PSOLA stays. The time change costs more than the pitch change.
- This cost can also be real: sounds have the loudness and the movement of one person and the times of another. No measure here divides this from the faults of the tool.
- `ear` is not a proof about what a person hears (`../real/README.md`). A person can accept both HO and HX.

## 6. The amount of change [measured; `amount.txt`, `amounts.json`]

| clip | times and pitch of | spread of the stretch (SD of ln) | smallest, largest stretch | pitch, mean difference |
|---|---|---|---|---|
| HO1 | ours | 0.23 | 0.70, 1.75 | 1.2 semitones |
| HO2 | ours | 0.26 | 0.47, 2.43 | 1.6 semitones |
| HX1 | `slt` | 0.27 | 0.43, 1.64 | 1.7 semitones, and a new pause of 0.10 s |
| HX2 | `slt` | 0.22 | 0.60, 1.87 | 2.4 semitones |

- By the rule the other person is `slt` (a woman; only times and pitch movement, on the middle pitch of bdl): 0.25 and 2.1 semitones, against 0.24 and 1.4 for HO. `clb` has 0.29 and 2.0, `rms` 0.28 and 2.8.
- **The pitch of HX is changed more than that of HO,** so HX is a strict control. In the two sentences of HO our melody is nearer to bdl than usual (eight other sentences: 2.0). This is chance of the shuffle; it makes HO a little easier.
- The wanted pitch is reached: mean difference 0.2 to 0.4 semitones, r 0.90 to 0.99. The times are ours at the borders of 23 to 28 units for each sentence, not inside a unit.
- The loudness of each sound stays that of the recording in HO and HX. So a fault in OUR loudness belongs to the sound (OH, OO), not to the rhythm.

## 7. The clips as they are [measured 2026-12-24 on the MP3 files; `clips.json`, `check.json`]

| clip | file | source | sentence | speech, s | LUFS | limiter, most dB | words: Parakeet, Whisper |
|---|---|---|---|---|---|---|---|
| R1 | kwhdwg.mp3 | CMU ARCTIC, bdl, b0136 (V) | Swiftly his eyes measured the situation. | 2.16 | -18.5 | 2.5 | all, all |
| R2 | trsdww.mp3 | CMU ARCTIC, bdl, b0145 (V) | Besides, he had not whipped the big owl in the forest. | 2.44 | -18.5 | 5.0 | all, all |
| HH1 | bgcbsg.mp3 | CMU ARCTIC, bdl, b0121 (V) | I want my men to work by themselves. | 1.98 | -18.5 | 2.8 | all, all |
| HH2 | zqhqpf.mp3 | CMU ARCTIC, bdl, b0118 (V) | We saw your light, and thought you wouldn't mind a call. | 2.35 | -18.4 | 5.3 | all, all |
| HO1 | svsfwq.mp3 | CMU ARCTIC, bdl, b0064 (T20) | I'm going down there with you, and I'm going to fight. | 2.3 | -18.5 | 5.6 | all, all |
| HO2 | dzpxjf.mp3 | CMU ARCTIC, bdl, b0144 (V) | But there was no longer the mother yearning in his heart. | 2.29 | -18.5 | 3.4 | all, all |
| HX1 | nwnzzc.mp3 | CMU ARCTIC, bdl, b0138 (V) | And then, steadily, he began to chew. | 2.05 | -18.5 | 3.8 | all, all |
| HX2 | xvphcc.mp3 | CMU ARCTIC, bdl, b0146 (V) | After all, it was simply a mistake in judgment. | 2.3 | -18.5 | 5.5 | all, all |
| OH1 | bmsfmt.mp3 | CMU ARCTIC, bdl, b0127 (V) | He destroyed everything that had belonged to the woman. | 2.27 | -18.5 | 0.7 | all, all |
| OH2 | qtnsrr.mp3 | CMU ARCTIC, bdl, b0142 (V) | Something vastly more thrilling had come into it now. | 2.52 | -18.4 | 1.7 | all, all |
| OO1 | jsjxts.mp3 | CMU ARCTIC, bdl, b0143 (V) | It took him half an hour to reach the edge of it. | 2.06 | -18.5 | 1.3 | all, all |
| OO2 | rhxprj.mp3 | CMU ARCTIC, bdl, b0132 (V) | There is no need of further detail, now, for you can understand. | 2.95 | -18.4 | 0.4 | all, all |
| K1 | ssxsmp.mp3 | CMU ARCTIC, bdl, b0133 (V) | There followed a roar that shook the earth. | 1.76 | -18.5 | 4.0 | all, all |
| K2 | fjfsnq.mp3 | CMU ARCTIC, bdl, b0061 (T20) | Something about it seemed to fascinate him, to challenge his presence. | 3.13 | -18.5 | 5.4 | all, all |
| P1 | nkjtvm.mp3 | Hi-Fi TTS, reader 6097, 15326/hartmann_01_fawcett_0281 | For the life of me I can't see light here! | 2.77 | -18.5 | 4.0 | all, "For the life of me, I can't see lights here." |
| P2 | mbfkfs.mp3 | Hi-Fi TTS, reader 9017, 15482/zarathustra_81_nietzsche_0093 | Who is to be master of the world? | 1.81 | -18.5 | 2.7 | all, all |

- Prepared as in `../real/README.md`, section 4 (`../real/finish.py`, the same program), with the 7.3 kHz filter for all 16 clips. Loudness -18.4 to -18.5 LUFS in the MP3, as in `real.html`; peak -2.4 dB.
- **Words:** two recognisers (Whisper small.en, Parakeet) on each clip; see the table for what they read in another way.
- **No click:** the largest step of the sound over 4 kHz is 1.4 to 2.1 times the 99.9 % value of its own clip; in the two clips of R it is 1.4 and 1.7.
- Digital silence before and after each clip. Sound up to 7.3 or 7.4 kHz in all clips.
- In R2 bdl says "he had not"; the text of the corpus is "had he not". The page shows what bdl says.
- Our reading of OO: rate 1.10 and pitch 1.11 (OO1), rate 1.09 and pitch 1.08 (OO2), as factors on the normal values of man 3; the homepage starts at 1.3 and 0.8. One render, seed 0.
- K: `../ladder2/fitrec.py --steps 400 --const --times`, the way that the ladder chose. The spectral loss ends at 2.40 (K1) and 2.59 (K2); the ladder's fits ended at 2.0 to 2.6, so the fits are as usual.
- P: P1 is number 3 of the list of `readers.py`: number 0 is too long, number 1 has "make place" (old), number 2 is too long. P2 is number 12, the third of reader 9017; the two before it are about terror and torture. Its meaning is not very everyday, but the words are plain.

### Where the work did not follow the rules
- K1 has 1.76 s of speech in the measurement of `finish.py` (1.82 s by the phone times, which the rule used).
- The rules W7 and W8 and the second round for the tool came after the first clips, before anybody listened (sections 2 and 4). No rule was changed after a person listened.
- HO, HX and HH were rendered two times with the same settings (Praat's program has a small part of chance in hiss); the last render is on the page.

### Machine scores of the 16 clips (description only; two clips of each kind; `ear` is not a proof)

| | R | HH | HO | HX | OH | OO | K | P |
|---|---|---|---|---|---|---|---|---|
| `ear` of clip 1, clip 2 | -10, 10 | -15, 13 | 47, 56 | 49, 51 | 11, 59 | 33, 25 | 79, 44 | 68, -10 |

The second real person has -10 and 68, and OO (our voice alone) is under HO, HX and K. So the judge again cannot give the order for a listener.

## 8. The page, the code, how to count

- `../../../which.html`, `../../../which/` (`code.js` the kinds and the rules of section 2; `key.js` the key; `count.mjs`; `test.mjs`; `clips/`).
- **Shared with `real.html`, not copied:** `../../../real/shared.js` (order, code, points), `page.js` (behaviour), `page.css`, `count-codes.mjs`, `test-page.mjs`. For this, the script of `real.html` was moved to these files; its test passes as before (62 checks), and the owner's code GL3 gives the same result.
- The first screen says "Some are real people, some are computers", as in `real.html`. That some clips are a mix is said at the end only, because it could lead to the answer "in between".
- The code has 15 letters as before. 16 answers do not fit in 3 bits each, so they are one number of base 6 (42 bits).
- Read a code: `node geckopeach/which/count.mjs GL4-XXXXX-XXXXX-XXXXX`, or `results.txt`.
- Tests passed: `which/test.mjs` (74 checks: phone size, 320 px with text of 200 %, keyboard, tree for a screen reader, back, reload, double tap, copy and its faults, 2,000 codes and orders, the rules of section 2, a sound that does not load), `real/test.mjs` (62), `tools/details-check.mjs` (60), `tools/a11y-check.mjs which.html` with axe. One pass by program with the full sound: 57 to 62 s, with some repeats of the test; the sound alone 48.6 s.
- **Not tested:** a real iPhone, Safari, VoiceOver, a person. **Nobody has listened to the clips.**

## 9. Limits known before the test

- One listener, two clips of each kind, and each kind has other sentences: the sentence can be the reason for an answer. "Clearly under" (3 points) is there for this.
- bdl is in 8 of the 16 clips (R, HH, HO, HX) and K copies bdl; man 3 is in 4. A listener can learn both voices, and can learn that one voice is "the person".
- HO has the loudness of the recording and our times. If the two do not fit together, this is heard as well. HX has the same problem, so the comparison is fair, but HO and HX together can be low (T3).
- Our times are measured with the borders of an aligner; the same aligner taught our timing file. Inside a unit the times stay those of the recording.
- OO is the NEW melody file, in the register of bdl. The homepage has the old file, a lower pitch and a higher rate. A good OO does not say that the homepage is good.
- Sound over 7.3 kHz is cut off in all clips: the test says nothing about it.

## 10. Licences

CMU ARCTIC (speaker bdl: sound; speaker slt: times and pitch only) and Hi-Fi TTS (CC BY 4.0), as in `../real/README.md`, section 7. The licence file of bdl itself is still not read. No other person is on the page.
Programs: Praat (GPL, by parselmouth) and pyworld (MIT) made or tested sound here; nothing of them is on the page.

## 11. Repeat

`pick.py`, `ours.py <out> <ids>` (needs `src/` and `data/` of 3ac08938c in `/home/user/wt-diff-dl/which/meaning`), `tool.py choice`, `dev.sh`, `parts.py`, `amount.py`,
`../ladder2/dumprec.py` and `sayrec.mjs` with `data/net-man3.bin` (OH), `../ladder2/fitrec.py` and `render.sh` (K), `readers.py 3 12`, `make.py`, `../real/finish.py /home/user/wt-diff-dl/which which`, `check.py`. Sounds: `/home/user/wt-diff-dl/which/` (not in the repository).

## 12. Result of the owner (2026-12-24, 21:03 UTC, phone loudspeaker, code GL4-XZ4N8-3NZZ9-FT06K)

| | R | HH | HO | HX | OH | OO | K | P |
|---|---|---|---|---|---|---|---|---|
| answers | mostly robot, person | in between, in between | robot, robot | mostly robot, robot | mostly robot, robot | robot, mostly robot | in between, mostly person | person, mostly person |
| points of 10 | 7 | 6 | 2 | 3 | 3 | 3 | 7 | 9 |

**By the rules of section 2 this is T1: the test did not work.** The real speaker bdl was not heard as a person in both clips ("Swiftly his eyes measured the situation." was "mostly robot"). So no line W or K is used, and the question "sound or rhythm" has no answer.

What can be said without those rules, as description only, one listener and two clips for each kind:
- HX (a real person with the times and pitch of another real person) has 3, HH 6, HO 2. So a change of times and pitch with this tool costs a lot, also when the rhythm is human. HO therefore says nothing about our rhythm. The same exchange must not be used again as a test of rhythm.
- K (our engine fitted to the recording) has 7, the same as the recording, and 4 more than OH (our network, the same times and pitch). This agrees with the idea that the engine can do more than our network reaches. **It is an idea for a new test, not a result.**
- bdl had 9 in `../real/`, 7 here; the audio book readers had 9 here and Kokoro 10 in `../real/`. The speaker that we learn from may be a weak model of a person.

Next: no second pass of the same test. The training on GitHub works on the network, which fits the second point; its clips go to the owner as a blind choice.
