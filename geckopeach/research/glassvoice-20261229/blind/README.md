# The one-minute test with Glassvoice and our trained voice (29 December 2026)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/glass.html (after the merge). Code letters GL5. Branch `wip/geckospeach-glass-page`.
**Do not read this file before you listen: it says what the clips are.**

## 1. Questions

1. Is Glassvoice (a physical simulator moved by a small network, no neural vocoder) nearer to a person than our voice?
2. Did the training of 24 to 28 December bring our voice nearer to a person?

| kind | two clips of | setting |
|---|---|---|
| H | real readers of audio books: Hi-Fi TTS readers 6097 and 9017, one clip each | heard as people in both earlier tests |
| K | Kokoro-82M, voice am_michael | speed 1.0; 10 of 10 in `real.html` |
| P | Glassvoice "Pure 3D v25", speaker Thomas | the values of its own page, neural sharpener off |
| F | Glassvoice "Fast 3.2 MB v25", speaker Thomas | the same |
| O | our man 3 of today | homepage: rate 1.3, pitch 0.8 |
| S | man 3 with the new sound (`../../training-20261228/net/sound-period-0-leg21.bin`) | the same |
| B | man 3 with the new sound and the new rhythm (`rhythm-g144-1-leg6.json`) | the same |

14 clips, 14 sentences, order by chance. Answers: Robot 1, Mostly robot 2, In between 3, Mostly person 4, Person 5.

## 2. What the result will mean (written and pushed before any clip of this test was chosen or made)

One listener, a few clips: **a direction, not a proof.** A question with a missing answer has no result.
To avoid the faults of `which.html`: no single speaker decides if the test counts, and the answers of several clips are put together where the question permits it.

**Did the test work?** Mean of the four clips of H and K together.

| | result | meaning |
|---|---|---|
| T1 | under 3.5 | real readers and the best computer voice were not heard as people. No line below is used |
| T2 | 3.5 or more | the test worked. One low answer of four cannot stop it if the three others are high |

**Glassvoice against our voice.** g = mean of the four clips of P and F. o = mean of the six clips of O, S and B. A clear difference = 1 step or more of the five answers.

| | result | meaning | next work |
|---|---|---|---|
| G1 | g is clearly over o, and g is 4 or more | a physical simulator with a small network can sound like a person to this listener, and ours does not yet | take over its way: a larger network that reads the whole sentence, more speech |
| G2 | g is clearly over o, and g is under 4 | nearer to a person than ours, but not a person | test its ideas one at a time, in our engine |
| G3 | no clear difference | no reason from this test to take over its way | the experiments of our own list, the cheapest first |
| G4 | o is clearly over g | ours is nearer to a person | keep our way |

If P and F differ by 3 points or more (of 10), the page says which one was nearer to a person.

**The training.** Points from 2 to 10 for each kind. S or B is clearly over (under) O if it has 3 points or more more (less).

| | S against O | B against O | meaning | next work |
|---|---|---|---|---|
| V1 | over | over | the new sound is nearer to a person, with both rhythms | new sound to the homepage, after the independent check |
| V2 | the same | over | only the new sound with the new rhythm is nearer. The rhythm is probably the cause | repair the short weak vowels, then the rhythm to the homepage |
| V3 | over | the same, or under | the new sound helps, the new rhythm does not | only the new sound |
| V4 | the same | the same | no clear difference | no more hours of the same training |
| V5 | under, or the same | the same, or under (one of them under) | the training made it worse | keep the voice of today |
| V6 | under | over | the answers do not agree | nothing changes |

**The level of our voice.** o as above.

| | result | meaning |
|---|---|---|
| L1 | o is 4 or more | our voice was heard as a person in short sentences |
| L2 | o is 2 or less | our voice is still heard as a robot |
| L3 | between | our voice is between robot and person |

**Forecast [inferred], so that the result can surprise us:** T2, L2, V4. For G no forecast: nobody has listened.

## 3. The choice of the clips (rules written before the choice)

- **Texts, first form (03:47 UTC):** sentences of 5 to 12 words of the readers 6097 and 9017 only. The list had 43 rows and about 15 fitted, most of them very short questions of 5 or 6 words (1.5 s). Such clips are too short to judge a voice.
- **Texts, second form (03:48 UTC, after I had read that list, before any sound or measurement):** all readers of the "clean" and "other" dev and test files of Hi-Fi TTS, sentences of **7 to 12 words**. The other conditions are those of `../../natural-20261222/real/README.md`, section 3:
  a complete sentence with everyday meaning that ends with a full stop, a question mark or an exclamation mark; no name of a person, place or people; no old word or old word order; no quotation; nothing about violence, religion, illness or a private person; also no insult.
  Not used: a sentence of an earlier test. The list is put in a random order (seed 20261229). I read only the texts, in this order.
- **Texts, third form (03:52 UTC, after a first render of the second form, before any listening and before any measurement of quality):** sentences of **9 to 15 words**, all else the same. Reason: six of the 14 clips had only 1.2 to 1.5 s of speech, and by chance both clips of "Pure" were such short ones, while both of Kokoro had 3 s.
  Short clips are hard to judge, and the length must not go with the kind. So also: each kind gets one short and one long text.
  The list has 40 rows; 14 fit: rows 5, 9, 10, 11, 14, 15, 17, 20, 25, 27, 31, 34, 36, 37. So no choice is left. Some of these are not very plain ("billy", "hand-bag"); without them there are too few.
- **H:** the first text that fits of reader 6097 and the first of reader 9017, if the recording has 1.6 to 3.6 s of speech, a quiet background (30 dB under the speech), and one recogniser reads the whole text. Else the next one, and this file says why.
- **The 12 texts of the computers:** the other texts that fit, from any reader. Sorted by the number of signs, cut into six short and six long ones; each of K, P, F, O, S, B gets one of each by a shuffle with the same seed. So all texts are of the same sort, and the text does not say what is a computer.
- **One render for each clip.** No clip is left out or made again for its sound, its score or its words, only for a technical fault (no sound, a cut, a value that is not finite). A word that a voice says badly belongs to the voice.
- **Speaker of Glassvoice:** Thomas with the values of its page, because its author calls him a baritone, and the measurements of today used him. No change of pitch: the test is about the voice as its author gives it.

## 4. The preparation (one way for all clips)

`../../natural-20261222/real/finish.py`: mono, 48 kHz, filter 60 Hz to **11 kHz for all**, 0.30 s of silence at both ends, fades, -18 LUFS with one limiter, MP3 128 kbit/s, no tags, names by chance.
**Why 11 kHz and not 7.3 kHz:** Kokoro ends at 12 kHz, so 11 kHz is the highest band that all sources have. With 7.3 kHz the two readers had 6 of 10 in `real.html`, with the full band 10. The new sound of our training is quieter over 7.5 kHz, and the listener must be able to hear that.
All names have six letters by chance, and all files have the same format. The length of a file still depends on the sentence.
