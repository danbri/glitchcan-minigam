# Attack on the joined voice of join2 (started 2026-12-23 23:23 UTC)

Object: branch `wip/geckopeach-join`, commit 1ec8cb1b9, proposed as the new form of the trial voice "man 2". No person has listened.

## 1. Rules, written before any sound of these texts was made
**Texts.** `texts.json`: 20 new texts (6 statements, 6 questions, 3 with numbers, 3 with names, 2 long). Written by the checker. No choice is made with them.
**Voices, from text, four seeds (0 to 3), mean of the four, paired by text.** P = the page now: `src/` and `data/` of origin/master, not the `mixA` of join2. K = network k8 (file of `wip/geckopeach-r3-net`) with the timing of the page. X = this branch, no options.
**Rules.**
1. `ear`: X is lower than P by more than 2 paired SE. If not: "better than the page" is not confirmed.
2. Price against K: X minus K is reported. It is an owner's choice, not a safety rule. "About 2 points" is confirmed if 2 is inside 2 SE, and refuted if not.
3. Words (two judges, seeds 0 and 1): X is not worse than P by more than 2 paired SE, and not by more than 1 point of the words. If over 1 point but inside 2 SE: "unproven".
4. `score2.py --texts`: X gets FAIL on not more than 1 of 4 seeds, and not more FAILs than P.
5. Faults of the sound, all 80 files of each voice. Clipping: no sample at 0.99 or more. Gaps: no silence of 25 ms or more inside a vowel, nasal or liquid. Jumps of level: largest step between 5 ms frames inside vowels; X not more than 1.25 times the rate of P for steps over 6 dB. Clicks: sharp peaks of the high band (over 6 kHz) of 2 ms or less that are not at a stop release; X not more than 1.25 times P. The ten worst places of X are drawn and looked at.
6. Pitch, from the glottal times of the page's own code: the end of a yes/no question (q1 q2 q3) rises, the end of the other texts falls (last 0.25 s of voice against the lowest point or the middle of the text); X does not have more wrong ends than P. No pitch out of 55 to 260 Hz; no step of more than 3 semitones between two periods in a vowel.
7. man, woman, boy, girl: the same bytes as origin/master, speech (all texts, one seed) .
8. Page: loads and speaks with "man 2" at 320x568, 375x667, 390x844 and 844x390; no console error, no wider than the screen; with the CPU slowed 4 and 6 times: gaps in the sound (underruns) and time to the first sound, X against P. X must not be worse than P by a kind of failure that P does not have.
**Safe for master as a trial** if rules 1, 3 (not refuted), 4, 5, 6, 7, 8 hold.
Also checked from the files: rules changed after results, test texts in the training or in choices, fairness of the control.

**Added 23:34 UTC, after the scores of P, K, X, before any sound of these two forms** (rules 1 to 8 are not changed). Two small tests to find the cause of two faults, not new candidates: X-yn = X with the ends of yes/no questions drawn only from the two kinds that rise (kinds 4 and 5, their shares kept). X-on = X with no one-time deviation of the first periods (`irr.on` away, `start` 5 as on the page). Reported: `ear` against X on the 20 texts, the count of wrong ends, the steps over 3 semitones. X-yn is recommended if it repairs the ends and `ear` of q1 to q3 is not worse by over 2 SE.

## 2. Answer (2026-12-24 00:24 UTC) [measured if not marked; no person has listened]

**Not safe for master as it stands: rule 6 does not hold (question ends).** All other safety rules hold. The gain over the page in `ear` is real on new texts. One small change to the timing file repairs most of the question fault.

| 20 new texts, four seeds, paired by text | page (P) | `k8` (K) | joined (X) | X minus P | X minus K |
|---|---|---|---|---|---|
| `ear` x 100 | 51.4 | 42.4 | **43.0** | **-8.4 +- 1.4** (19 of 20 lower) | +0.6 +- 1.5 |
| words wrong, % of 260 (seeds 0, 1; two judges) | 0.8, 0.8 | 0.0, 0.2 | 0.6, 0.2 | -0.2 +- 0.7, -0.6 (not over P) | |
| gate `score2.py`, seeds 0 to 3 (K: seed 0) | 3 NOT SURE, 1 PASS | PASS | **PASS x 4** | | |
| vowel levels, `own.py`, dB (man 3.78) | 2.83 | 2.90 | 3.17 | +0.34 +- 0.07 | +0.27 +- 0.06 |
| the same, by the aligner of the gate, dB | 3.95 | 3.65 | 3.70 | **-0.26 +- 0.43: not repeated** | |
| pitch speed, `own.py`, semitones/s (man 20.0) | 18.2 | 17.9 | 18.8 | +0.7 +- 0.6 | +1.0 +- 0.7 |
| the same, by the gate | 18.5 | 18.6 | 19.3 | +0.8 +- 0.6 | |
| period to period, `steady.py`, % | 1.52 | 1.50 | 1.62 | +0.10 | +0.12 +- 0.05 |

