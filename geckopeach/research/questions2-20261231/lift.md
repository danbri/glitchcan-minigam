# A weaker lift for the woman's very short questions: `womanask3` (started 31 December 2026, 21:30 UTC)

Branch `wip/geckospeach-ask3` = `wip/geckospeach-ask2-check`. Start: the live page `people-live-23` (master). Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only a person's ear proves a good voice.**
Sections 1 to 4 and all texts were written and pushed before any sound or number of this work.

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
