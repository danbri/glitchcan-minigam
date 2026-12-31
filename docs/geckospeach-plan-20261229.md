# Geckospeach: what we know, and the next step (29 December 2026)

**No person has listened to the new sounds in this plan. Only your ear decides about quality.**
Marks: [M] measured, [R] read in the code, [I] our inference. "Checked" = read again in its source file today.

The newest results are at the end: "Results of the night, 30 December 2026".

## Update, 29 December, 09:20 UTC: results of steps 1 and 2

No person has listened to these sounds yet. Distances are in dB of sound colour; a lower number is nearer.

| test | result | mark |
|---|---|---|
| Step 1, short run: the network hears the recording of a real man | 1.62 (the old training reached 3.24) | M, checked |
| Our engine hears Kokoro and copies him, 48 minutes of training | 1.00 | M, checked |
| From text, with the times and pitch of Kokoro **and his pulses** | 1.66 | M, checked |
| **From text, pulses by rule, as a page must do it** | **2.14** | M, checked |
| The same without the picture of the sound (control) | 3.07 | M, checked |
| Man 3 of today (another person, so his number cannot be small) | 6.00 | M, checked |

- The network was not the limit. The way from text to sound was the weak half, and the picture of the sound helps.
- **The distance has a blind spot:** a whisper with the spectrum of Kokoro gets 0.82 dB, better than our best copy. So this number cannot say that a voice is good.
- **Largest known fault:** the pulses of our voice are 2.5 to 3 dB too regular. More training does not repair it. The repair is in work.
- The long runs of step 1 (sound/hear-0 and hear-1) run on GitHub. The long training of step 2 (28 runner hours) is prepared and **not started**: first the pulses, then your ear.
- The repairs of the vocal folds are in the sound lab as an option, off by default.

Listen: [text to speech, version 2](https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/text-engine-2/) · [vocal folds before and after](https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/folds-1/). Records: [text to sound](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text/geckopeach/research/text-20261229/README.md), [network that hears](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-ci/geckopeach/ci/sound/HEAR.md), [vocal folds](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/folds-engine-20261229/README.md).

## 1. Answer

- Stop the old sound training. More hours of it will not repair the voice [I].
- Do not change to Glassvoice. Learn one idea from it: **first decide how the speech must sound, then decide how the mouth moves.**
- Do one small experiment first: about 23 free runner hours. It shows which half of our system fails.
- Please do the one-minute blind test (section 7).

## 2. What we know now

