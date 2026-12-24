# The one-minute test: which real people are heard as people? (started 2026-12-24)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/real.html (after the merge). Branch `wip/geckospeach-real`.
**Do not read this file before you listen: it says what the clips are.**

## 1. Question

In the last test (`../ladder2/README.md`, section 11) one listener on a phone loudspeaker heard no clip of 20 as a person, also not the real recording of the CMU ARCTIC speaker bdl. All our networks learn from CMU ARCTIC.
Three possible causes: (a) the reading: single sentences, read evenly for a machine; (b) the sound: 8 kHz band, old recording, quiet clips, phone loudspeaker; (c) a strict listener.
So three answers were too coarse; this test has five.

| kind | 2 clips of | band |
|---|---|---|
| A | bdl, the original recording, prepared as in the last test, other sentences | 7.3 kHz |
| B | a lively male reader of audio books (open corpus) | 7.3 kHz, the same filter as A |
| C | the same kind of reader | full |
| D | real people in conversation or free talk (if none is found: a second lively reader) | full |
| E | a good neural voice (Kokoro-82M, a US man) | full (this voice makes 24 kHz sound, so up to 12 kHz) |
| F | man 3 as on the homepage: rate 1.3, pitch 0.8 | full |

12 clips, 12 sentences, order by chance. Five answers: Robot 1, Mostly robot 2, In between 3, Mostly person 4, Person 5.
A switch "The voice wavers" for each clip was planned; it was withdrawn before anybody listened.

## 2. What the result will mean (written before any clip was made or measured)

Two clips for each kind: points from 2 to 10. One listener, two clips: **a direction, not a proof.**
- **Near person:** 8 points or more, and no clip under 3.
- **Robot:** 4 points or less, and no clip over 3.
- Else: **in the middle**.
- **Clearly under:** 3 points or more less than the other kind. A smaller difference means nothing.
- A kind with a missing answer has no result. Lines that need it give no result.

**The real people** (the first line that fits):

| | result | meaning | next work |
|---|---|---|---|
| R1 | none of A, B, C, D is near person | the loudspeaker, or strict answers. If all four are "robot", this is clear | no decision about the voice. Compare by pairs (which of two is more like a person?), and with headphones |
| R2 | B near person; A not near person and clearly under B | the speech that we learn from is the limit (band and loudness are the same in A and B). Clear if A is "robot" and B, C and D are all near person; else a sign | change the teacher: train with lively connected reading |
| R3 | C near person; B not near person and clearly under C; A not near person | the band is a cause | a wide band in training and in the engine; then ask about A again in the full band |
| R4 | D near person; A, B and C not near person | reading aloud itself is heard as a machine | a teacher with free talk, not with reading |
| R5 | A near person, and at least one of B, C, D also | the bad result of the recording in the last test came from the test (quiet, 16 machine clips of 20, three answers), not from bdl | keep the teacher for now; the work is on the distance between F and A |
| R6 | all others | no clear pattern | more clips of the two kinds that are nearest to a decision |

**The computers:**

| | result | meaning |
|---|---|---|
| E1 | E near person | a machine can pass with this listener and this loudspeaker, so the aim is possible |
| E2 | E not near person, C and D near person | this listener hears more than good neural voices give; "Person" is then a hard aim, and the points of E are the aim |
| E3 | all others | nothing can be said about E |
| F1 | F near person | our voice passes for single short sentences; use longer texts |
| F2 | F not near person and clearly under A | our engine, network or timing loses something that the teacher has: work there also |
| F3 | F not near person, and not clearly under A | F is about as good as its teacher: the teacher is the limit, if R2 also says so |

The end of the page and `count.mjs` use exactly these rules (`geckopeach/real/code.js`).

## 3. The choice of the clips: rules (written before any sound or measurement)

- **Texts:** a complete sentence of 5 to 15 words that ends with a full stop, a question mark or an exclamation mark; everyday meaning; no name of a person, place or people; no old-fashioned word or word order; no number in digits, no quotation inside; nothing about violence, religion, illness or a private person.
- **Sound:** 2 to 5 s of speech; no music and no other voice; a quiet background (the level between the words is at least 30 dB under the speech; 25 dB for free talk); a speech recogniser reads the whole text, so no word is cut; at least 0.05 s without speech at both ends in the source.
- **Way:** a program makes the list of sentences that fit by form (length, end mark, no capital letter inside, no digit). The list is put in a random order (seed 20261224). I read the texts only, in this order, and take the first ones that fit the rule. Then the sound is measured. If it does not fit, the next text is taken, and this file says why. Nobody can listen here, so no clip is taken or left for how it sounds.
- **A:** from the test sentences T20 of bdl, without the eight sentences of the last test and of older listening files.
- **B and C:** Hi-Fi TTS readers 6097 and 9017 (men, "clean" part, their dev and test files). B has one clip of each reader, and C has one clip of each reader. So the two kinds have the same readers, and only the band is different.
- **E and F:** the texts are the next four in the list of the readers, two for E, then two for F. So the text does not say what is a machine. (The texts of A are from CMU ARCTIC and can sound a little older.)
- **D:** any corpus with a licence without NC and ND, sound of 24 kHz or more, free talk. Men if possible.
- E: voice and speed are the normal ones (speed 1.0). F: one render, seed 0. No second try for the sound; only for a technical fault.

