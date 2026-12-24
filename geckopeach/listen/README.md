# Blind listening test of the voices (started 2026-12-24, 11:20 UTC)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/listen/ (after the merge). Branch `wip/geckopeach-listen`.
**Do not read this file before you do the test: it says which voices are compared.**

## 1. Why, and the three questions (written before any sound)

The computer judge `ear` is right about two versions of one voice only in part: 10 points are 0.11 to 0.16 MOS, and it is nearly deaf for a voice that is too even (`../research/natural-20261222/judge/CHECK.md`). No person has rated versions of our own voice. So people decide these three:

| | A | B | what the judge says (B minus A) |
|---|---|---|---|
| Q1 | man 2 of the page (`data/net-man2.bin` of master) | the next man `u0` (`data/net-man2.bin` of `wip/geckopeach-g4-man`) | -13.5 +- 1.6 on T20: B better |
| Q2 | `u0` | the more varied `z0`, amount 0.7 (section C4 and B of `../research/natural-20261222/g4man/README.md`) | about +6 on V + M: B worse, but it cannot hear if variation is better |
| Q3 | man 3 of the page (`data/net-voices.bin` of master, voice `man`) | the new man 3 (the same file of `wip/geckopeach-g4-four`) | -12.9 +- 0.9 on T20: B better |

- 4 pairs for each question, and 2 pairs with the SAME file two times (`u0` and the new man 3): how often does a person hear a difference that is not there?
- Texts: `make/texts.json`, 14 new everyday sentences of 7 to 10 words, written by an AI assistant for this test and committed before any sound was made. `make/check-texts.py`: no text has more than 3 equal words in a row with any of 3,896 text files of the project on the three branches, so none is in T20, V, M, S or another set [measured]. All words are in the dictionary.
- One render, seed 0, by the page's own code (`join/say.mjs`). No clip is left out or made again for its sound or a score.

## 2. The rule for the answer (written 2026-12-24, 11:26 UTC, before any sound and any answer)

- For each question: exact two-sided sign test on the answers with a preference. "No difference" is listed and left out.
- **Decided:** p < 0.017 (0.05 divided by three questions). **A hint:** p < 0.05. Else: **not decided.**
- Under 7 answers with a preference nothing can be decided: 7 of 7 gives p = 0.016. One person gives 4 for each question, so **one person alone cannot decide a question.** The smallest number is two persons with the same clear answer.
- How many are necessary [calculated, chance 80 % to get p < 0.017]: if people prefer B in 80 % of the answers, 30 answers (8 persons); in 75 %, 43 (11 persons); in 70 %, 72 (18 persons).
- Limit: the answers of one person are not independent, and all persons hear the same 4 sentences. So `count.mjs` also counts each person as one vote.