| fact | mark |
|---|---|
| You gave man 3 a 2 of 10 ("Robot, Robot"), Kokoro 10, real readers 9 to 10. [Record](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/real/README.md) | your ear |
| Man 3 has only 0.5 to 0.9 % wrong words in the newest test. Clear words are not the problem. [Record](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/glassvoice-20261229/README.md) | M, checked |
| The sound training used about 546 runner hours. The distance in sound colour to one real man went from 3.49 to 3.24 dB. [Results](https://github.com/danbri/glitchcan-minigam/tree/ml/geckospeach-results) | M, checked |
| If a program sets all controls of our engine to copy one recording, the distance is 0.50 dB (8 other sentences of the same man). [Table](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-plan-sound/geckopeach/research/natural-20261222/plansound/damage.txt) | M, checked |
| The new rhythm is 55 to 58 % nearer to Kokoro, but farther from our two human readers. One recogniser hears more wrong words (18 in place of 5 of 730). [Record](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/training-20261228/README.md) | M, checked |

So the engine can come much nearer to a real sound than our network makes it go. The training closed about 8 % of that gap.

**About "physically based":** the tube of man 3 is physical. But the formula for the vocal folds gives only about 2 % of the energy of his pulse. Five learned curves give the other part [M, not checked again].

## 3. Why the training became flat

1. **The network does not learn its own training sentences well.** Corrected on 29 December, 09:20 UTC: the first text compared 4.13 on training sentences with 4.06 on new ones. That was not fair, because the training number had random disturbance (dropout). Without it, the error is 3.83 on training sentences and 4.06 on new ones [M]. So the network did learn its own sentences a little better. But 3.83 is still high: the network that hears the recording has 3.18 on new sentences [M]. The conclusion stays: more of the same speech is not the first repair [I].
2. **The network probably answers with a mean.** A person can say one text in many correct ways. The network gets the text, the times and the pitch, but not the way. Our error rewards the middle of all ways. In an earlier small test, a network without our engine was not better (error 4.80, with our engine 4.69) [M, checked: [record](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/ctrl/README.md)]. This also points away from the engine.
3. **The steps became very small.** The learning rate is at its lowest value after 216,000 steps [R]. 93 % of the gain was there at that time [M]. This can be a part of the cause.
4. **The six computer judges did almost nothing useful.** Their learning rate was too low: in the test they were right in 51 to 52 % of the cases, and a guess gives 50 % [M]. Better judges can perhaps help.

## 4. Glassvoice

| | our result on our machine | what the author only claims |
|---|---|---|
| Source of the sound | Each sample comes from the simulator. No neural vocoder in "Pure" and "Fast" [M] | |
| Wrong words, our texts | Pure 6.5 to 7.8 %, Fast 13.8 to 17.1 %, man 3 0.5 to 0.9 % [M, checked]. Our texts are kinder to our voice | 10.96 % and 10.94 % on his clips |
| Speed | 1.1 to 1.2 s of work for 1 s of speech; man 3 0.21 s. The computer was busy [M]. It plays only when the full text is ready [R] | |
| First download | 36.6 MB (Pure); man 3 3.1 MB [M, checked] | "3.2 MB" and "9.7 MB" are only the networks |
| Pitch | The "baritone" of Pure speaks at 197 Hz. That is high for a man [M, checked] | |
| Training | The program for the present version is not in the repository [R] | 22.9 hours of speech; more than 10,240 simulations with GRPO |
| Natural sound | **Not tested by a listener** | His own text says that it does not yet beat large systems |

**It shows** that a small network can move a physical simulator with mostly clear words. **It does not show** that this sounds like a person.

**Licence:** the code is MIT. The weights also learned from Meta Expresso, which permits non-commercial use only. So we do not put them in our page or package. This is not legal advice.

**The idea that we use [R]:** "Pure" has two networks. The first makes a picture of the sound from the text. The second makes the movements from that picture. Our network does both in one step.

## 5. The recommended road

**Step 1, first experiment: "Can our network drive the engine if it hears the answer?"**
- Take the network of man 3. Keep its size, engine, speech and error.
- Add one input: the sound picture of the recording. At the start this input has no effect, so the voice starts as man 3 of today.
- Train two runs with different random numbers. The old "control" runs are the comparison, at the same number of steps.
- Test only on sentences that the network did not learn.
- This is not text to speech. It is one half, and we can use it later.
- First put in the repairs for values that are not numbers.

**Step 2, only if step 1 passes:** a network that makes the sound picture from the text. Kokoro is the teacher; you permitted this on 24 December. Reason: Kokoro probably says a text in one way, so there is less to average [I]. Our rhythm network, with Kokoro as teacher, kept 97 % of the pitch movement [M, checked].

**Why not a larger network first?** If the small network passes step 1, its size is not the main fault. If it does not pass, we test size next.

## 6. Cost and stop rule

**Cost of step 1:** 2 runs x 3 parts x 3.8 hours = **about 23 runner hours**, about 12 hours on the clock. The standard runners are free for this public repository. The network has one more input, so the speed is probably almost the same [I]. The cost of step 2 is not known.

The measure is the distance in sound colour to the real man (`bdl_level_dB`; control now 3.24, full copy 0.50). These limits are my proposal:

| result, both runs | action |
|---|---|
| after part 1: more than 3.1 dB | **stop at once** |
| after part 3: 1.9 dB or less (half of the gap) | make a blind test for you |
| 1.9 to 2.9 dB, or the two runs do not agree | one more test with a larger network (about 23 hours or more), then decide |
| more than 2.9 dB | **stop this road.** The fault is in how the network drives the engine. Then examine the model of the folds |

**Your ear is the last rule.** The blind test has real readers, Kokoro, man 3, the full copy and the new sound. If the new sound is not at least 3 points of 10 better than man 3 with the same rhythm, we do not start step 2.

## 7. What you must decide

1. **Is Glassvoice nearer to a person than our voice?** Please do the test and send the code: https://danbri.github.io/glitchcan-minigam/geckopeach/glass.html. Do not open the comparison pages first: they show the names.
2. **Can we use about 23 free runner hours for step 1, and not continue the old sound training?** We recommend yes. It does not wait for question 1.

## 8. What can make this advice wrong

- **The full copy is perhaps also a robot.** You gave it 7 of 10, the same as the recording. But that test was not valid by its own rules, and it had only two clips. If the copy fails in a valid test, the engine is the limit. Then the folds come first, not the network.
- **A small distance is not a natural voice.** Even the full copy has an error in the fine form of each pulse, and 0.50 dB does not show it.
- **Step 1 can pass and the final voice can still be a robot.** The network of step 2 can also make a mean picture.
- **The limits come from one man,** and 0.50 and 3.24 dB use different sentences.
- **Glassvoice can surprise us.** If you hear it as a person (4 or more of 5), a larger network that reads the full sentence becomes more important.
- **We do not expect that our engine becomes as natural as Kokoro.** Nothing here changes this.

## Results of the afternoon, 29 December 2026 (17:30 UTC)

No person has listened to any of this. M measured, I inferred.

- **Long training of the mouth network on GitHub (step 2): ended by its rule.** Distance to the real man after about 3.5, 7 and 11 hours: 1.22, 1.10, 1.03 dB (hear-0) and 1.20, 1.09, 1.01 dB (hear-1). The limit was 1.9 dB, the full copy of the engine has 0.50 dB (M). The last part gained only 0.07 to 0.08 dB, so more hours with the same network are not useful (I). The state by the rule is "listen". The clips after 7 hours are at https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/hear-2/ ; this is not text to speech. The networks are on the branch `ml/geckospeach-results`, `sound/hear-0/leg-3/net` and `sound/hear-1/leg-3/net`.
- **Other persons from the same networks, without training:** live at https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-2/ . Only the ear can decide if they are other persons: the speaker models give equally low values for one voice with changed formants (M). Record: branch `wip/geckospeach-identity`, `geckopeach/research/identity-20261229/README.md`.
- **The woman:** she has the times and melody of the synthetic voice af_heart (Kokoro, Apache 2.0) and one rule for the back vowels. F2 is too low in the back vowels of all voices of our text to speech, so the fault is in the networks and not in the length of her throat (M, cause I). When the network of the long training hears af_heart, the engine makes good vowels: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/woman-heard-1/ . So the picture network for a woman is the missing part (I). A small training of it (at most 60 minutes, on the development machine) runs on the branch `wip/geckospeach-woman2`.
- **Open:** that voice is too near to clb, a real reader of CMU ARCTIC (likeness 0.52 0.67 0.48, limit 0.35). It must move away before it goes to a page as a voice.

## Results of the evening, 29 December 2026 (23:40 UTC)

No person has listened to any of this. M measured, I inferred. "Checked" = an independent agent measured it again.

**Newest pages:** all persons live, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-6/ · trial with less hiss, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/high-2/ · the women next to Kokoro, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/woman-9/

UTMOS22 is a computer score for naturalness (1 to 5). Here Kokoro's woman has 4.48 and the first woman of the evening 3.23.

| step | result | record |
|---|---|---|
| Repair of the woman without training (`repaired`) | right "sh" and size, but score 3.58 and dull (M, checked) | [woman-repair](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-woman3/geckopeach/research/woman-repair-20261229/README.md) |
| **Mouth network of her own**: 41 minutes of training on 24 minutes of Kokoro's voice af_heart (`mouth`, `away`) | score 4.26 and 4.23 (M, checked). `mouth` is too near to one real reader in one program (0.46, limit 0.35; af_heart herself has 0.49). `away` has another body and keeps the limit (0.33) | [woman-mouth](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-womanmouth/geckopeach/research/woman-mouth-20261229/README.md) |
| Vocal folds less regular where the voice is weak, starts or ends (`air`, `creak`) | the irregular part is nearer to af_heart: 1.2 dB in place of 2.9 dB away (M, checked). The score is not better (4.16) | [woman-folds](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-womanfolds/geckopeach/research/woman-folds-20261229/README.md) |
| Sound over 7.5 kHz (`airhigh`, `presenthigh`) | her "s" was 8.5 dB too weak at 7.5 to 9.5 kHz, now 3.0 dB (M, checked). The score is not better (4.13) | [high-sounds](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-high/geckopeach/research/high-sounds-20261229/README.md) |

**Lessons**
- **The synthetic teacher is not a real person.** Against ten real readers, Kokoro's man has a hiss over the whole voice, and our man learned it (M). A last "t" is too weak only against Kokoro and two readers; against six other real women it is in the middle (M). So levels of single sounds need several real readers as the goal.
- A middle value hides one sound that is much too loud. Look at the loudest single sounds too.
- One set of 30 texts can differ by 3 dB from another set. Do not trust one small test.
- The large step of the evening came from training on more fitting speech. The three repairs after it did not change the score (M). So the next large step is probably training again (I).

**Runs now:** levels by real readers for the woman and the man, without training. Branch `wip/geckospeach-readers`, record `geckopeach/research/real-readers-20261229/README.md`.

**Waits for the owner**
1. Which woman is the best? Is version 2 on the page high-1 better than version 1?
2. May the picture network of the woman learn from 14 hours of af_heart on the free GitHub runners (about 4 runner hours)? This is the largest known next gain in the error of the picture: 0.4 to 0.5 of 2.9 dB (I). Asked at 20:50 UTC, not started.
3. May Ana's voice sound similar to the Kokoro voice?

**Branches of the evening:** `wip/geckospeach-woman3`, `-womanmouth`, `-womanfolds`, `-high`, `-readers`. Each has its record. `-high` contains the newest engine. Not on master: the engine files of the root folder; the snapshots have their own copies.

## Results of the night, 30 December 2026 (06:30 UTC)

No person has listened to these voices yet. All repairs were made without a large training.

**Newest pages:** all persons live, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-8/ · two questions about speed and beat, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/rhythm-3/ · the clearer men as clips, https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/men-2/

| step | result | record |
|---|---|---|
| Levels of the sounds with real readers as the goal | less hiss, also against 103 other readers (M, checked). The likeness of both voices to the nearest of 103 readers is 0.45. Our limit is 0.35, so the limit is missed. Real readers have 0.40 to 0.56 to each other | [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-readers/geckopeach/research/real-readers-20261229/README.md) |
| Clearer men: a pocket beside the larynx that was too deep, a wrong filter learned from the teacher, and more sound at 1.5 kHz | wrong words in noise, new texts: man 702 to 578, less regular folds 701 to 585, higher man 559 to 547, lower man 673 to 613 after a second repair (not sure). M, **not checked yet** | [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-men2/geckopeach/research/men-clear-20261230/README.md) |
| Pauses and melody learned from 245 real readers (LibriTTS) | wrong pauses for 10 sentences: woman 0.66 to 0.03, man 0.99 to 0.03. Melody against nine new readers: woman 0.69 to 0.79, man 0.77 to 0.79 (readers 0.75 to 0.80). UTMOS22 is 0.08 to 0.09 lower. M, checked | [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-rhythm2/geckopeach/research/real-rhythm-20261230/README.md) |
| Repairs of the independent check of the melody | short lists have pauses again; yes-or-no questions go up at the end in 52 % (woman) and 56 % (man), before 24 and 32 %, readers 64 % (M) | the same record, sections 18 to 21 |
| Joined page, high vowels less loud | the loudest vowel of the man is 7.9 dB over the loud sounds of the sentence, 9.3 dB without the repair, 6.3 dB with the old melody (M, not checked) | [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-join/geckopeach/research/join-20261230/README.md) |

**Lessons**
- **Test your tool with a known fault first.** We thought that the lengths of our sounds were wrong. The borders came from our own voice, so the test was not fair. Then a second tool said "no fault", but it cannot see errors under about 30 %. The question is open.
- The hole at 4 to 5.5 kHz was a real fault, but its repair did not make the words clearer in noise. More sound at 1.5 kHz did.
- After each change of the melody, measure how loud each vowel is.
- After each change of the throat, do the word test again. The lower man became worse because this step was missing.

**Known faults now**
- Corrected at 07:50 UTC with a better tool and 38 readers (M, not checked yet, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-beat/geckopeach/research/lengths-20261230/README.md)): the woman is only 3 to 5 % quicker than the middle reader, not 13 %. The man's strong vowels are only a little too long.
- Corrected at 09:55 UTC: "each word has nearly the same length in each sentence" is not proved. The measure compared each voice with our own network. A network of lengths from 245 readers is nearer to 15 of 16 other readers, whose sounds were marked by hand (M, checked): r 0.52 to 0.62 for women and 0.56 to 0.61 for men; a reader with a reader has 0.74 on two sentences.
- **Where the naturalness gets lost** (M, checked at 10:20 UTC, [record, section 23](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-lost/geckopeach/research/where-lost-20261230/README.md)):
  - Man: most is lost where the mouth network and the engine make the voiced sounds (UTMOS22 -0.26, NISQA-TTS -0.62; an earlier value of -1.20 was two times too large).
  - Woman: not decided. One measure puts her own filters, hisses and folds first, the other the same place as for the man.
  - Open: is it the engine or the network that controls it? An earlier sentence said "the engine"; the data do not support it. A small proof with two arms runs (branch wip/geckospeach-fit).
  - The plan from the text costs little: probably about 0.1 in UTMOS22. Random changes of the pulses make the voice worse.
