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

## 5. The clips as they are [measured on the MP3 files; `clips.json`, `check.json`]

| clip | file | sentence | speech, s | LUFS | limiter, most dB | pitch, Hz | 7.5 to 11 kHz, dB | words: Parakeet; Whisper small.en |
|---|---|---|---|---|---|---|---|---|
| H1 | rjqpnk.mp3 | Is there any man here who will make place for her? | 2.13 | -18.4 | -0.0 | 140 | -25.6 | all; all |
| H2 | mfhbnh.mp3 | No, but I have just met with a terrible adventure! | 3.48 | -18.4 | 0.1 | 142 | -28.7 | all; all |
| K1 | hrcnqh.mp3 | At last it came, revealing a landscape blind with snow. | 3.55 | -18.4 | 3.5 | 117 | -21.5 | all; all |
| K2 | hgwtpf.mp3 | If not in good walking condition, this would be much the better plan. | 4.11 | -18.5 | 2.1 | 120 | -21.7 | all; all |
| P1 | jzcxpc.mp3 | She got her hand-bag, an umbrella, with an impassive face. | 2.33 | -18.5 | -0.0 | 197 | -30.0 | "She got her handbag umbrella with an impassive face."; "She got her head back in umbrella with an impassive face." |
| P2 | whxfpr.mp3 | The other, without flinching, lowered and raised his head slowly. | 2.32 | -18.5 | -0.0 | 201 | -22.3 | all; all |
| F1 | tppztc.mp3 | Of course, what is she to do to keep up? | 1.36 | -18.5 | 2.0 | 138 | -21.0 | "Of course, what is she did?"; "Of course, what history did you keep up with?" |
| F2 | jjbggw.mp3 | Water may be got at the station, and the billy boiled right away. | 2.43 | -18.4 | 1.0 | 152 | -34.3 | "Water may be got at the station and the billy ball right away."; all |
| O1 | gzbbtv.mp3 | You may not find another so favourable, so humane. | 2.46 | -18.5 | 2.7 | 82 | -33.4 | all; all |
| O2 | rxpgcd.mp3 | Enough, however - the world grew older, and the dream vanished. | 2.6 | -18.5 | 3.4 | 85 | -36.2 | all; all |
| S1 | khfrgz.mp3 | All the money there was in the bank, or what? | 1.7 | -18.5 | 3.8 | 87 | -45.0 | all; all |
| S2 | ffdxnm.mp3 | The same is of course true of those who live in water, air or ether. | 2.75 | -18.4 | 0.9 | 82 | -37.0 | all; all |
| B1 | hqmzsv.mp3 | It was in her veins, in her bones, in the roots of her hair. | 2.66 | -18.5 | 4.0 | 91 | -39.7 | all; "It was in her veins and her bones, in the roots of her hair." |
| B2 | zcrmsf.mp3 | She scrubbed hard, snuffling all the time, and talking volubly. | 2.89 | -18.4 | 5.0 | 88 | -36.0 | all; "She scrubbed hard, snuffling all the time and talking fallibly." |

- H1: Hi-Fi TTS, reader 6097, `14843/bambatse_03_haggard_0052`. H2: reader 9017, `13130/dartagnan01_38_dumas_0037`. The other texts come from readers 92 and 6097 of the same files.
- 12 renders with the third form of the texts, one for each clip; the clips of the second form (section 3) were all put away before. No clip was made again or left out for its sound. All clips have silence at both ends and nothing over 11.5 kHz (at least 87 dB under the whole).
- S and B come from the research engine (`say.mjs`), O from the two files of the homepage. A test sentence (k1) of S and B is byte for byte that of the safety test in `../../training-20261228/`; the two engines agree for man 3 of today (k1: correlation 0.999999).

## 6. The page and the tests

- `geckopeach/glass.html`, `geckopeach/glass/` (`code.js` rules, `key.js`, `count.mjs`, `test.mjs`, `results.txt`); shared: `geckopeach/real/`. Read a code: `node geckopeach/glass/count.mjs GL5-...`
- `test.mjs`: all checks pass (measured). One pass with the full sound of all clips takes 50 s, plus the time to think. Three of my own expected values in this test were wrong at first (L3 where section 2 gives L2); the rule was not changed.
- All 177,147 sets of points for the five computer kinds (with three values for the people) give exactly one line T, G, V and L.
- `listener.mjs`, a listener by program (hidden value for each kind, chance for each clip; SD 0.7, and in brackets 1.2). The right line comes in:

| true state | right line | in % of 4,000 tests |
|---|---|---|
| all physical voices are robots | G3; V4 | 98 (88); 93 (73) |
| Glassvoice in between, ours a robot | G2 | 88 (61) |
| Glassvoice a person, ours a robot | G1 | 98 (82) |
| the training helps by 2 steps, both rhythms | V1 | 73 (50) |
| the training helps by 1 step, both rhythms | V1 | 15 (13): V4 comes in 52 (47) |
| only the new rhythm helps, by 2 steps | V2 | 81 (58) |
| the readers are heard only as well as bdl was | T2 | 99 (93) |

