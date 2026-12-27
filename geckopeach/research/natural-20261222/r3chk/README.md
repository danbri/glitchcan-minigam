# Final check of round 3: network, melody, speakers (started 2026-12-24 03:21 UTC)

Branch `wip/geckopeach-r3-check`. The task: find faults in the results of round 3 before they go to the live page. No person has listened.
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. +- is 1 SE, paired by text.

## Answer (2026-12-24, 04:24 UTC) [measured if not marked; no person has listened]

On 20 texts that nobody had used (`join/texts-e.json`, one time), **all claims hold**, also with the limit for eight comparisons (2.9 SE).

| voice, from text, n = 20, four renders | `ear`, reference none4 | against y574 | words wrong of 261 |
|---|---|---|---|
| Y: y574, the trial voice of 23 December | 57 +- 5 | | 1.3 % |
| K8: network part alone | 48 +- 5 | **-8.1 +- 1.0** (20 of 20 lower) | 1.2 % |
| MEL: melody part alone | 52 +- 4 | **-4.2 +- 0.6** (18 of 20) | 1.6 % |
| J: man 2 of the page now | 46 +- 4 | **-10.9 +- 1.8** (19 of 20) | 1.3 % |
| **M3: man 3** | **36 +- 5** | **-20.9 +- 2.2** (20 of 20) | 1.4 % |
| live man (one render) | 109 +- 4 | | 1.1 % |
| **W2: woman 2** | **37 +- 5** | | 1.0 % |
| live woman (one render) | 111 +- 5 | | 1.7 % |

J against the live man -63.2 +- 2.7; M3 against the live man -73.2 +- 4.4; **M3 against man 2 of the page -10.0 +- 2.5** (17 of 20); W2 against the live woman -73.9 +- 3.6 (20 of 20).
Without UTMOS22 the signs and sizes stay (M3 - J -10.9 +- 2.0). With the usual reference of `ear.py` (two seeds): K8 -7.6 +- 1.3, MEL -2.8 +- 0.8, J -8.3 +- 1.8, M3 -16.1 +- 2.3, M3 - J -7.7 +- 2.4.
No voice makes fewer or more wrong words than another. One wrong word in almost each count (n2) is a fault of the scorer: it reads "£9" as dollars.

| part | safe for master as a trial? |
|---|---|
| network (`k8`, now in `J1`) | **yes**; it is on master and live since 24 December, 00:42 UTC |
| melody | **yes, in the form on master** (yes/no ends only from the kinds that rise). Not in the form of the branch `wip/geckopeach-r3-melody`: there one third of the yes/no questions do not rise (`../join2chk/README.md`) |
| speakers (man 3, woman 2) | **yes, together with `page-repair.patch`** (section 5) and if the page does not call man 3 "nobody's voice". Section 4 has two limits of mine that man 3 does not meet by the letter |

Listen (45 s; three texts, first of three kinds, no selection; each time y574, man 2, man 3, live woman, woman 2; same loudness): `clips/y574-man2-man3-livewoman-woman2.mp3`.

## 1. State when I started [measured, git]

The task text is older than master. **The network `k8` and the melody were joined and are already on master** (e342811c4, 2026-12-24 00:42 UTC, network `J1`), after the check in `../join2chk/README.md`. So for these two parts this check is after the fact. Only the speakers part (branch `wip/geckopeach-r3-speakers`, 76614e060) is not on master.

| short name | what | source of code and data |
|---|---|---|
| Y | trial voice y574, as it was live on 23 December | e710979af |
| K8 | network part alone: `k8`, old timing | 74cbbba66 (r3-net) |
| MEL | melody part alone: `y574`, new pitch | 91a8f5eae (r3-melody) |
| J | "man 2 (trial)" on master now | c05f07eb5 |
| M3, W2 | "man 3" and "woman 2" | 76614e060 (r3-speakers) |
| LM, LW | live man, live woman | c05f07eb5 |