## 4. The preparation (one way for all clips)

Mono, 48 kHz, high-pass at 60 Hz; A and B also low-pass at 7.3 kHz (the linear filter of the last test). 0.30 s of silence, the speech, 0.30 s of silence, fades of 30 ms. Loudness -18 LUFS (ITU-R BS.1770) with the same limiter for all clips, peak under -1.5 dB. MP3 128 kbit/s, no tags, names by chance.

## 5. The clips as they are [measured 2026-12-24]

| clip | file | source | sentence | speech, s | LUFS in the MP3 | limiter, most dB | licence |
|---|---|---|---|---|---|---|---|
| A1 | qmjggq.mp3 | CMU ARCTIC, bdl, b0063 | He boiled himself some coffee and sat down to wait. | 2.6 | -18.4 | 2.6 | CMU licence with notice |
| A2 | mvbdpg.mp3 | CMU ARCTIC, bdl, b0073 | With these arguments he convinced himself that he should go on alone. | 3.17 | -18.4 | 1.2 | CMU licence with notice |
| B1 | nfgqpb.mp3 | Hi-Fi TTS, reader 6097, 13418/shortstories_10_gaskell_0721 | And the more frightened she grew, the worse she got on. | 2.83 | -18.5 | 1.3 | CC BY 4.0 |
| B2 | vmjbdn.mp3 | Hi-Fi TTS, reader 9017, 15482/zarathustra_37_nietzsche_0007 | But how did it turn out with me? | 2.4 | -18.5 | 4.1 | CC BY 4.0 |
| C1 | hkkjdc.mp3 | Hi-Fi TTS, reader 6097, 14843/bambatse_05_haggard_0102 | Shall we get on the horses and catch him? | 1.85 | -18.4 | 0 | CC BY 4.0 |
| C2 | kwvkts.mp3 | Hi-Fi TTS, reader 9017, 13130/dartagnan01_33_dumas_0298 | He might fail, but something must be left to chance. | 2.81 | -18.5 | 5.9 | CC BY 4.0 |
| D1 | hjgwzn.mp3 | EdAcc, validation, speaker EDACC-C32-B, file 3, row group 2, row 85 | Well, I didn't really enjoy it though. | 2.53 | -18.5 | 0.1 | CC BY-SA 4.0 |
| D2 | vwmtkb.mp3 | EdAcc, validation, speaker EDACC-C50-A, file 4, row group 13, row 24 | Let's be honest, like everything when you were younger was good. | 2.96 | -18.4 | 1.2 | CC BY-SA 4.0 |
| E1 | sjmcvq.mp3 | Kokoro-82M v1.0, voice am_michael, speed 1.0 | And why was the air in this deep place so fresh? | 2.61 | -18.4 | 3.3 | Apache-2.0 (model) |
| E2 | cmwwzk.mp3 | Kokoro-82M v1.0, voice am_michael, speed 1.0 | How, then, did the crocodile get out? | 1.88 | -18.4 | 2.3 | Apache-2.0 (model) |
| F1 | gdzqtw.mp3 | man 3 of the homepage, rate 1.3, pitch 0.8, seed 0 | And, as a matter of fact, he got it at last. | 1.93 | -18.4 | 2.1 | our own |
| F2 | qcjcpv.mp3 | man 3 of the homepage, rate 1.3, pitch 0.8, seed 0 | The crowd, meanwhile, looked on with awe and wonder. | 2.02 | -18.4 | 4.0 | our own |

- Two speech recognisers (Whisper small.en, Parakeet) read all the words of 11 clips. In D2 Parakeet reads all words, Whisper reads "every time when you're younger, it was good" for "everything when you were younger was good": fast free talk, not a cut.
- Sound reaches up to: A and B 7.3 kHz, C 19 to 20 kHz, D 12 kHz, E 12 kHz, F 12 to 15 kHz [level 65 dB under the strongest part]. So "full" is the full band of the source.
- Sources and scripts of the choice: `/home/user/wt-diff-dl/real/` (not in the repository). `finish.py` makes the clips from `src/`.

### Where the work did not follow section 3 [decided after the first look at texts and lengths, before anybody listened]