So G can be read for a clear difference. **V4 does not prove that the training did nothing: a small gain is usually not found.** V1 to V3 should be read as "something changed".

## 7. Limits known before the test

- One listener. The owner knows the sound of our man 3, so six of the 14 clips can be recognised as him. This can pull all six down, and it can hide a gain of the training.
- **Pitch:** Glassvoice Pure speaks at about 200 Hz, high for a man; Fast at about 145 Hz; ours at 82 to 91 Hz; the readers at 140 Hz. A strange pitch can decide the answer. The test is about the voices as they are, so a bad result for Pure is not a proof against its method.
- F1 loses words ("is she to do to keep up" is not read by either recogniser), P1 loses "an". This belongs to the voice, but a listener can call it a robot for that reason.
- The new sound is quieter over 7.5 kHz (S1: 45 dB under the whole); a phone loudspeaker can hide this.
- Speech from 1.4 to 4.1 s; Kokoro is the slowest voice (3.6 and 4.1 s), F1 the shortest clip.
- The page https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/glassvoice-first/ is already public and names the voices. A listener who used it knows how Glassvoice sounds. No sentence is the same.
- No test on an iPhone, with VoiceOver, or in Safari. **No person has listened to any clip.**

## 8. Side by side page

https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/glassvoice-1/ (after the merge): six short sentences by Kokoro, Glassvoice Pure and Fast, our voice today, with the new sound, and with the new sound and rhythm. 36 clips at -20 LUFS (+- 0.1), one limiter; made by `../snapshot.py`. It asks for the blind test first.

## 9. Licences

Hi-Fi TTS: CC BY 4.0. Kokoro-82M: Apache 2.0. Glassvoice: MIT; a part of its training speech, Meta Expresso, is CC BY-NC 4.0 (read by the licence study of 29 December). We publish clips for a comparison with credit; no weights and no program of Glassvoice are on our site.

## 10. Repeat

`python3 texts.py` (list), `python3 choose.py` (kinds), `python3 texts.py 9 14 <work>/src` (readers), `sh render.sh <work> <glassvoice> <file:///.../geckopeach/src/ of wip/geckospeach-ci>` (12 renders),
`python3 ../../natural-20261222/real/finish.py <work> glass . 11000` (clips, key), `python3 check.py`, `node geckopeach/glass/test.mjs`.

## 11. Independent check (29 December, 04:04 to 04:20 UTC, by an agent that did not make the page)

All measured; no person listened. Own programs: the comparison, the renders of Glassvoice (its real page) and of O (our real homepage), the search for the readers, the rules, the visits. **Not independent:** S and B were made again with `say.mjs`, Kokoro with `kokoro.py` of this record.
- **Key:** all 14 clips were made again and compared with the MP3 files of the page (80 Hz to 9 kHz). Correlation: readers 1.0000 (found again by text in the data set), Kokoro 0.994 and 0.997, Glassvoice Pure 1.0000, Fast 0.997 and 0.9995, O 0.990 and 0.995 (taken from the loudspeaker path of the homepage in Chromium), S and B 0.986 to 0.9995.
  The rest below 1 is probably the limiter [inferred]. The two networks of S and B are byte for byte those of the results branch.
- **Side by side page:** all 36 clips compared in the same way: 0.982 to 1.0000. The clips `today` and `sound` have the same rhythm, but are not the same sound (0.88 to 0.93).
- **Sharpener off:** the real page of Glassvoice in the modes "hd" and "fast" never asked for the file of the sharpener (`phys_refine_int8.bin`); in the mode "studio" it did. The clips P1 and P2 agree with "hd" (1.0000) and not with "studio" (0.77 and 0.84).
- **Loudness and band:** -18.4 to -18.5 LUFS; all end at 11.0 to 11.3 kHz. Under this limit the voices differ: from 7.5 to 11 kHz O, S and B have -33 to -45 dB, the readers -26 and -29 dB. Without the sound under 400 Hz (as on a small loudspeaker) the clips lie between -20.7 and -23.2 LUFS.
- **Rules:** a second version of section 2, written from its tables only, gave the same lines for 400,000 sets of answers, missing answers included. Section 2 is the same as in commit 3d53b297b.
- **Page:** two full visits (touch at 390 x 664; keyboard only at 320 x 568, dark): nothing told the kind before the end, no answer was possible before the end of a clip, the code held the right answers, no other host, no error.
- **Repaired:** the credit for CMU ARCTIC and Kokoro at our own voice on `glass.html`.
