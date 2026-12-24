# Geckopeach: a measure that hears what the owner hears (2026-12-22)

Question: which automatic measure puts our voice far from a person, as the owner does, and can train the engine? Which property makes the machine sound?
Rules (pushed before the first score), scripts, tables: `geckopeach/research/natural-20261222/ear/` on the branch `wip/geckopeach-ear`:
https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/natural-20261222/ear
Nothing in `geckopeach/src` changed. No person listened to the new sounds. The owner's words about the live man are the only ground truth.

**Later, 2026-12-24: tested against ratings by people** (Blizzard Challenge, ttsds). The measure stays as it is, but differences under about 10 points (x 100) need a person (check on fresh files: `CHECK.md` there). Record and limits:
https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/natural-20261222/judge

## 1. Short answer

1. **A measure: `ear.py`.** It scores a folder of WAV files. 0 = real recordings, 1 = our live voices. It is the mean of four parts: the distance of each 20 ms frame to the nearest frame
   of seven real speakers in two layers of the open speech model WavLM base+ (`near6`, `near9`), a detector of damaged real speech (`fault7`), and UTMOS22.
2. **It agrees with the owner.** Our live man 1.03 +- 0.03 and woman 0.96 +- 0.04, Kokoro -0.19 to 0.04, eSpeak NG 1.7 to 2.0, the hiss repair +0.05 +- 0.01 (a small step, and not an improvement).
   It separates our clips from real clips without an error (AUC 1.00). (measured; 24 clips for each system)
3. **The machine sound is in the spectral envelope of the voiced sounds, under 2.5 kHz, during the whole sentence.** The real envelope in the voiced sounds of our man closes 76 to 95 % of the
   gap. Exchange of the pitch contour, the voicing and breath part, or the mean spectrum (tone colour) closes almost nothing. (measured, 12 sentences for each of 2 speakers)
4. **The source is a second fault, hidden behind the first.** A real voice with our kind of source (regular LF pulses) is already at 0.54 +- 0.02. So a better source alone does not help now, and a better
   envelope alone will stop at about that value. (first part measured, second part inferred)
5. **It must not be used alone or on a free waveform.** Added noise at -40 dB can take the WavLM parts to 0.1 to 0.3. It also does not check the words.

## 2. Ranked list of systems

| system | ear | near6 | near9 | fault7 | UTMOS22 part |
|---|---|---|---|---|---|
| Kokoro-82M, 4 voices | -0.19 to 0.04 | -0.09 to 0.02 | 0.00 to 0.06 | -0.55 to -0.06 | -0.18 to 0.19 |
| real speech, 7 speakers (each out of its own reference) | -0.07 to 0.07 | -0.12 to 0.06 | -0.09 to 0.09 | -0.14 to 0.13 | -0.07 to 0.07 |
| Kitten TTS nano, man / woman | 0.03 / 0.16 | 0.05 / 0.03 | 0.06 / 0.10 | -0.06 / 0.13 | 0.07 / 0.32 |
| LibriSpeech (other rooms and microphones) | 0.40 +- 0.02 | 0.40 | 0.30 | 0.30 | 0.68 |
| **woman now** | 0.96 +- 0.04 | 0.99 | 0.94 | 0.99 | 0.96 |
| man before the hiss repair | 0.98 +- 0.03 | 1.00 | 1.04 | 0.99 | 0.92 |
| **man now** | 1.03 +- 0.03 | 1.01 | 1.06 | 1.01 | 1.04 |
| less robotic: A2, C, D, B, E | 1.03, 1.06, 1.11, 1.12, 1.20 (+- 0.05 or 0.06) | 0.99 to 1.08 | 1.06 to 1.21 | 0.98 to 1.03 | 1.05 to 1.51 |
| man of 12-21 / 12-16 | 1.21 / 1.22 | 1.16 / 1.17 | 1.35 / 1.39 | 1.05 / 1.01 | 1.21 / 1.27 |
| man of 12-15 (first version) | 1.69 +- 0.05 | 1.33 | 1.93 | 1.17 | 2.27 |
| eSpeak NG, man / woman | 1.72 / 2.00 | 1.35 / 1.45 | 1.42 / 1.47 | 1.39 / 1.52 | 2.66 / 3.47 |

- The work from 12-15 to 12-22 closed about 40 % of the man's distance (1.69 to 1.03). The joint step gave 0.2. The rest is not closed.
- The less robotic versions are not nearer to a person in this measure. The owner has not judged them, so this is not a verdict.
- In raw values UTMOS22 has the same problem as before: our man 3.5, real speech 4.3, real speech with a pulse-train source 3.6 (with our common noise floor). It ranks correctly but its scale is short.