- **Which part of the voiced sounds?** (M, not checked, [record, section 8](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fine/geckopeach/research/fine-form-20261230/README.md)): our sound of the folds, in the true envelope of Kokoro, costs 0.55 (man) and 0.31 (woman) in NISQA-TTS. This is about half of the loss of the whole engine; in the near frame of WavLM it is about a quarter. For the man the irregular part has the largest share. Made noise of the same power does not replace it. **The controls of the method lose too much, so this is an indication and no proof.**
- **Check of both repairs of the folds** (M, 24 new sentences, woman and man, two controls, [record, section 11](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fine/geckopeach/research/fine-form-20261230/README.md)): **no way is clearly nearer to real voices, and no score of quality goes up.** Both repair the measured fault (the man was too regular). For the man, a simple chance in the length of the periods gets the same scores as the physics. Not repeated: the loss of NISQA of the learned man (-0.10, now +0.05) and his loss of words in noise with the physics (+3.9, now -0.4 %). For the woman no change is necessary. If the ear of the owner hears no difference either, the work on the vocal folds stops. Blind test: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/ear-1/
- **Repair of the folds with physics** (M, one test on 40 new sentences, checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fine-physics/geckopeach/research/fine-form-20261230/physics.md)): the change of the period is now as in real readers, for the men in 4 to 5 of 5 steps of loudness (before 0). No measure of quality is better by more than chance (UTMOS22 -0.01 to -0.05). Wrong words in noise at 0 dB: woman +2.2, man +3.9, lower man +2.8, higher man -1.4 %. Resonances that move with the gap of the folds failed. Live beside the old folds: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-10/ . It does not become the normal voice without the ear of the owner.
- **Repair of the folds with a small network** (M, one test on 40 new sentences, checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fine-learned/geckopeach/research/fine-form-20261230/learned.md)): 47 of the 50 pulse numbers of the man are inside the range of real men (before 25). But the scores fall a little: man NISQA -0.10, UTMOS22 -0.09; woman -0.02 and -0.14. In noise some words are less clear, most for the lower man. 72 kB of data, 10 % more time in the audio thread. Known fault: 20 of the 130 readers had the opposite polarity in the learning. Live: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-11/ . For the woman there is no reason to use it.
- **Constants or model? The model** (M, three new sentences of the man, four noises, checked: the same search finds known constants again, 94 % of the way on a new sentence, but only 18 % to the teacher; [record, sections 9 to 12](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-constants/geckopeach/research/part-of-the-engine-20261230/constants.md)). Part of the loss in opinion that comes back, with controls fitted to each sentence:

  | what is free | mean share of UTMOS22 and NISQA (16 to 84 %) |
  |---|---|
  | all 801 constants of the voice | 0.12 (-0.03 to 0.26) |
  | and a tube with 12 widths that move | 0.05 (-0.16 to 0.26) |
  | and 16 amounts for each pulse | 0.36 (0.30 to 0.42) |
  | and a filter of 24 numbers each 10 ms (no part of a throat) | 0.48 (0.40 to 0.56) |

  So new constants and a freer tube do not help. The missing part is in the pulses, or in a fast change of the sound that a filter can copy. The same filter at the speed of the mouth gives back 0.24, moving pockets and nose spaces 0.21, filter and pulses together 0.34 (its search failed in one sentence). So slow and fast changes both take part, and no physical part is found that can do it. Next: the ear (question 1 of https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/ear-1/ ), and a small proof, in work since 17:44 UTC, if a network can know such a correction for new sentences and from text ([question and rule](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/README.md): it passes only if a third of the loss comes back on 24 new sentences and the chain from text does not lose).
