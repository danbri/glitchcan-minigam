# Independent check of the second round on questions (started 31 December 2026, 20:20 UTC)

Object: branch `wip/geckospeach-ask2`, commit 0ae36577f, [README.md](README.md). Branch of this check: `wip/geckospeach-ask2-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
I had read the report, the record and its tables of numbers, and the code, before I wrote sections 1 to 5. My texts were written before any sound or number of them.
**No person has judged this. Only the owner's ear decides.**

## 1. Questions
- A. Recordings: do the numbers of the table follow from the score files of the author? Do three of them hold in OTHER recordings (LibriTTS `dev.other`, not used in the record): `ask` less the reader, `ask` less `p`, and a false fall against a false rise where the reader went up?
- C. Very short questions: does the repair do what the report says on MY texts: not softer than the older form by more than 2 dB, up at the end, loudness in the range of readers? Is any question WORSE than on the live page (softer, a smaller rise, the end too high)? "The end is at most 10 semitones over the usual pitch": is this true in the code and in the sound?
- C2. Readers of `dev.other`: are short questions as loud as their other speech, do they start near the usual pitch, do they end about 6.5 over it?
- C3. The limit is three words. Is a question of four short words, or a very short one with a question word ("Why?"), soft for the same reason?
- D, E, B: is "no repair" what the numbers say? I read, I do not measure again (N), except the ends of my own texts.
- F. "The gain in loudness should help in a real room": words in noise of a FIXED loudness, other noises than the author's.
- G. Likeness of the woman: is the 0.359 a fact of the voice or of very short sounds? My texts, and a normal mix of texts.
- H. All other texts and 45 older persons: the same samples? Other speeds and pitches, clicks, sounds that are not finite.
- I. The page as a user, and its text against the numbers. Do the examples show the difference in the right direction, in the sound that goes to the loudspeaker?
- J. Does the report agree with the files?

## 2. Texts
`check/data/texts.json`: o one word (14), t two (14), h three (12), f four short words (8), v a name or "please" (4), x strange ones (12), w question words (6), c "or" in all places (6), p plain (6), s statements (10). `check/data/paragraphs.json`: 8 with very short questions inside, quoted, in a row. Noises 3 and 4 of the engine (the author used 5 and 6). "Mine" = o, t, h (40 texts) if I say nothing else.

## 3. Measures (my own code, `check/scripts/`)
- Loudness: K-weighting (ITU-R BS.1770), the mean over the frames of 100 ms within 20 dB of the loudest one. The author: another filter, 50 ms, 25 dB.
- End: WORLD Harvest (`../questions-20261231/check/scripts/pitch.py`); the author: Praat.
- "Clear change": 2.5 dB or more louder, or the end 3 semitones or more higher, as the author says.
- Recordings: the author's WORLD script (it is the same way as before, that is the purpose), my own choice of recordings and my own table of the results with the readers as groups.
- Noise: my own, a car (deep steady noise), rain (steady, more high sounds), a kitchen (short blows over a hum), three real readers who speak (from `dev.other`). The loudness of the noise is fixed against the usual sentence of the person, at 0 and +6 dB. A soft question stays soft. Second count: each sound with the same loudness first, as the author.

## 4. Rules
"Good for a page" (alone or in the next one) if all are true:
1. Mine: at most 2 of 40 more than 2 dB under the older form, for each person; at least 90 % go up.
2. Mine: at most 2 of 40 worse than live: 1.5 dB softer, or the size of the rise under 2 where it was over 2, or an end higher than the highest 5 % of readers where the live one was not.
3. Words, noise of a fixed loudness: not over 2 SE worse than live; same loudness first: not over 2 SE worse.
4. Same samples for everything that must not change, and for the older persons.
5. Likeness 0.35 or less in all three models in a normal mix of texts (all my 92 texts and the 8 paragraphs), each person. For very short questions alone I report; if it is over 0.35 for the woman I say if the live woman or the older form is there too.
6. The page works, says nothing false, and at least 4 of its 5 example questions show the difference in the right direction for the woman (1.5 dB or more louder, or the end 2 or more higher).
A claim of A "holds" if my number has the same sign and is not over 2 SE (of the two together) from his.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A: recount of his table | equal |
| A: `dev.other`: `ask` less reader; `ask` less `p` | -0.15; 0.00 |
| A: where the reader went up, false fall less false rise: UTMOS22, SCOREQ, DistillMOS | +0.03, -0.02, +0.04 |
| C: mine, more than 2 dB under the older form: new / live | woman 1 / 8, man 1 / 8 |
| C: mine, mean gain; clear changes | +1.2 dB; 11 of 40 |
| C: worse than live | 2 of 80; most of them: a smaller rise |
| C: ends over 10 semitones in the pitch points | 2 of 80 (the code permits it if the part before the end is high) |
| C2: readers, loudness | -0.5 dB, 80 % from -4 to +4 |
| C3: four words | 1 of 8 soft; "Why?" and "Who?" soft in both |
| F: fixed loudness, words | woman +3 points better, man +3; same loudness first 0 |
| G: woman, normal mix; very short alone | 0.345; 0.36. Chance that the mix is over 0.35: 40 % |
| H | holds |
| I | works; the page text "In about one in four ... large" right |
| the end of this check: | "put it into the next page": 60 %; "not before the likeness is lower": 25 % |

## 6. Log