So on new texts the larger variation is seen in the level by one of two measures; the faster pitch is under 2 SE; the change of the periods is about 2 SE.

**Rule 1 holds. Rule 2:** +0.6 +- 1.5: "about 2 points" is not refuted and not shown here. **Rule 3 holds. Rule 4 holds.**
**Rule 5 holds.** No clipping (peak 0.77), no gap, no click away from a release, level steps over 6 dB in vowels 0.16 /s (P 0.24). The ten worst places (releases of T and CH, voice starts, level steps) were drawn: clean. But X has higher peaks: 32 of 80 files reach the limiter of the page (P 5, K 9), and it is 0.6 dB louder.
**Rule 6 does NOT hold.**
- (a) Ends: 7 of 80 wrong (P 3). q3 "Are you coming with us to the park on Sunday?" falls like a statement in the reading of the page (seed 0); q6 "... or shall we wait for Peter?" rises at its end in 3 of 4 seeds. 30 more yes/no questions, seed 0 (`questions.mjs`): 30 rise with P, **20 of 30** with X; eight seeds 240 and 153 of 240. The ends of statements are better with X (0 of 80 rise on 10 texts, P 13).
  Cause: the melody work draws each end from the shares of other speakers (yes/no: 30 % flat or falling; question word and "or": 20 % rising). The same text always gets the same end on the page. The melody work's own adoption rule was NOT met, and its record says "the present voice stays until somebody decides" (`../melody/README.md`). `../join2/README.md` brings this change in and does not say it.
  X-yn (yes/no ends only from the two kinds that rise): 29 of 30 (229 of 240), wrong ends 4 of 80, `ear` of q1 to q3 +1.4 +- 0.9, all texts +0.4 +- 0.2: recommended by the rule of section 1. "A, or B?" and question words then still rise in 20 %.
- (b) Pitch steps over 3 semitones between two periods in a vowel: 80 (P 1). 79 are in the first four periods of a voiced part (`irr.on`). My rule was too strict: the man has them too (12.4 for each 1,000 pairs; X 6.8, P 0.1). But in the first four periods X has 42 and the man 16. They are weak (median 13 dB under the vowel). Without `irr.on` (X-on): 6 steps, `ear` +0.3 +- 0.5, change of the periods 1.60 against 1.62 %. So `irr.on` gives nothing that these measures see.
**Rule 7 holds:** speech and song of man, woman, boy, girl, man168 the same bytes as origin/master (e710979af).
**Rule 8 holds:** widths 320, 360, 375, 390, 768, 844: no sideways scroll, no error; `check/stress.mjs` 0 failed; `net-page-check` 0 failed at full speed. Long text with the page thread 4, 6, 10 times slower: 0 gaps for X and for P (3, 2, 1 runs; `slow.mjs`). `net-page-check --throttle 4` and `6` give gaps in the long text for both (P 3 and 45, X 26 and 111, one run each, busy machine): the recorder of that test blocks the page thread. The sound itself costs 16 % more CPU (205 against 177 ms for 1 s, `cost.mjs`). Not tested: a slow audio thread, a real phone.
**Old files in the browser cache** (GitHub Pages: 10 minutes): new code with the old timing file does not speak ("Could not load the trial voice: Cannot read properties of undefined"). Old weights with new code speak.

## 3. The files and the rules of join2
- No T20 or V sentence is in the training list (835 sentences of bdl), the level data (V only for the held-out loss) or the timing data; no five words in a row of M or T20 are in the training texts. V and M were used for choices, as said there. T20 was scored before in other work, as said there.
- The rules of join2 were only added to, never changed (all versions of the README compared). F0 and F0b came after the cheap test and are marked so; the first `ear` of J1 or J0 is from 21:47 UTC, two hours later.
- The acceptance by `ear` (+1.8 +- 0.8, limit 2) depends on the texts: without the 20 yes/no questions of M it is +2.3 +- 1.0 (n = 50), on V alone +3.4 +- 1.8. It is a pass by the letter, not a proof that the cost is under 2.
- The control J0 is fair: same start, data, steps, seed, loss; only the level input differs. K, the merged code and its own branch give the same bytes (20 of 20). The page files give the scored voice (20 of 20). The error of the vowel level at factor 1, done again: 0.85 dB (60 training sentences).

## 4. How to repeat
`../join/say.mjs` with the `src` and `data` of each branch, seeds 0 to 3, `texts.json`; `../ear/ear.py`; `../join/words.py`; `score2.py --texts`; `faults.py`, `periods.py`, `ends.py`, `questions.mjs`, `cost.mjs`, `slow.mjs` here; `../join2/var4.py` and `steady4.py` with this folder in place of `join2/e`. Each `ear`: `ear.json`; words: `words.txt`.
