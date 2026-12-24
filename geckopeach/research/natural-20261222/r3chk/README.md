# Final check of round 3: network, melody, speakers (started 2026-12-24 03:21 UTC)

Branch `wip/geckopeach-r3-check`. The task: find faults in the results of round 3 before they go to the live page. No person has listened.
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. +- is 1 SE, paired by text.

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