- **Shortest speech 1.85 s, not 2 s.** Rate 1.3 is fast, and the 2 s of the rule were in the files with their silence. C1 has 1.85 s, E2 1.88 s, F1 1.93 s. Each clip has 2.6 to 3.9 s with its silence.
- **E and F:** the list of the readers 6097 and 9017 had only two more texts that fit (they are E1, E2). F took the next ones from reader 92 of the same corpus (text only). "Was the world turned upside down?" was left out: 1.5 s at rate 1.3.
- **D, order of the work:** EdAcc has no punctuation and many turns that start inside the flow. So a program first took turns with sound over 11 kHz, 20 dB lower level at both ends, and 2 to 5.6 s; then I read the texts in the random order, one for each speaker. First I tried two men with US English: one has only 8 kHz of sound, the other has no turn that fits.
  So D is one man from England and one man from Ireland; all other clips are US English. Left out for the text: a riddle, names of places, products and films, half sentences. Left out for the sound: "Oh, do you listen to any podcasts" (a pause of 3 s inside).
- **D, ends:** at the start of D2 and at the end of D1 the source has almost no room. The words are whole, but the fades there are short (10 ms).
- **A, left out:** names; "He was sure, now, of but few things", "Something about it seemed to fascinate him, to challenge his presence" (old word order); two sentences about a fight; two under 2 s.

## 6. Limits known before the test

- Nobody has listened to the clips, only programs. Whether the readers are "lively" is not measured; the choice of the readers 6097 and 9017 came with the task.
- **A and B differ in more than the reading:** the voice, the microphone, the noise. B is taken from inside a connected story; A is a single sentence.
- D has the sound of an internet call (coding and noise removal), another accent, and everyday words. If D is heard as a person, the words can be the reason.
- The texts of B, C, E and F are from old books. This can make all of them a little strange, but equally.
- Man 3 learned from several speakers of CMU ARCTIC; bdl is one of them.
- The limiter takes at most 6 dB from the peaks (C2 the most).

## 7. Licences: what was read, and where (2026-12-24)

| source | read at | what it says |
|---|---|---|
| Hi-Fi TTS | data card https://huggingface.co/datasets/MikhailT/hifi-tts (a copy; the source openslr.org/109 cannot be reached from here) | `cc-by-4.0`; from public domain audio books of LibriVox |
| EdAcc | data card of the makers, https://huggingface.co/datasets/edinburghcstr/edacc | "Public Domain, Creative Commons Attribution-ShareAlike International Public License (CC-BY-SA)", link to version 4.0. The two clips stay under CC BY-SA 4.0 |
| Kokoro-82M | https://huggingface.co/hexgrad/Kokoro-82M and the ONNX copy of onnx-community | Apache-2.0 |
| CMU ARCTIC | as in `../ladder2/README.md`, section 9 | free use with the notice. The licence file of bdl itself is still not read |

Not used: Common Voice spontaneous speech (CC0; the open copy has no English), Expresso (NC), DailyTalk (CC BY-SA, but "for academic use", and played scenes), DisfluencySpeech (Apache-2.0; one person plays telephone talk again, so it is not free talk), AMI (CC BY 4.0, but only 8 kHz of sound), YODAS2 (CC BY, but the card gives no names for the credit), otoSpeech (behind a login).

## 8. The page, the code, how to count

- `../../../real.html`, `../../../real/` (`code.js` order, code and the rules of section 2; `key.js` the key; `count.mjs`; `test.mjs`; `clips/`).
- The code has the number of the visit (so also the order), the way of listening, and the answer for each clip. Two clips of one kind are never side by side.
- Read a code: `node geckopeach/real/count.mjs GL3-XXXXX-XXXXX-XXXXX`.
- One pass by program with the full sound: 43 s, with some repeats of the test. With about 1.5 s for each answer and the first and last screens: about one minute [estimate].
- **Not tested:** a real iPhone, Safari, VoiceOver, a person.

## 6. Result (the owner, 2026-12-24, about 19:41 UTC, phone loudspeaker, code GL3-MVN6B-2PSDM-J0ADC)

| kind | points of 10 | by the rules of section 2 |
|---|---|---|
| A the speaker that we learn from (bdl), band to 7.3 kHz | 9 | near person |
| B lively readers, same band | 6 | in the middle |
| C the same readers, full band | 10 | near person |
| D talk in an internet call | 9 | near person |
| E Kokoro, a neural voice | 10 | near person |
| F man 3, homepage | 2 | robot |

- **R5:** the bad result of the recording in the ladder came from that test, not from `bdl`. The teacher stays. The search for another speaker was stopped after this result.
- **E1:** a computer can pass with this listener and this loudspeaker.
- **F2:** our own work loses something that the teacher has. The distance is 7 of 8 possible points.
- **The ladder of 18:56 UTC cannot say which of our steps loses it**, because its answers were low for all steps, the recording included. Its steps must be heard again among people, at this level and with these five answers.
- One listener, two clips for each kind: a direction, not a proof.
