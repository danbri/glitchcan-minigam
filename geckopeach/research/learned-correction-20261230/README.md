# A learned correction of the engine's sound, for new sentences (started 30 December 2026, 18:00 UTC)

Branch `wip/geckospeach-correction`. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

**What this is, said honestly: a correction after or inside the tube that a network learned is not physics.** The physical engine still makes the sound (folds, tube, nose, hiss). A small network then changes the size and the time structure of its parts. If it works, the voice is "a physical engine, corrected by a small network", not a better model of a throat.

**Answer (30 December 2026, 22:06 UTC, section 9): yes, by the rule.** A network of 136,464 numbers that corrects each pulse of the folds and the noise gives back half of the man's loss of opinion on 24 new sentences (share 0.50, inside the engine 0.57), and from plain text UTMOS22 goes up by 0.20 and NISQA by 0.14. It is an option of the engine, off by default. The owner has not listened yet.

**An independent check ([check.md](check.md), the same day) repeated the gain on 16 other sentences and from text, and repaired one fault: over 7.3 kHz the correction was 11 dB too loud in the page.** The numbers below are from before this repair; the scores do not hear that range. From text the words are perhaps a little less clear in loud noise (+3.4 points of wrong words, SE 2.1, seven noises), not equal as section 8 says.

## 1. Question
Can a small network know a correction of our sound for NEW sentences, and from plain text? Does this bring back a clear part of the naturalness that the man loses between the teacher and our engine?

Known (M, [constants.md](../part-of-the-engine-20261230/constants.md), [groups.md](../part-of-the-engine-20261230/groups.md)): a filter of 24 numbers each 10 ms, fitted to the teacher's own sound of the sentence, gives back 0.48 of the loss of opinion; at the speed of the mouth 0.24; free pulses 0.36. Those fits copy a part of the answer. They say nothing about a voice that speaks new texts. The free pulses could not be known from the controls (5 % of their power).

Why it is cheap: the engine stays frozen. Its sound is made once for many sentences. Then only the correction learns, and no gradient goes through the tube.

## 2. Data
- Teacher: Kokoro `am_michael` (Apache-2.0). No recording of a person.
- **Learning:** 371 sentences of the ARCTIC texts (his sound is on the machine) and about 900 free sentences (Common Voice, CC0). Aim: 75 to 90 minutes.
- **Choice:** 24 other free sentences (`v01` to `v24`). They choose the arm and the step at which learning stops.
- **Test:** the 24 sentences of `groups.md` (`g01` to `g24`). One test, at the end. No program reads them before that.
- No text of one group is in another group.
- Our sound: the engine of this branch (`people-live` engine with `lastValve`, the plain man, no rules for the folds), with the teacher's times, closings and stops, as in `groups.md`. Each sentence two times: with the **true picture** and with the **picture of the text network T** at the teacher's times. For each: the voice part alone (all noise off) and the noise part alone, with two noises. Voice part + noise part = the whole sound, because the tube is linear in its sources; I check this.

## 3. Arms
All networks: the same trunk (layers of 128 over time), under 300,000 numbers at 8 bits. Input each 10 ms: the picture (40), the tracks that drive the engine, pitch, voiced or not, time since the voice started and until it ends. No input comes from the teacher's sound except the true picture.

| arm | what it corrects | how it learns |
|---|---|---|
| (a) `mean` | the whole sound, behind the tube: 32 numbers of a filter each 5 ms | distance to the teacher in spectra of several window lengths: the best mean |
| (b) `chance` | the same filter, with chance numbers as more input | b1: energy distance (two sounds of ours for one of his; the distance between our two is a reward). b2: energy distance and a small judge network that learns to tell ours from his |
| (c) `pulse` | the source: size and phase in 32 bands for EACH pulse, and for the noise 24 bands at four places of each period | the better way of (b1) and (b2) |

For the learning of (c) the correction works on the voice part and the noise part behind the tube, pulse by pulse. A filter for one pulse before the tube gives nearly the same sound as behind it, because the tube changes slowly against one pulse (I; I check this in JavaScript if the rule is passed).