## 2. Rules, written 03:35 UTC, before I opened `join/texts-e.json` and before any sound of it

**Texts E**: 20 texts, one use, this one. Each voice exactly as its files above say, no option. Network voices: seeds 0 to 3, the mean of the four. LM and LW: one render (they have no seed).
**Main score:** `ear` with the reference `none4` (`../speakers/score4.py`), for all voices, because the other references hold bdl, rms, slt and clb and the voices learned from them. The usual reference is reported beside it for the men.
**"Better" = `ear` lower by more than 2 paired SE AND words wrong (two judges, seeds 0 and 1) not over 2 points more.** If not: not confirmed.

| # | comparison | claim |
|---|---|---|
| E1 | K8 - Y | the network part is better |
| E2 | MEL - Y | the melody part is better on mixed texts (its own report: only -2.5 +- 1.1 on V, questions not proven) |
| E3 | J - Y and J - LM | the voice on the page now is better than the one before, and than the live man |
| E4 | M3 - Y, M3 - LM, M3 - J | man 3 is better than all three |
| E5 | W2 - LW | woman 2 is better than the live woman |

Eight comparisons on one set: I also give the limit with a Bonferroni correction (2.9 SE in place of 2, t with 19 degrees of freedom is a little more). A result between the two limits is called "weak".

**Safety rules.** A part is safe as a trial if all of these hold:
1. *Leak:* no text of T20, V, N, C, D, E, M, M2 in the training of the weights or of the timing file, also through other speakers; no sentence after b0450. (b0149 to b0450 were released by the coordinator at 14:20 UTC on 23 December, before their use.)
2. *Sound of the 80 files:* no sample at 0.99 or more before the limiter of the page and after its gain (1.12); no gap of 25 ms in a vowel, nasal or liquid; level steps over 6 dB in vowels and short high peaks away from releases not more than 1.25 times Y; nothing not finite.
3. *Over 8 kHz* (the judges are deaf there): S and SH, 7.8 to 11 kHz, against the vowels: not over the loudest and not under the weakest of the recorded voices that go over 8 kHz in our store, with 6 dB of room; if there is no such recording, against the live man and live woman with 10 dB.
4. *Pitch:* yes/no questions rise in at least 80 % of the readings, statements rise in at most 20 %; no pitch outside 55 to 260 Hz (man), 90 to 400 Hz (woman).
5. *Old voices:* man, woman, boy, girl, man168 and man 2 give the same bytes as master.
6. *Page:* loads and speaks at 320, 375, 390 and 844 px wide, no error, no sideways scroll, change between the voices in all orders, missing file, slow file, slow processor: not worse than master.
7. *Licences:* each new source of data has a known licence, and the names that the licence asks for are in the repository.
8. *Copy of one speaker* (M3, W2 only; `J` is reported): see section 3.

If a rule fails and a small repair removes the fault, I say "safe after the repair" and repeat only that rule. `ear` on E is not measured again to choose something.

## 3. Rule for "a copy of one speaker" (03:35 UTC, before the numbers)

The speakers record compares MEANS of 80 clips, and its strict limit is not met for man 3. I add a test for single clips, as a speaker check for entry does it.
For each of the three recognisers: the enrolled voice = the mean vector of the 20 recordings of a speaker. Threshold = the value that 1 % of the clips of OTHER real speakers of the same sex exceed (10 ARCTIC speakers). Real clips of the right speaker (left out of the mean) must pass in 90 % or more, or the recogniser is not used.
Then: which part of the clips of our voice passes as bdl, rms, slt, clb (and as each of the other six)?
- **Copy**: 50 % or more pass as one speaker in two of three recognisers.
- **No copy**: 10 % or less in all three.
- Between: "a machine can take some sentences for this speaker".
A copy does not make a trial unsafe by itself (man 2 on the page is a copy of bdl, known, and the owner has not decided on the speaker rule), but the claim "nobody's voice" is then refuted and must not be on the page.

