# A weaker lift for the woman's very short questions: `womanask3` (started 31 December 2026, 21:30 UTC)

Branch `wip/geckospeach-ask3` = `wip/geckospeach-ask2-check`. Start: the live page `people-live-23` (master). Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only a person's ear proves a good voice.**
Sections 1 to 4 and all texts were written and pushed before any sound or number of this work.

## Results in short (written at the end)
**The weaker lift fails. No page is made; the live page keeps `womanask2`.** (M)
- **Rule 1 (likeness) is not met by -1.5 semitones, and not by the one more try with -2.** One of the three models (titanet) stays over 0.35 on very short questions alone. The other two models and the mixed text are under it.

| likeness in titanet, nearest reader (limit 0.35) | -1.5 | -2 | `womanask2` (live, 0) | `womanask` (no lift) | `womandrift` (older) |
|---|---|---|---|---|---|
| set 1, 40 very short questions | **0.364** | (0.365) | 0.385 | 0.346 | 0.377 |
| set 2, 40 others | **0.366** | **0.363** | 0.381 | 0.356 | 0.377 |
| both sets | **0.367** | - | 0.385 | 0.353 | 0.376 |
| normal mixed text, 50 | 0.317 | 0.317 | 0.317 | 0.317 | 0.316 |

  In brackets: measured after the decision, only to report it. The other two models are at 0.29 or less in all rows.
- **The lift is only a small part of the cause.** The lift of `womanask2` adds about 0.03 to `womanask`, -1.5 adds 0.012 (0.005). But with no lift at all she is at 0.353 on the 80 questions. And the texts of set 1 said as statements ("Again.", no lift, no rise) give **0.370**, nearest reader clb. So the measure is high for this woman on very short sounds of any kind. No lowest place can bring her safely under the limit there. The 0.329 of check.md came from its 44 texts; on new texts it did not come back.
- **The other rules for -1.5 and -2:**

| 80 new very short questions | -1.5 | -2 | `womanask2` | `womanask` |
|---|---|---|---|---|
| more than 2 dB under the older form (limit 2) | 2 | **3, not met** | 0 | 10 |
| go up | 78 | 78 | 78 | 78 |
| mean gain over `womanask`, dB | +0.54 (0.12) | +0.45 (0.11) | +0.81 | |
| softest tenth, less her usual sentence, dB | -1.9 | -2.4 | -1.6 | -3.4 |
| clicks each second | 0.017 | N | N | 0.028 |
| wrong words, noise of a fixed loudness, less `womanask` | -1.1 (0.9) points of 100 (met) | N | N | |

  For -1.5 also met: other texts, 47 persons of the live page, and all 130 texts of `womanask2` and `manask2`: the same samples; 168 odd sounds: all finite.
- **What I propose (I):** keep `womanask2` and correct one sentence of page 23 (section 6). -1.5 is no good exchange: 0.02 less likeness, still over the limit, and a third of the gain is lost.
- **A choice for the owner, not for me:** the limit of 0.35 was, as far as I read the older records, always used on sentences and on usual questions, not on very short texts alone (I). If it must also hold on very short texts alone, this woman does not meet it with any form of the questions, also not with the older ones. I do not change the limit after I saw the numbers.
- N: a person's ear; iPhone, Safari; the man on these texts; what the same three models give for real readers who say only one to three words (that would tell if 0.35 is a fair limit there).

## 1. What
`womanask2` lifts a question of one to three words until its lowest place is not under her usual pitch. In [check.md](check.md) she was then over our limit of likeness on such questions alone (0.365, limit 0.35). `womanask3` is the same person, but the lowest place is not under **-1.5 semitones**. The man stays `manask2`.

## 2. Texts (`lift/data/texts.json`)
Set 1 = `a` (40), set 2 = `b` (40): very short questions, 14 of one word, 13 of two, 13 of three in each. Normal mixed text (50) = `s` statements (24), `l` longer yes-or-no questions (6), `w` question words (4), `c` "or" (2), `q` very short questions (6), `r` paragraphs with one very short question inside (8). `lift/scripts/new.mjs` looked for each text in all files of `geckopeach/` on master and on the four branches of questions, ends and meaning: 17 of my first list were old and are replaced; now none is found (M).
Noises 3 and 4 of the engine. The scripts of `check/scripts/` measure; they are not changed, except for the names of the persons.