**Controls**
1. `fine`: the best form, but the network also sees the teacher's own fine spectrum. The upper limit of the form.
2. `swap`: the correction of another sentence. It must not help.
3. `still`: one filter that stands still (mean spectrum of the teacher against ours, 32 numbers for the voice part and 24 for the noise). 
4. `now`: our sound without a correction.

Limit: 2.5 hours of learning for all arms together.

## 4. Measures
On the choice sentences during the work, on the test sentences one time:
- UTMOS22 and NISQA-TTS (mean of four noises), after one common preparation for all (`ear/scripts/norm.py`: 70 Hz to 7.2 kHz, silence cut, one level, one floor).
- DNSMOS (P.808 and overall): no choice uses it.
- Wrong words, Whisper small.en: clear, and in noise at 0 dB.
- Clicks: steps in the band over 4 kHz that the teacher does not have.
- Part of the way to the teacher in the size and in the phase of the harmonics. Only a hint: a natural voice need not follow this one recording.
- The 50 numbers of the pulses (project of the folds) and the near frame of WavLM: hints.
- Loss = teacher minus `now`. Share = (arm minus `now`) / loss, mean of UTMOS22 and NISQA-TTS; range from drawing the sentences by lot 4,000 times.
- **From text:** melody, picture network, mouth network, engine and correction, against the same chain without the correction. No teacher in it, so only the scores and the words.

## 5. Rule (I keep it)
**The way is good if** on the 24 test sentences with the true picture the best arm has a share of **1/3 or more** and neither UTMOS22 nor NISQA-TTS is worse than `now`, **and** the chain from text does not lose (neither model lower by more than 2 standard errors, and wrong words not more by over 1 point).
- Yes: the correction goes into JavaScript, off by default, equal to Python, with its cost, and a page with the man with and without it.
- No: I say why (the mean is not enough, the fast part cannot be known, or the judge fails), and what this means for this kind of engine.
- The best arm is chosen on the choice sentences only.
- If (b1) and (b2) on the choice sentences differ by less than their error, I take the cheaper one.
- Cost limit: 15 % of the time of the engine, under 300 kB.

## 6. Forecasts (I, before any number)

| | share on the test sentences |
|---|---|
| (a) `mean` | 0.05 |
| (b1) energy distance | 0.10 |
| (b2) with a judge | 0.20 |
| (c) `pulse` | 0.35 |
| `fine`, upper limit of the form of (c) | 0.65 |
| `swap` | under -0.5 |
| `still` | 0.05 |
| from text, best arm | UTMOS22 +0.03, NISQA +0.15 |

Reason (I): small speech programs with a filter for pulses and a filter for noise are known to sound good when a judge network trains them. But most of them have more numbers and much more learning than 2.5 hours on this machine.