## 4. The safety rules, one by one (03:25 to 04:24 UTC) [measured]

1. **Leak: holds.** Read from the data files of the trainings (`leak.py`): 574, 581, 581 and 580 sentences of bdl, rms, slt, clb, last one b0140; 0 of T20, V, N, C, D, E, M, M2 and of the 20 texts of `join2chk`, through any speaker. Two texts of E have four usual words in a row that are also in the training ("you want to go", "come back in a"); one T20 sentence too, for rms, slt and clb.
2. **Sound: no clipping, no gap, no short peak, nothing not finite in 480 files.** Highest peak after the gain of the page: man 2 0.82, man 3 0.56, woman 2 0.49.
   **By the letter man 3 fails one limit:** level steps over 6 dB in vowels 0.71 for each second, Y 0.28 (my limit: 1.25 times Y); woman 2 0.14. Looked at after the result: the steps are at the edges of vowels, after F S T and at the first period; the five largest are clean in the picture; recordings of the four speakers have 2.5 to 4.6 with the same measure (`steps.py`). So I judge that my limit was wrong and not the voice. The low pitch is not the cause (man 2 at 111 Hz: no change).
3. **Over 8 kHz: holds.** 7.8 to 11 kHz against 0.2 to 4 kHz, whole texts: man 3 -36, woman 2 -38, man 2 -39, live man -27, live woman -28 dB. There is no S that is too loud. But all network voices are 9 to 12 dB weaker there than the live voices, because they learned from 16 kHz recordings. No recording in our store goes over 8 kHz, so I cannot say which is right.
   Under 8 kHz (`hiss16.py`): S of man 3 -5.7 dB against the vowels (bdl -10.2, rms -3.0); SH of woman 2 -4.7 dB, louder than both women (clb -8.1, slt -12.4). A person must say if this is sharp.
4. **Pitch: holds for the ends.** 30 yes/no questions, 8 readings: 227 of 240 rise, 0 of 120 with a question word, 0 of 80 statements, the same for master and for the speakers branch. On E: 0 wrong ends of 80 for J, M3 and W2, 7 for Y.
   **By the letter man 3 fails the lower limit:** 51 Hz at the end of some sentences (limit 55). My limit was for a man of 125 Hz; he has 111 Hz. Not a fault for me.
5. **Old voices: hold.** man, woman, boy, girl, man168: 40 of 40 renders the same bytes as master; none of their files is changed. man 2 with the code of the speakers branch: 20 of 20 the same bytes. The live site has the bytes of master (6 files compared).
6. **Page: two faults, both repaired in the patch** (section 5). Good: 320, 375, 390 and 844 px, three voices each, no sideways scroll, no error; all 20 changes between five voices while they speak; missing file; Speak by touch and key; page thread 4 and 6 times slower, 27 s of text, two runs each: 0 gaps for all three.
7. **Licences: hold, with credits to add.** ARCTIC: the card of the copy says MIT; the file COPYING of Festvox, the tools of the same authors, asks to keep the names (the file in the ARCTIC packages itself was not read). LibriTTS: CC BY 4.0 (card read again). LibriTTSLabel: no licence text, and no file of it is here. The page did not name LibriTTS: added in the patch. No sound of a corpus is in the repository.
8. **Copy of one speaker** (section 3, `verify.py`; real clips of the right speaker pass in 100 % in all three recognisers):

| clips of E that pass as this speaker, % (ResNet34 / TitaNet / ERes2Net) | bdl | rms, slt, clb and six other ARCTIC speakers |
|---|---|---|
| man 2 of the page | **78 / 99 / 91** | 0 |
| y574 | 0 / 92 / 44 | 0 |
| **man 3** | **0 / 0 / 0** | 0 |
| **woman 2** | **0 / 0 / 0** | 0 |