- **Network or engine? The engine** (M, five sentences of the man, checked at 14:35 UTC, [record, sections 10 to 18](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fit/geckopeach/research/network-or-engine-20261230/README.md)): controls that are fitted to each single sentence give no better score than the network of today, also with 16 free amounts for each pulse and free breath. The same search brings back 90 % of the loss when good controls exist, but goes only 16 to 31 % of the way to the teacher. So the limit is what the engine can make with its fixed parts. **No training of the mouth network starts.**
- **Where is the loss? No single kind of sound carries it** (M, 24 sentences for each voice, checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-constants/geckopeach/research/part-of-the-engine-20261230/groups.md), [check, part G](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-constants/geckopeach/research/part-of-the-engine-20261230/check.md)): of 96 tested places, none passes a correction for so many tests. So no repair of single sounds for naturalness. Size and phase of the pulses are both wrong, and the repair of one alone is not enough (check, part E).
- **Learned correction, first numbers** (M, 23 choice sentences, four noises, NOT the test, not checked, [record, section 7](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/README.md)): a small network behind the engine, 14 minutes of learning on 56 minutes of Kokoro. Half of its correction gives UTMOS22 +0.05 and NISQA +0.15 on new sentences, a share of 0.27 of the loss (the rule asks for 0.33 on the test). From text: +0.04 and +0.14. The correction of a wrong sentence makes the sound much worse, so the gain is real knowledge. A form with chance numbers failed (rough voice). Now a correction for each pulse learns. First clips: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/corr-1/
- **The one test, first parts PASSED** (M, 24 test sentences, four noises, not checked, 21:09 UTC). With the true picture the man loses UTMOS22 0.195 and NISQA 0.619. The frozen small network gives +0.13 and +0.20 behind the tube (share 0.50), **+0.14 and +0.25 inside the engine (share 0.57)**; the rule asked for 0.33. **From text:** UTMOS22 3.879 to 4.076 (**+0.20**), NISQA 3.266 to 3.401 (**+0.14**). The control that sees the teacher's fine spectrum gets a share of 0.57 too, so this FORM of correction is at its limit: more learning in the same way brings little. The overall score of DNSMOS falls a little with the true picture (3.31 to 3.28; teacher 3.27) and rises from text (3.11 to 3.21). Open: wrong words, the check, the ear.
- **The words of the test: PASSED** (M, not checked, 263 words, Whisper small.en). From text: clear 4 wrong before, 5 with the correction; noise at 0 dB 168 and 169 of 526. So the whole rule of the test is met. A weak point outside the rule: at -5 dB noise 459 before and 565 with the correction.
- **A physical reason for the other half of the loss** (M, 21:50 UTC, not checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)): **our engine has nearly no pulses of the voice over 2.5 kHz, only noise.** Its pulses are 12 dB (2.5 to 3.5 kHz) and 29 dB (3.5 to 4.5 kHz) weaker than the teacher's sound there. When the teacher's own sound over 2.5 kHz is changed to noise of the same size, he loses 0.31 of our whole loss; over 1 kHz, 1.18. The correction can make this noise louder or softer, but it cannot make a pulse of it. Numbers fitted directly to each sentence give 0.56 (network 0.51), so the network is not the limit. Cause: the curves of a pulse end at harmonic 24, and the folds of the model close softly. The engine already has an option with a sharp closing; its test runs.
- **State at 02:58 UTC, 31 December.** From the same check, newer: (1) two judges that no choice used see a small step from the first correction to the sharper pulses (SCOREQ +0.024, 13 of 16; DistillMOS +0.090, 15 of 16), so it is not only the taste of NISQA; from text UTMOS22 gives 0.00. In sum: a small step, perhaps, and not the large one of the shares. (2) The two judges give the corrected woman more than the judges of her rule: share 0.75 (0.45 to 1.7). (3) The plain man without a correction has 0.37 to the reader jmk, over the limit of 0.35. He was on people-live-12, -13 and -15 only for comparison; he is now taken off these pages. Both corrected men are inside (0.31 and 0.32). Short comparison clips of him stay in corr-1 and corr-2.
- **State at 02:50 UTC, 31 December. A correction: the step from the first correction to the sharper pulses is NOT proved.**
  - *Independent check of the sharper pulses, not finished* (M, 16 new sentences, four new noises, [check.md](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-check/geckopeach/research/correction-woman-20261230/check.md)): the numbers of the record come back (share 0.92 against 0.62), but the step is only in NISQA (+0.235). UTMOS22 gives +0.015 (0.008), inside the error. **NISQA cannot judge this step:** it puts the old network with less noise over Kokoro himself, while UTMOS22 says that this form is worse; and it goes up again when nearly all noise is taken away. So the shares 0.84 and 0.63 below count this program and are too good. The gain of the first correction stays (UTMOS22 +0.148 too). Other judges and the chain from text are still to come. The gain in words in noise (26 % against 37 % wrong) does not depend on NISQA; the checker counts it again.
  - *Found by the checker:* the balance of pulses and noise works only in loud voice (45 % of the pulses in voiced sounds get nothing), so weak vowels and ends of phrases keep more noise: a possible change of the voice inside a phrase. At 2.5 to 5 kHz the new man is more regular than Kokoro (depth between the harmonics 3.0 dB against 1.0): the place for a buzz. No click or whistle problem; likeness 0.30.
  - *A fault of our tests* (M): the place of the sound in the file (43 ms, nobody can hear it) moves the share of the woman's correction by 0.07. So her "failed by little" (0.324 against 0.333) means neither yes nor no; on 40 sentences it is 0.42 (0.32 to 0.56).
  - *The repaired woman (people-live-16):* wrong words clear 1 before and 2 after of 237; at 0 dB 11.7 % before, 9.1 % after. All four points of her rule are met. The check comes next.