## 7. Log
- 18:24 UTC, changes before any number of an arm. (1) **Less speech for the learning**: 42 to 56 minutes in place of 75 to 90. Reason: my limit of the disk and the time of this shared machine (Kokoro 1.8 times, our engine 4 times faster than real time for one part). (2) Every second sentence also has the picture of T, not each one. (3) One of the 24 choice sentences (`v07`) has no plan in our front end and is left out: 23 stay.
- Checked (M): voice part + noise part = the whole sound (error -85 dB, the steps of the 16-bit file). The correction with zeros gives the same sound back (error under -80 dB), in both forms. Our sound comes 82 samples (5.1 ms) after the teacher's and has the opposite sign: both are taken away.
- The learning distance (for all arms): spectra with windows of 8, 16, 32, 64 and 128 ms; for each the size on the scale of ln (per frame), the size itself, and the complex value with half weight. Weights by the scale of the ear, 60 Hz to 7.3 kHz. All three allow an energy distance.
- 18:46 UTC: the material is ready (M): 889 sentences, 55.6 minutes of am_michael, 1,314 versions (445 also with the picture of T). The learning rate falls with the time, so each arm uses its minutes. The filter that stands still learns by the same distance and not from a mean spectrum.
- 18:58 UTC, first number (M, 23 choice sentences, four noises). Loss of `now`: UTMOS22 0.200 (0.017), NISQA 0.568 (0.077), so as in `groups.md`. `mean` after 8 of 14 minutes: UTMOS22 **-0.087** (0.014), NISQA **+0.396** (0.055): the two models go in opposite directions. Mean share 0.13.
- 19:02 UTC, where does `mean` lose UTMOS22? (M, 12 choice sentences, two noises, against `now`; UTMOS22 / NISQA; error about 0.02 / 0.05). Whole -0.08 / +0.37. **Half of the correction +0.06 / +0.13.** Only under 2 kHz -0.10 / +0.18. Only over 2 kHz +0.02 / +0.08. Smoothed over 70 ms -0.01 / -0.02: a slow correction gives nothing. So from now on the **amount** of a correction (0.5, 0.75 or 1 of what the network says) is also chosen on the choice sentences, for each arm. This rule was not in the plan; the test stays untouched.
- 19:09 UTC, **first clips**: commit `f13275afcf3a2a364987380f9e228d6a9242459d`, folder `clips-first/` (6 sentences and a paragraph from text, 3 with the true picture; teacher, now, `mean` at 0.75, control). No person has listened.
- 19:11 UTC, choice sentences (M, 23, four noises, against `now`). The network of `mean` after 14 minutes, by amount: 0.5 UTMOS22 **+0.054** (0.009), NISQA **+0.149** (0.024), share **0.27**; 0.75 +0.008 (0.011), +0.273 (0.041), share 0.26; 1 -0.101, +0.392, share 0.09. So a correction can be known for new sentences. The correction of another sentence at 0.5 and 0.75: UTMOS22 -0.87 and -1.35, share under -2. Good: the gain comes from the right sentence.
- 19:11 UTC, `energy` (b1) **fails** (M, after 7 minutes): UTMOS22 -0.92 at half, -1.99 whole. The network used the chance numbers as fast random steps of the filter: a rough voice. Reason (I): the distance is counted in each frame, and with a complex value. The true phases cannot be known by a filter without phase, so the reward for spread is paid with noise. I stopped it at 10 of 20 minutes.
- Changes for this reason: (c) learns first as the best mean (`pulsemean`), because the mean is the best of (a) and (b1). (b2) starts from `mean`, has no complex value in its distance, half the reward for spread, and more weight for the judge network.
- 19:12 UTC, the whole chain **from text** on the 24 choice texts (M): `now` UTMOS22 3.905, NISQA 3.230; `mean` at 0.5: 3.949, 3.365; at 0.75: 3.903, 3.451.
- 19:19 UTC, **`pulsemean` after 5 of 25 minutes** (M, choice sentences, against `now`): amount 0.5 UTMOS22 **+0.146** (0.011), NISQA **+0.112** (0.025), share 0.46; amount 1 **+0.092** (0.016), **+0.294** (0.052), share **0.49**. So the form (size and phase of each pulse, and the noise by itself) is better than the filter over the whole sound, with the same way of learning and no judge network. Distance to the teacher on the choice sentences: no correction 1.619, `mean` 1.416, `pulsemean` 1.225.
- 19:25 UTC, **JavaScript, begun early** because the choice scores of `pulsemean` are far over the limit of the rule: `geckopeach/correction.js` (network and filter), hooks in `geckospeach-core.js`, `new-voice.js`, `new-voice-core.js`, only for a person with `correct: true`. (M) The programs are equal: with the same 8-bit numbers the sound differs by -66 dB; the 8 bits themselves cost -36 dB. In the engine the filter works on the pulses and the noises **before** the tube; against the filter behind the tube the levels are equal inside 0.4 dB up to 4 kHz and the difference is -18 dB under 500 Hz, -9 to -12 dB at 1 to 2 kHz (other noise, and the tube moves). The scores must say if that is the same voice.
- Cost (M, Node, two texts, 18.5 s, machine shared): now 0.20 (audio) + 0.13 (networks) of real time; with the correction +0.04 and +0.03, so **about 21 % more: over my limit of 15 %**. A smaller network comes later.
- 19:39 UTC, **`pulsemean` after its 25 minutes** (M, 23 choice sentences, true picture, against `now`): amount 0.5 UTMOS22 +0.156, NISQA +0.138; 0.75 +0.129, +0.247; 1 +0.065, +0.350. **From text** (24 choice texts, the whole chain, no teacher): 0.75 UTMOS22 **+0.178**, NISQA **+0.201**; 1 **+0.135**, **+0.318**. The picture from text is smoother than the true one, but the correction does not lose there.
- The correction **inside the engine** (JavaScript, 8 bits, before the tube) on the same choice sentences, network after 11 minutes: UTMOS22 +0.110, NISQA +0.384, share 0.61; the same network in Python behind the tube: +0.084, +0.358, share 0.53. So the place before the tube costs nothing.
- 19:44 UTC: `scripts/page.sh` makes the live page from people-live-9 of master (engine of that page, core and correction of this branch, three persons). (M, Chromium, phone size, `page-check.mjs`) All three persons speak to the end, Stop works, no errors, first sound after 163 to 195 ms with the correction and 57 to 69 ms without. It goes on only if the test passes.
- 19:54 UTC, **`judge` (b2) is worse than the best mean** (M, choice sentences): share 0.21 at 0.5, 0.07 at 0.75, -0.30 at 1 (`mean` 0.27, 0.26, 0.09). NISQA goes up (+0.42), UTMOS22 goes down (-0.27). 15 minutes and 1,189 steps are little for a judge network, so this says "not in this time", not "never". By the plan, (c) keeps the way of learning of the best mean. Running now: a smaller network for (c) (136,464 numbers, for the cost), then `fine` and `still`.
- 19:56 UTC, the 50 numbers of the pulses (M, 23 choice sentences, one noise; a hint, no choice uses them): inside the range of real men `now` 28, `pulsemean` at 0.75 **40**, the teacher himself 24. Period, strength, form and noise under 2.5 kHz are inside at all five steps of loudness; the noise at 2.5 to 5 kHz is still outside, as before. Depth between the harmonics under 1 kHz: now 25.4 dB, corrected 22.0, teacher 18.9.
- 20:29 UTC, **choice finished** (M, 23 choice sentences, true picture, four noises, against `now`; loss UTMOS22 0.200, NISQA 0.568):