## 3. Which measures pass

Seven rules: T1 ours far (AUC 0.95), T2 Kokoro near, T3 the hiss repair small, T4 eleven faults in the correct direction, T5 no cheap change closes more than 10 % of the gap, T6 LibriSpeech near, T7 eSpeak far.

| measure | rules | separation d' man / woman | fails | CPU s for 1 s of speech | gradient |
|---|---|---|---|---|---|
| near9 (WavLM layer 9, nearest real frame) | 7 | 4.4 / 3.6 | (T5 only just: -0.09) | 0.2 to 0.35 | yes |
| **mean of near6, near9, fault7, UTMOS22 = ear** | 7 | 7.5 / 6.8 | (T6 only just: 0.40) | 0.4 to 0.5 | WavLM parts: 0.5 |
| near6 | 6 | 6.4 / 6.2 | T5: strong noise closes 20 % | as near9 | yes |
| fault7 (real speech against real speech with one fault; no TTS in the fit) | 6 | 3.7 / 3.7 | T5: faster speech closes 12 % | as near9 | yes, but see section 5 |
| SCOREQ (synthetic, no reference) | 5 | 3.7 / 5.0 | faster speech -16 %; LibriSpeech 0.76 | 0.16 | in principle (ONNX here) |
| UTMOS22 | 5 | 5.7 / 4.4 | the hiss repair (11 % worse); LibriSpeech 0.68 | 0.19 | in principle (ONNX here) |
| AASIST (anti-spoofing, ASVspoof 2019) | 3 | 1.5 / 2.8 | noise at 10 dB closes 85 %; repair 24 % | 0.10 | in principle |
| wav2vec2 deepfake classifier (Deepfake-audio-detection-V2) | 1 | 0.5 / 0.3 | almost all | 0.17 | in principle |
| our own classifier, real against other TTS voices | 0 to 2 | -2.7 to 1.7 | almost all | as near9 | yes |

- **A classifier "real against machine" is the wrong tool here.** With speakers, sentences and engines held out, it learned the recording room of the corpus, not the voice: it called our man more real than
  real speech in most layers. A detector that learned from faults in the same recordings does not have this problem.
- Frechet distance of a whole set of sentences (layer 6): real speakers 0.6 to 1.2, LibriSpeech 1.6, Kokoro and Kitten 1.1 to 2.3, our man 6.9 and woman 6.4, eSpeak 7.3 to 7.7. It also sees a lack of variety, which the
  nearest-frame distance does not. It needs about 60 sentences for one number.
- **Honest limits of the choice:** I looked at about 30 measures and 162 combinations on the same material. On each half of the sentences alone, no combination passed all rules in both halves:
  the ear fails T5 in one half by a small amount (faster speech -11 %). The thresholds are my choice.
- **Fresh check after the choice:** three ARCTIC speakers that no step had used (30 sentences each; a US woman, a Canadian man, a German man; origins are from memory): 0.00, 0.08, 0.06. New faults, change of ear in real speech:
  a 30 Hz ring modulator (the film dalek) +0.63 and +0.64, a comb filter as in a metal tube +0.30 and +0.32, pitch range at 20 % +0.59 and +0.54, envelope held for 40 ms +1.12 and +1.32. New cheats on our voice (rough pitch, dull tilt, babble, reversed speech):
  all are worse, +0.03 to +1.2. (each 15 clips for 2 speakers or voices)
- **near6 and near9 are deaf to the source.** The ring modulator moves them by 0.0 to 0.1, a pulse train by 0.02 to 0.06, a constant pitch by 0.03 to 0.07. For these, fault7 and UTMOS22 do the work. This is the reason to
  keep four parts, although near9 alone passes the seven rules.

## 4. What gives our voice away

Hybrids in World of our voice and a real recording of the same sentence, 12 sentences, bases bdl (man) and slt (woman). Each mixture was also made with a second human in our place.

**Share of the gap between our voice and the real voice** (mean over all orders of exchange; man / woman):

| measure | envelope | voicing and breath | pitch contour | timing |
|---|---|---|---|---|
| near6 | 83 +- 5 / 80 +- 6 % | 2 / 2 % | 6 / 5 % | 10 +- 1 / 13 +- 2 % |
| near9 | 77 +- 6 / 73 +- 7 % | 1 / 2 % | 1 / -1 % | 20 +- 2 / 26 +- 2 % |
| fault7 | 61 +- 5 / 71 +- 15 % | 6 / 6 % | 1 / -1 % | 33 +- 5 / 24 +- 7 % |
| UTMOS22 | 75 +- 7 / 74 +- 13 % | -5 / 5 % | -2 / -6 % | 32 +- 2 / 27 +- 4 % |