- **State at 02:15 UTC, 31 December.**
  - *The woman, repaired, live:* https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-16/ (branch wip/geckospeach-text-side, commit 55b836b3f: `stops: 'woman'`, `melody: 0.5`). The one test on 23 new texts, four noises (M, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text-side/geckopeach/research/text-side-20261231/README.md)): UTMOS22 4.310 to 4.358 (22 of 23 better), NISQA 3.284 to 3.383 (18 of 23), SCOREQ and DistillMOS better too. **Share of the loss of the text side 0.62** (range 0.44 to 1.13; the rule asked for 1/3; forecast 0.30). Likeness 0.32. Still to come: words clear and in noise, then the independent check. My 12 texts, one noise: 4.29 to 4.36 and 3.27 to 3.44, all words right in Whisper, high bands within 0.2 dB, likeness 0.33 (0.31 to 0.35) to clb, very near the limit.
  - *Why:* the melody is the largest loss and the stops by rule the second, sure in four judges and both ways round. Not sure if our melody is less natural or only other than that of the teacher.
  - *The same repairs for the man* with the first correction: share 0.33 on the choice texts (UTMOS22 +0.079, NISQA +0.035), a hair under the limit, so no test and not on a page. To try next: these repairs together with the sharper pulses.
  - *Sharper pulses, words in noise from text* (M, Whisper small.en, 239 words, two noises, 0 dB): 123 of 478 wrong, first correction 177, no correction 166. So 11 points fewer (error 3.2) than the first correction.
  - *First correction in noise, better count* (M, 14,048 words for each form, four kinds of noise, two recognisers, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-clear-words/geckopeach/research/clear-words-20261231/README.md)): 33.1 % without and 33.7 % with it, +0.6 (0.9). The fault of 3.4 points of the check is not there. Only S, SH and CH are worse (11.0 to 14.1 % not heard).