| arm, best amount | numbers | UTMOS22 | NISQA | share |
|---|---|---|---|---|
| (a) `mean`, 0.5 | 235,584 | +0.054 | +0.149 | 0.27 |
| (b1) `energy`, 0.5 | about 240,000 | -0.92 | +0.05 | under -2 |
| (b2) `judge`, 0.5 | about 240,000 | +0.023 | +0.179 | 0.21 |
| (c) `pulsemean`, 0.75 | 263,952 | +0.130 | +0.247 | 0.54 (0.50 to 0.58) |
| **(c) `small`, 0.75** | **136,464** | **+0.124** (0.016) | **+0.246** (0.041) | **0.52** (0.49 to 0.56) |
| control `fine` (sees the teacher's spectrum), 0.75 | | +0.131 | +0.299 | 0.59 |
| control `still` | | -0.003 | -0.012 | -0.02 |
| control `swap` of `small` | | -1.32 | -0.05 | under -3 |

- `small` and `pulsemean` differ by less than their error, so the cheaper one is taken. Minutes of learning: first tests 4, `mean` 14, `energy` 10, `pulsemean` 25, `judge` 15, `small` 20, `fine` 12, `still` 2: **102 of 150**.
- **Frozen before the test:** `small` at 0.75, in `data/new-voice-correction.json` and `.bin` (154 kB together). Programs equal to -61 dB (same 8-bit numbers), the 8 bits cost -36 dB. Cost (M, Node, 64 s of sound, machine nearly free): audio thread 0.19 -> 0.22, networks 0.117 -> 0.131 of real time, together **13 % more**.
- I read `check.md` again (state of 19:12 UTC, finished). It expected 0 to 0.1 of the loss from the controls, because a linear prediction of the free filter knew 5 %. The choice sentences say more; the test must decide.
- The test now: 24 sentences of `groups.md`, folders `now`, teacher, `small`, `small` in the engine, `mean` 0.5, `judge` 0.5, `fine` 0.75, `still` 1, `swap`; then the chain from text of the same 24 texts through the JavaScript engine.
- 20:49 UTC, **a fault found and repaired**: `same.mjs` (new) looks for samples that are not finite in the sound of the page. With the correction, the sources run 61 ms ahead, so at the end of a text they read tracks after their end: the last 60 ms (silence) were not finite. `text.mjs` did not see it, because its filter made zeros of them. Now the time stops at the end of the text, and `text.mjs` looks before its filter. All other samples are the same as before (difference under 4e-6), so the sounds of the test stay valid. With the option off, man9, woman9, man8 and folds9 give the same samples as people-live-9 (sha256). Speeds 0.7 and 1.5, pitches 0.7 and 1.5, 44.1 and 96 kHz give finite sound with near the same level; nobody judged their quality.
- 21:00 UTC, the one test is running; first means (M, 24 test sentences, four noises): `now` 4.089 / 3.241, teacher 4.284 / 3.860, `small` 4.223 / 3.440, `small` inside the engine 4.232 / 3.494, `mean` 4.131 / 3.404, `judge` 4.103 / 3.419, `fine` 4.229 / 3.500, `still` 4.067 / 3.232 (UTMOS22 / NISQA).
- 21:26 UTC, **result of the one test in the opinion models** (M, 24 sentences, four noises). True picture, share of the loss: `small` 0.50 (0.48 to 0.53), `small` inside the engine 0.57 (0.55 to 0.59), `fine` 0.57, `mean` 0.24, `judge` 0.18, `still` -0.06, `swap` -3.6. From text: UTMOS22 +0.197 (0.023), better in 24 of 24; NISQA +0.135 (0.034), better in 20 of 24; DNSMOS +0.11 and +0.10. The words, the last part of the rule, are being counted.
- 22:12 UTC, last check of the older voices with the changed core: `tools/compact-check.mjs` has 0 faults in 128 cases (M, largest difference -136 dB). Two other branches go on from here: `wip/geckospeach-correction-half` (the other half of the loss) and `wip/geckospeach-correction-woman`.

## 8. Result of the one test (30 December 2026)
All numbers: measured, 24 sentences of `groups.md` that no learning and no choice used, four noises, one common preparation. No person listened.

### True picture of the teacher
Loss: UTMOS22 0.195 (0.021), NISQA 0.619 (0.065), DNSMOS P.808 0.216 (0.028). DNSMOS overall finds no loss (-0.042).

| arm | UTMOS22 | NISQA | DNSMOS P.808 | DNSMOS overall | share UTMOS22 | share NISQA | **share** (16 to 84 %) |
|---|---|---|---|---|---|---|---|
| (a) `mean`, 0.5 | +0.042 (0.014) | +0.163 (0.021) | +0.080 | -0.064 | 0.22 | 0.26 | 0.24 (0.21 to 0.27) |
| (b2) `judge`, 0.5 | +0.015 (0.012) | +0.178 (0.021) | +0.061 | -0.098 | 0.08 | 0.29 | 0.18 (0.15 to 0.21) |
| **(c) `small`, 0.75, Python** | **+0.134** (0.018) | **+0.198** (0.027) | +0.066 | -0.023 | 0.69 | 0.32 | **0.50** (0.48 to 0.53) |
| **(c) the same inside the engine, JavaScript** | **+0.143** (0.018) | **+0.253** (0.026) | +0.101 | -0.031 | 0.73 | 0.41 | **0.57** (0.55 to 0.59) |
| control `fine`, sees the teacher's spectrum | +0.141 (0.019) | +0.259 (0.037) | +0.047 | -0.023 | 0.72 | 0.42 | 0.57 (0.54 to 0.60) |
| control `still` | -0.021 (0.008) | -0.010 (0.010) | -0.090 | -0.016 | -0.11 | -0.02 | -0.06 (-0.09 to -0.04) |
| control `swap`, another sentence | -1.380 (0.072) | -0.072 (0.040) | -0.165 | -0.369 | -7.1 | -0.12 | -3.6 |

`small` is better than `now` in 24 of 24 sentences (UTMOS22) and 22 of 24 (NISQA); inside the engine in 24 and 24.

### From plain text (melody, picture, mouth, engine and correction in JavaScript, through the audio thread)
| | now | with the correction | change | better in |
|---|---|---|---|---|
| UTMOS22 | 3.879 | 4.076 | **+0.197** (0.023) | 24 of 24 |
| NISQA | 3.266 | 3.401 | **+0.135** (0.034) | 20 of 24 |
| DNSMOS P.808 | 3.692 | 3.803 | +0.111 (0.021) | 21 of 24 |
| DNSMOS overall | 3.106 | 3.208 | +0.102 (0.030) | 16 of 24 |

### Other measures
| | teacher | now | `mean` | `small` | in the engine | `fine` | `swap` |
|---|---|---|---|---|---|---|---|
| error of the size against this recording, dB | 0 | 3.49 | 2.95 | 2.80 | 2.84 | 2.44 | 4.14 |
| error of the phase (0 = equal) | 0 | 0.824 | 0.821 | 0.679 | 0.678 | 0.589 | 0.880 |
| clicks each second | 0.000 | 0.003 | 0.003 | 0.023 | 0.011 | 0.081 | 0.079 |
| wrong words, clear, of 263 | 5 | 5 | | 4 | 5 | | 5 |
| wrong words, noise 0 dB, of 526 | 98 | 133 | | 116 | 129 | | 237 |
| near frame of WavLM (lower = nearer to real readers) | 265.8 | 272.8 | | 268.4 | 268.9 | | 286.2 |
| numbers of the pulses inside the range of real men, of 50 | 42 | 29 | 35 | 40 | 40 | | |

From text: wrong words clear 4 -> 5 of 263, in noise at 0 dB 168 -> 169 of 526; near frame 274.5 -> 271.0; numbers of the pulses inside the range 27 -> 42. The number of the teacher in the last row changes much with the sentences (24 on the choice sentences, 42 here), so read it as a hint only. At -5 dB Whisper writes more words than were said, for all sounds, so these counts say nothing and I do not use them.

## 9. Answer
**Yes, by the rule of section 5. The share with the true picture is 0.50 (0.57 inside the engine; a third was needed), and both models are better than `now`. The chain from text does not lose: both models go up, and the wrong words go up by 0.4 points (clear) and 0.2 points (noise).**

1. **A small network can know a correction for new sentences and from plain text.** It has 136,464 numbers of 8 bits (154 kB) and learned from 56 minutes of the teacher in 20 minutes on this machine.
2. **The place matters most.** The same network with the same way of learning gives 0.24 as a filter behind the tube each 5 ms, and 0.50 as a correction of each pulse and of the noise at four places between two pulses. Behind the tube it can hardly change the phase (0.824 -> 0.821); at the pulses it can (0.679).
3. **The mean is enough for this half.** The mean gives no fast detail of the recording, but the opinion models do not ask for it. The judge network (15 minutes) and the energy distance (10 minutes) made the sound worse or not better. They are not shown to be impossible.
4. **More knowledge would not help much in this form.** The control that sees the teacher's own spectrum gives 0.57, and the network without it 0.50 to 0.57. So the limit is the form, the distance or the amount, not what the network can know (inferred; `fine` learned only 12 minutes after `pulsemean`).
5. **Not the same as test H of `check.md`,** which found 5 % known and no gain. That test asked a linear prediction, from six sentences, for the exact filter of one recording. Here the network sees also the picture, has 889 sentences, and learns the distance of the sound itself, not the filter of a fit (inferred).

**What this means for this kind of engine.** The physical engine can stay as it is. The missing part is a good part of the source: how strong and how late each part of the pulse is, with the sound that is said now. Our formula of the pulse has a few numbers for that; the network has 48 and knows them from the picture and the controls. This is a learned correction, **not physics**: the physical engine still makes the pulses, the noise and the tube, and a small network corrects the first two before they go into the tube. A physical model of the folds that gives the same numbers is a possible next question; it is not tested.

**What stays.** Nearly half of the loss with the true picture. NISQA alone gets back only 0.32 (Python) and 0.41 (engine). From text the man with the correction stands at 4.08 and 3.40, the teacher at 4.28 and 3.86. And the owner has not listened: the scores do not prove a better voice.

## 10. Forecasts against results
| | forecast | result |
|---|---|---|
| (a) `mean` | 0.05 | 0.24, better |
| (b1) energy distance | 0.10 | far worse than `now` on the choice sentences; wrong |
| (b2) with a judge | 0.20 | 0.18, right |
| (c) pulses | 0.35 | 0.50 and 0.57, better |
| `fine` | 0.65 | 0.57, near |
| `swap` | under -0.5 | -3.6, right |
| `still` | 0.05 | -0.06, near |
| from text | UTMOS22 +0.03, NISQA +0.15 | +0.197, +0.135: UTMOS22 much better |

## 11. In the page
- `correction.js` (network, order of the steps, filter), an option of `geckospeach-core.js`, `new-voice.js` and `new-voice-core.js`: a person with `correct: true`. Off by default. With the option off, the samples are the same as those of people-live-9 (sha256, four persons, two texts).
- **Equal to Python** (measured): -61 dB with the same 8-bit numbers; the 8 bits themselves cost -36 dB.
- **Cost** (measured, Node, 64 s of sound): audio thread 0.19 -> 0.22 and networks 0.117 -> 0.131 of real time, 13 % more. The first form (`pulsemean`) needed 21 %; it was over my limit. A phone is not tested.
- **Wait:** the correction needs 0.42 s of the controls ahead and 61 ms of the sources. The first sound comes after 152 to 216 ms, without it after 57 to 73 ms (measured, Chromium in this machine).
- **Page:** `bash scripts/page.sh <empty folder>` makes it from people-live-9 of master: the man with and without the correction, and man9 of that page. `scripts/page-check.mjs` (Chromium at phone size) and `scripts/same.mjs` (Node) pass.

## 12. Limits
- No person listened. One man, one synthetic teacher. The correction goes toward the sound of Kokoro `am_michael`, and the opinion models may like exactly this kind of voice.
- 16 kHz: over 7,300 Hz nothing was learned; there each size goes back to no change at 9,500 Hz (first the last number was kept up to 24 kHz: a fault, see `check.md`). Learned at speed 1 and pitch 1 only; at 0.7 and 1.5 the sound is finite and has the same level, its quality is not tested.
- The plain man (`reading: 'man'`, last valve), not man9 with its hand-made filters and softer hisses. The two together are not tested, and the filters of man9 can be too much with the correction.
- The amount 0.75 is a compromise: at 1 NISQA goes on up and UTMOS22 goes down. The share is the mean of two models.
- The woman is not tested here. A correction must be learned for each voice.
- Clicks: 0.011 to 0.023 each second against 0.003. Rare, but more.
- Minutes of learning: 102 of 150 permitted.

## 13. Files
`data/small.pkl` (the numbers before the rounding, to learn on from) and `stats.npz` (means of the inputs), `scores-choice.json`, `scores-choice-text.json`, `scores-test.json`, `scores-test-text.json`, `measures-test.json`, `measures-test-text.json`; `../../data/new-voice-correction.json` and `.bin`; `near-test.json`, `folds-test.json`; clips: `clips-first/` (arm `mean`) and `clips-test/` (the frozen form, see its README; commit 1a80267e0db6508e19c09cbf4a8bb10ec5ad17b0, and g01 to g03 in the commit after it).