- **Control:** our envelope in the real voice costs 0.81 to 1.43 of the gap in these four measures. The envelope of a second human costs -0.19 to 0.50.
- **Voiced sounds carry it.** The real envelope in the voiced frames only: 94 to 95 % of the gap closes in near6 and near9, 76 to 88 % in the other two.
- **Bands** (real band into our voice, near6, man / woman): under 1 kHz 50 / 42 %, 1 to 2.5 kHz 41 / 33 %, 2.5 to 4 kHz 15 / 10 %, over 4 kHz 14 / 17 %. fault7 and UTMOS22 see no gain from single bands (they hear the seam). Only the full
  envelope helps in all four.
- **Slow and fast part:** the part of the envelope that changes slower than about 100 ms closes 59 to 80 % in near6 and near9. So the main fault is where the resonances are and which way they go in each sound, not a fine flutter.
- **Mean spectrum:** a match of the long-term spectrum closes 13 / 4 % at best and is worse in UTMOS22 and fault7. An equaliser cannot repair this.
- **No single global change of our envelope helps:** sharper or flatter resonances, all resonances 4 or 8 % higher or lower, more or less movement: the best is -0.06 +- 0.01 (man, sharper by 1.25; the woman does not
  confirm it), all others are zero or worse. (12 sentences)
- **Time regions** (near6, 24 sentences): vowels take 56 % of the time and 56 % of the gap. /l r w y/ are the worst for each frame (9 % of the time, 12 to 13 % of the gap). The 20 ms at the boundaries have 37 to 38 % of the gap in 36 % of the time.
  So the fault is everywhere; it is not at a few bad places. (Word errors behave differently: they come from the boundaries, docs/geckopeach-swap2-20261222.md.)
- **Source:** with everything else real, our kind of source gives 0.54 +- 0.02, a pulse train 0.38, constant pitch 0.46, World alone 0.27. UTMOS22 alone puts real speech with our source at 1.49, worse than our live voice.
  The exchange in World cannot test the shape of our real pulse, so the source share in the table is a lower limit.

## 5. How it can be cheated

- **By the gradient on a free waveform:** 60 steps, added wave at -40 dB: near6 falls from 1.2 to 0.1 to 0.2 and near9 from 1.4 to about 0.3; fault7 falls to -3 when it is in the loss. UTMOS22 changes by 0.2 or less. (2 clips; probably not audible, not heard.) So the
  gradient must go into the values of the engine (tract shapes, times, pulse), never into samples or a free filter. A static 24-band filter closes 18 to 36 % of near6 and makes UTMOS22 worse by 0.4 to 0.6.
- **By real sounds with the wrong words:** a nearest-frame distance does not know the text. It needs a recogniser loss beside it. (inferred; real speech in reverse does not pass, 1.7 to 1.8)
- **By reward under zero:** Kokoro is under 0 in fault7. Cut each part at 0 in a loss.
- **By strong noise:** near6 alone falls 0.2 with noise at 10 dB. The full ear rises by 0.7.

## 6. Use

- For a search without a gradient: `ear.py` on 20 to 30 sentences, about 0.5 CPU s for each second of speech, with word errors and the hiss limits as before. The SE is about 0.03 to 0.05 with 24 clips, so differences under 0.1 need paired clips.
- For a gradient: `parts()` in `ear.py` (JAX): near6 + near9 first, plus the words. A gradient costs 0.45 to 0.55 CPU s for each second of speech. The engine must also be differentiable (not made here).
- Do the envelope of the voiced sounds first: targets and paths of the first two or three resonances for each sound and context, learned from real speech with this distance. Then the source.
- **Most useful next check: the owner's order of the versions in `clips/ear-1.mp3`** (README, section 6). It tells how much weight the source must have. Now this weight is my choice (equal parts).

Licences (from the sources): CMU ARCTIC through https://huggingface.co/datasets/MikhailT/cmu-arctic (card: MIT; CMU: free licence); LibriSpeech CC BY 4.0; WavLM base+ CC BY-SA 3.0; UTMOS22, SCOREQ, AASIST MIT; the deepfake
classifier Apache-2.0; Kokoro-82M and Kitten TTS Apache-2.0. `ear-ref.npz` holds projected model features of 9000 frames, no audio.
