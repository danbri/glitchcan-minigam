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

## 2. Results (working notes, 2026-12-24 00:01 UTC) [measured, 20 new texts, four seeds, paired by text]
- Rule 1 holds: `ear` P 51.4, K 42.4, X 43.0. X minus P **-8.4 +- 1.4** (19 of 20 lower), X minus K +0.6 +- 1.5.
- Rule 5 holds: no clipping, no gap, no click away from a release; level steps over 6 dB in vowels 0.16 /s (P 0.24). But X is louder and has higher peaks: 32 of 80 files reach the limiter of the page (P 5, K 9).
- **Rule 6 does NOT hold.** (a) Wrong ends 7 of 80 (P 3). 30 more yes/no questions as the page says them (seed 0): 30 rise with P, **20 of 30** with X; eight seeds 240 of 240 and 153 of 240. The melody work draws the end from the shares of other speakers. Its own adoption rule was not met ("the present voice stays until somebody decides", `../melody/README.md`), and `../join2/README.md` does not say this. (b) Pitch steps over 3 semitones between two periods in a vowel: 80 (P 1), all but one in the first four periods of a voiced part. The man has them too (12.4 for each 1,000 pairs, X 6.8, P 0.1), but in the first four periods X has 42 and the man 16. The sound at these steps is weak (median -13 dB against the vowel).
- Rule 7 holds: speech and song of all present voices the same bytes.
- Rule 8: widths 320, 360, 390, 768 no sideways scroll, all faults of `check/stress.mjs` 0 failed. Page thread 4, 6 and 10 times slower: 0 gaps for X and P (`slow.mjs`). The CPU of the sound itself is 205 ms for 1 s (P 177). The audio thread was not made slower; no phone was tested.
- The page files are the voice that was scored (20 of 20 the same bytes). K in the merged code is K of its own branch (20 of 20). No T20 or V sentence is in the training lists, the level data or the timing data.
- The rule for the `ear` in join2 (+1.8 +- 0.8, limit 2) depends on the texts: without the 20 yes/no questions of M it is +2.3 +- 1.0.