## 3. Rules
1. **Likeness** (nearest of the ten ARCTIC readers): 0.35 or less in each of the three models for set 1 alone, set 2 alone, and the mixed text.
2. Sets 1 and 2 together: at most 2 of 80 more than 2 dB under `womandrift`.
3. At least 90 % go up (2 semitones or more, Praat), in sets 1 and 2 together.
4. Mean gain in loudness over `womanask` above 0.
5. Words in noise of a fixed loudness (four noises, 0 and +6 dB, four recognisers; the texts of sets 1 and 2 that change): not worse than `womanask` by more than 2 SE.
6. The same samples as before: all other texts, all older persons, and also `womanask2` and `manask2` of the live page.
7. No more clicks than `womanask` (48 kHz), all samples finite, also at other speeds and pitches.

**Order:** set 1 and the mixed text first. If -1.5 fails rule 1 on set 1 or set 2, there is one more try: -2 semitones, on set 2 (and the mixed text) only, and the record says so. No third try. If a rule fails there is no page.

## 4. Forecasts (I)
Likeness 0.33 on set 1, 0.335 on set 2, 0.34 on the mixed text; chance that all three are met 75 %. Mean gain +0.7 dB. 1 of 80 more than 2 dB under the older form. 95 % go up. Words in noise -1.5 (1). `womanask2` on the same texts: 0.36.

## 5. Log
- 21:39 UTC, **-1.5 semitones fails rule 1 on set 1** (M): likeness 0.232, **0.364**, 0.197 (limit 0.35; reader ljm). On the same 40 texts: `womanask2` 0.385, `womanask` (no lift) 0.346, `womandrift` (the older form) 0.377. So this set is harder than the 44 texts of check.md, where -1.5 gave 0.329.
- **The second try, -2 semitones: rules written before any number of it.** Rule 1 decides on set 2 and on the mixed text. Rules 2 to 5 are not about likeness; they are asked on both sets (80 texts). After the decision I also measure the likeness of -2 on set 1, only to report it: a reader of this record must know it.
- 21:45 UTC, **-2 semitones fails rule 1 on set 2 too** (M): 0.266, **0.363**, 0.210. The mixed text is fine in all forms (0.317). So by the rules of section 3: **no page, no third try.** On set 2 even `womanask`, with no lift, is at 0.356.
- After that: the other rules for -1.5, and one look that was not planned: the texts of set 1 said as statements ("Again."), to see if the likeness comes from the question or from the short sound.
- 21:54 UTC, words in noise (M; 42 of the 80 texts change, 79 words): fixed loudness -1.1 (0.9), same loudness first +0.6 (0.9), clear -0.3 (1.4).
- 21:47 UTC (M): loudness, ends, same samples, clicks, statements of one to three words: tables in the results; files in `lift/data/results/`. -2 also fails rule 2 (3 of 80).
- Not made, because rule 1 failed: the page folder, page-check, the examples at the output.
- My faults: the first pushed list of texts still had one old text ("The soup needs a little more salt."); it was replaced before any sound. My scratch folder had 209 MB for some minutes (limit 200).
- Forecasts: wrong for the likeness (0.33 and 0.335; it is 0.364 and 0.366) and for the mixed text (0.34; it is 0.317); right for the gain, the ends and the soft texts nearly (2, I said 1).

## 6. The sentence on the live page that is no longer right
Page 23 says: "In very short questions, one of three programs gives her a likeness of 0.37 to one real reader; our limit is 0.35. [...] In other texts the woman keeps the limit. We make a weaker form of the repair for her now." New measures (M) give this text:

> **One number of the newest woman is over our limit.** We do not want a voice to be like a real person. In very short questions alone, one of three programs gives her a likeness of 0.39 to one real reader; our limit is 0.35. Before the repair she was already a little over it (0.353), and very short statements are over the limit too (0.37). In normal text she is at 0.32. We tried two weaker forms of the repair. They were not under the limit either, so we did not change the voice.

The comparison with real readers (0.26 in the middle, 0.46 to 0.52, 0.97) can stay between the sentences.