- **State at 01:35 UTC, 31 December.**
  - *Sharper pulses, the chain from text* (M, 24 new sentences, four noises, [record, section 7 and 8](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)): UTMOS22 3.915 without a correction, 4.096 with the first, 4.105 with the sharper pulses; NISQA 3.258, 3.397, 3.622; DNSMOS P.808 3.620, 3.772, 3.831. Share **0.63 against 0.39**. Two judges that no choice used (SCOREQ, DistillMOS) also prefer it, but they put it over the teacher, so their support is weak. The builder says plainly: the scores do not show that a person hears this step. Words in noise are still to come, then the independent check.
  - *Woman, reason and repair* (M, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text-side/geckopeach/research/text-side-20261231/README.md)): the stops by rule are a true fault of the engine side. The melody loses most in NISQA, but a complete reading of another good Kokoro voice loses as much, so this shows "other than this teacher" and not "less natural". The repair is frozen before its test on 24 new texts: learned times for the stops, and the middle between our melody and the melody of the older network that learned from af_heart. On the choice texts: UTMOS22 +0.036 (better in 20 of 23), NISQA +0.084 (16 of 23), share 0.37. The builder expects about an even chance to miss the limit of 1/3 on the new texts.
- **State at 01:00 UTC, 31 December.**
  - *The one test of the sharper pulses* (M, 24 new sentences, four noises, true picture, in the engine, not checked by a second worker, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)): share of the loss **0.84** (0.79 to 0.89) against 0.59 for the first correction; the rule asked for 0.15 more, it is 0.25 more. UTMOS22 +0.147 against +0.135 (inside the error), NISQA +0.451 against +0.233, DNSMOS P.808 (took no part in any choice) +0.158 against +0.107. Nearly all of the extra gain is in NISQA, which likes a buzz. Still open: the chain from text, words in noise, clicks, the independent check, and an ear.
  - *Woman, which part of the plan loses* (M, 23 choice texts, four noises, two judges, not finished, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-text-side/geckopeach/research/text-side-20261231/README.md)): NOT the picture network and not much the lengths. Two parts lose: the **stops by rule** (when P T K B D G open; UTMOS22 -0.062, lower in 21 of 23), and **our melody** with our times of voice on and off (UTMOS22 -0.059, NISQA -0.204). In Kokoro's own natural sound our melody loses only a third of that (-0.021 and -0.087), so the picture and the engine do not follow this melody well. First repair, in work: a better table for the stops (middle time error now 6 ms, 33 % of them wrong by more than 10 ms).
  - *Man, levels of the hisses* (M, 40 texts): against Kokoro at 2.5 to 7 kHz: no correction +1.2 dB, first correction -1.4 dB (S and SH -2.2), sharper pulses -0.1 dB. The count of wrong words in noise runs.
- **State at 00:40 UTC, 31 December.**
  - *Newest live page:* https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-15/ : the man with sharper pulses, with the first correction, and with none (branch commit 63ff9732a plus the repair over 7.3 kHz). Not checked, the one test runs. Choice sentences (M, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)): in the engine with the true picture share 0.74 against 0.55 for the first correction; from text UTMOS22 4.109 against 4.072, NISQA 3.717 against 3.434. My 12 texts, one noise: 4.11 and 3.46 against 4.10 and 3.30. So nearly all of the extra gain is in NISQA, the model that does not hear a buzz; an ear must decide. Likeness 0.29 (jmk). Cost 16 % more than without a correction, the same as the first correction. Judge networks (20 minutes) gave nothing; one published small program uses about 380,000 steps with judges (R), we had 1,139, so this says nothing about longer training.
  - *Woman, exchange of single parts, clips:* https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/woman-text-1/ : ours, with Kokoro's lengths, with the true picture, with all parts from Kokoro. The form with only Kokoro's melody is held back (likeness 0.351 to the reader clb, limit 0.35). The scores of the exchange are not there yet.