- **Man 2 on the live page is a copy of bdl for a machine. Man 3 and woman 2 are not a copy of any of the ten speakers**, by my rule.
- The strict limit of the speakers record (means of 80 clips): **man 3 does not meet it on E too**: rms 0.31 / 0.38 / 0.28, bdl 0.21 / 0.39 / 0.22, limits 0.24 / 0.31 / 0.25. Woman 2 is at the limit again: clb 0.3261 in TitaNet, limit 0.3264.
- "A quarter of each speaker" is not exact for woman 2: her weights are 0.57 bdl, 0.25 rms, 0.25 slt, -0.07 clb and six scaled persons with +-0.32. Man 3 has nothing of clb.

**Gate `score2.py --texts`, one render, a report:** man 2 PASS, man 3 PASS, **woman 2 FAIL by fault7** (0.44 +- 0.05, limit 0.42). Its reference holds bdl and slt, so it is not a clean test for these voices.

## 5. Two faults of the page on the speakers branch

`page-repair.patch` (apply with `patch -p1` on `wip/geckopeach-r3-speakers`). With it `pages3.mjs` has 0 failed of 45, `net-page-check` and `net-text-test` pass.
1. **A voice speaks that nobody asked for.** Press Speak with man 2, change to woman 2 while man 2 loads: woman 2 starts by herself. The page reads the name of the voice after the load, not at the press.
2. **Old files in the cache of the browser** (GitHub Pages: 10 minutes). With the old `net-player.js`, or the old `net-voice.js`, `net-timing.js` and `prosody.js`, man 2 and man 3 do not speak after the merge; one of these cases shows "Ready" and is silent. The old voices always speak. Repair: a version in the names of these four imports.

**On master now (live):** the note below the menu says that the rise of a yes/no question is a rule. That is not true since 24 December, 00:42 UTC: the ends come from LibriTTS readers. The text of the speakers branch and the patch correct this.

## 6. Were rules changed after a result? (all versions of the three records compared)

- **Network:** no rule was changed. One planned control run was left out before any result, and the record says so. Set N was scored after the choice.
- **Melody:** its own rule for questions was NOT met, and the record says so. The coordinator took it into the page all the same. The first periods (rule 6) also did not reach the target in the sound and were kept after the result. The general rule on V was met, and E confirms the gain on mixed texts. E has only two yes/no questions, so it says nothing about questions.
- **Speakers:** four changes, all written down. The second likeness rule was changed before a mixed voice existed. The strict limit for the man was replaced by a weaker one after the two men that met it had failed by `ear`. Man 3 was a fourth finalist after a limit of three. Woman 2 was the fourth one that was measured, after T20 had been scored for another woman; T20 was scored three times. So V and T20 are not clean for these two voices. **E is clean, and it agrees** (T20: 33 and 34; E: 36 and 37, on texts that are harder for all voices).
- The sentences b0149 to b0450 were released by the coordinator, not by a rule of the start. The network of man 3 and woman 2 does not use them; the timing of man 2, 3 and woman 2 does. b0451 to b0539 were not used by the files that I read.

## 7. What this check does not show

- No person has listened, and no iPhone or Safari was used.
- One training with one seed for each network. Another seed can change `ear` by up to 5.5 points (`docs/geckopeach-naturalness-20261222.md`). M3 - J is -10 and larger than that; K8 - Y (-8) also; MEL has no such noise from a network.
- All voices use the rhythm and melody of one man. Texts E are used now: write new texts for the next test.

## 8. Repeat

`say.mjs` with `src=file://<checkout>/geckopeach/src/` and seeds 0 to 3; `../speakers/score4.py` (on the speakers branch), `../join/words.py`, then `final.py <folder>` (all values: `results.json`). `leak.py`, `steps.py`, `hiss16.py`, `verify.py`, `pages3.mjs`, `slow.mjs`: the help is at the top of each file.