- **The independent check of the man's correction is finished** (M, 23:52 UTC, commit 430ed9cd2, [check.md](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/check.md)). It could not show that the result is wrong. 16 new sentences, 4 new noises: share 0.59 in the engine with the true picture, 0.41 from text, better in 15 or 16 of 16. A still filter with the teacher's colour gives nothing (-0.01), so the gain is not only "the sound colour of Kokoro". Fault found and repaired: the high sounds (people-live-14 has the repair). **Open:** words in noise as loud as the voice, from text: 917 to 1,019 wrong of 2,986, +3.4 points with a standard error of 2.1, so not certain, but over the checker's limit of 2. In quiet no change (33 and 36 of 1,493). The correction does not fit on top of the hand-made filters of man9. The checker's guess: two chances in three that a person hears it as better, one in ten that they call it natural.
- **New jobs since 23:58 UTC** (workflow "text-side-and-clear-words", then one independent check): (1) `wip/geckospeach-text-side`: lengths, melody or picture, which part loses the naturalness from text, for the woman first; about 60 % of her loss is there. (2) `wip/geckospeach-clear-words`: is the corrected man less clear in noise, why, and a small repair.
- **State at 23:45 UTC, 30 December.**
  - *Man, sharp pulses, first clips:* https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/corr-3/ (branch commit e9a9819ad plus the repair over 7.3 kHz; 14 minutes of learning; amount 0.75, noise over 1 kHz 9 dB weaker, pulses 2 dB stronger). On 23 choice sentences with the true picture: share 0.65 against 0.54 for today's correction (best of about 15 looks, so too good by chance). The sharp closing alone, without any network, gives 0.24. My 12 texts, one noise, from text: UTMOS22 3.91 without, 4.10 today, 4.11 new; NISQA 3.21, 3.30, 3.40. So from text the extra gain is small. Likeness 0.30 (jmk). NISQA does not hear a buzz, so an ear must judge. Twelve more minutes and then judge networks are learned now ([record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)).
  - *Man, words in noise:* the independent check counted on 16 new sentences from text, noise as loud as the voice: 211 wrong words of 704 without the correction, 240 with it (4.1 points more, over the checker's limit of 2). The record had no difference on its own 24 sentences. The checker counts again with other noises. In quiet: 10 and 11 of 352.
  - *Man, other judges:* SCOREQ and DistillMOS also see the gain from text (share 0.61 and 0.80), better in 16 of 16. S, SH and F are 2.4 dB weaker than those of Kokoro, so the voice can sound a little dull (assumption).
  - *Woman, the one test: the rule fails, by little* ([record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-woman/geckopeach/research/correction-woman-20261230/README.md)). The only form inside the likeness limit (33 sections, amount 0.5) has a share of 0.324; the rule asked for 0.333. From text +0.016 (UTMOS22, inside the error) and +0.127 (NISQA) against her plain form. So the correction is no clear step for her; most of her loss from text is on the text side.
- **Newest live page, repaired:** https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-14/ (the corrected man and man9; branch commit 85603e715). The independent check found a fault of people-live-12 and -13: from 7.3 to 14 kHz the correction made voiced sounds about 11 dB too loud (over all sound 3 to 5 dB, my own measure on 12 texts), which a person can hear as a thin buzz. The judges and the clips stop at 7.2 kHz, so they could not see it. After the repair these bands are within 0.5 dB of the sound without the correction. Likeness of this page's corrected man: 0.30 to jmk (0.28 to 0.32), inside the limit.
- **The independent check finds the gain again** (M, 23:00 UTC, not finished, [check.md](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction/geckopeach/research/learned-correction-20261230/check.md)): 16 new sentences with the true picture, share 0.51 behind the tube and 0.59 in the engine; a still colour, a flat or a late correction does not give it. From text, the page itself: UTMOS22 +0.17, NISQA +0.17, **share 0.41**. Against man9, the man of the pages before: +0.22 and +0.33.
- **Read "pulses of our own over 2.5 kHz" below with care** (M, 22:29 UTC): NISQA goes over the teacher when all noise is gone, and it is known that it does not hear a buzz. UTMOS22 wants pulses at 1 to 2.5 kHz with the right phase; over 2.5 kHz pulses and noise are equal for it. So the safe part is 1 to 2.5 kHz. The first learned arm runs; forecast 0.62 (today 0.52).
- **The woman with a correction** (M, 22:59 UTC): on a shorter body (33 sections) from text +0.02 and +0.16 against her plain form, but the likeness is 0.36 to ljm, over the limit of 0.35. Not permitted; smaller amounts and a still shorter body are next.
- **Pulses of our own over 2.5 kHz bring back nearly all of the loss** (M, 22:08 UTC, 6 choice sentences, not checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-half/geckopeach/research/correction-other-half-20261230/README.md)): the teacher's sound over 2.5 kHz was replaced by pulses of OUR folds and OUR tube with the sharp closing, with his size in one smooth curve for each period. 0.99 of the loss stays repaired; with only noise there 0.69. Over 1 kHz: 0.65 with pulses, -0.18 with noise. This is an upper limit, not a voice yet: the network must learn how strong the pulses and the noise are. A new learning distance for this is in work.
- **Likeness to real readers, measured after the first publishing** (M, 22:40 UTC, three speaker models, ten readers of CMU ARCTIC, limit 0.35, highest value). The corrected woman: **0.48** to the reader ljm (0.33 without the correction), so she breaks the limit; her clips were on the page from 22:34 UTC and are removed. Her teacher af_heart is near to this reader, and the correction brings her nearer to af_heart (0.63 to 0.85). The corrected man: 0.31 from text, inside the limit, and 0.86 to his teacher am_michael, a synthetic voice. The plain man without repairs and without a correction, who is on the pages only for comparison: 0.37 to the reader jmk, a little over the limit. Lesson: measure the likeness BEFORE the first clips of a new voice go out.
- **First clips of the woman:** https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/woman-corr-1/ (woman9 and plain; the corrected form is removed, see above). My 7 texts, one noise: UTMOS22 4.18, 4.31, 4.37; NISQA 3.29, 3.38, 3.43; Whisper gets all words right. On 23 choice sentences her correction gives a share of 0.32, with a wide range. From text about 60 % of her loss comes from the text side (times, melody, picture), which no correction of the engine can repair.
- **The woman** (M, not checked, [record](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-correction-woman/geckopeach/research/correction-woman-20261230/README.md)): with the picture of af_heart, her plain form loses only UTMOS22 0.057 and NISQA 0.177, a quarter to a third of the man's loss. The repairs of woman9 made by hand COST her 0.15 in UTMOS22. So the plain form is the base, and her correction learns now.
- **Newest live page:** https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-13/ (the frozen small network, 154 kB, 13 % more cost, branch commit 66e8a48ff). It repairs a fault of people-live-12: the last 60 ms of each text (silence) were not finite numbers.
- **Live page with the correction for each pulse:** https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-12/ (network after its full 25 minutes, 0.75 of its correction, branch commit 43a61ae29). (M, not checked) The whole chain from text, 24 choice texts, against no correction: UTMOS22 **+0.18**, NISQA **+0.20**. My own 12 texts, one noise: +0.19 and +0.14, every word right in Whisper; NISQA is 0.08 and 0.13 lower for the two paragraphs. First sound after 0.15 to 0.17 s in Chromium on this machine. The judge network did not help in 15 minutes. 40 of 50 numbers of the pulses are now inside the range of real men (28 without; the teacher himself has 24). Open: the test on 24 sentences, the check, the ear.
- **The correction for each pulse is better** (M, 23 choice sentences, NOT the test, not checked): after 5 minutes of learning UTMOS22 +0.09 and NISQA +0.29, a share of **0.49** (the clips of corr-2 use the network after about 11 minutes). The option is in JavaScript (branch wip/geckospeach-correction, commit f897a5381, off by default). It works on the pulses and the noise before the tube, in real time: 0.41 of real time in Node against 0.33 before. From text, seven new texts, one noise: UTMOS22 3.90 to 4.06, NISQA 3.21 to 3.44; Whisper gets all words right. Clips: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/corr-2/
- **Verdict of the check of the engine** (M, 19:12 UTC, [check.md](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-constants/geckopeach/research/part-of-the-engine-20261230/check.md); no person has listened): the limit is the step from the controls to the wave. The pulses and the tube with few slow controls make a voiced sound that is too simple. New constants give back 0.04 of the loss of opinion on six sentences. The free filter gives back **0.56** (0.70 on three new sentences), and two searches find nearly the same filter (likeness 0.83), so it is not chance. **But a linear prediction from the controls and the speech sounds knows only 5 % of it, and the sound with the predicted filter gains nothing.** So a network must learn it with more data and other inputs, or it cannot be known; the proof in work tests this. Three physical changes of the model (`scripts/model2.py`) were written and never run, so a missing physical part is not excluded.
- **CORRECTED, 18:10 UTC: "the opinion models are too coarse for small repairs" was wrong** (M, check, parts D and F). The test mixed our sound with the teacher's sound. A mix of two good Kokoro voices loses as much at half of the way (NISQA 0.20 to 0.49 under the straight line; ours 0.21). So the bend comes from the mixing. The models do see a repair of a third: the free filter removes 35 % of the error of size and 32 % of the error of phase and gets 0.48 of the loss of opinion back. The rule "stop a candidate under half of the way" is withdrawn.
- **In work (branches wip/geckospeach-constants and wip/geckospeach-groups):** are the fixed constants of the voice wrong, or is the model too poor? And in which sounds, bands and moments is the loss?
- **A fault at the stops** (M, 24 sentences of the man, [record, section 9](https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-fit/geckopeach/research/network-or-engine-20261230/README.md)): the page opens the mouth up to 13 ms from the right time and shuts it before the filter of the microphone. Both repairs together give UTMOS22 +0.07 of a loss of 0.24. The second repair (`lastValve`) is ready; the first needs a better rule for the time.
- **The new lengths are live** beside the old ones: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-9/ . Wrong words in speech noise (Parakeet): woman 11.9 to 8.3 %, man 14.4 to 12.4 %; only the change of the woman is larger than the error.
- The man has nearly the same tune in each sentence: 0.40, readers up to 0.36 (M).
- Some short lists still have no pause (M).
- Words in noise are not tested for the men with the new melody.

**Runs now:** the independent check of the clearer men comes next. Two new jobs: `wip/geckospeach-lost` measures in which part of the chain the naturalness gets lost; `wip/geckospeach-beat` measures the lengths of the sounds with a more precise tool.

**Waits for the owner**
1. On people-live-8: does "Woman" sound more like a person than "Woman, melody before"?
2. On rhythm-3: is the slower woman better, and is the more even man better?
3. The questions of 29 December, above. The training of the woman's picture network is still not started.

**Branches of the night:** `wip/geckospeach-join` contains `-rhythm2`, `-men2` (up to 05:18 UTC) and `-readers`. Not on master: the engine files of the root folder; the snapshots have their own copies.
