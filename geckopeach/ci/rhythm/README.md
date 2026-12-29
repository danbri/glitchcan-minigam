# The rhythm of our voice, learned from Kokoro, on GitHub (started 24 December 2026)

Owner, word for word: "Seems like we have a lot to learn - if not distill - from Kokoro" and "Python acceptable for offline scripting".
What is learned: when each sound starts and ends, the pauses, the pitch and the level. The sound itself is that of man 3 of the homepage. Kokoro is a teacher and not a part of the product.
Rules before any number: `../../research/natural-20261222/kokoro/README.md`, section A4. Frame: `../README.md`.

## Parts
| file | work |
|---|---|
| `../rhythm.sh` | one leg: `label_<voice>_<k>of<n>` makes labels, `h<values>` trains the present kind of networks, `g<values>` networks that hear the whole sentence, `...spread` also keeps the movement |
| `texts.mjs` | free sentences, in an order that comes from a hash, so each runner finds the same ones |
| `label.py`, `pack.py` | the first half of Kokoro only: steps of 25 ms for each symbol, pitch, energy. No sound is made or kept |
| `prep.py` | labels to rows, with the features of the page (`src/prosody.js`) |
| `train.py` | five networks in the form of the page; the weights go from leg to leg |
| `seqtest.py` | the page's code and the training give the same numbers for a `g` network (largest difference 8e-8) |
| `bank.mjs` | for the arms `...spread`: what the networks do not explain, taken from real readings of Kokoro of held-out sentences |
| `measure.mjs`, `finish.mjs` | the distances, the marks, the rule for the end |
| `guard.json` | 40 sentences of two human readers (CMU ARCTIC bdl and rms, free licence): times, pitch, level; numbers only |
| `exclude.txt.gz` | sentences that must not be in the training: test sets, listening pages, 884 sentences of CMU ARCTIC |

## Why two kinds of networks
The pilot on 9,000 sentences (`../../research/natural-20261222/kokoro/README.md` and `docs/geckospeach-kokoro-20261224.md`, on the branch wip/geckospeach-kokoro) found: more sentences and wider networks help little, the inputs are the limit.
So the `h` arms ask how far the present form goes. The `g` arms have the same inputs, but two layers of GRU read the whole sentence forward and backward, as Kokoro's own length network does.
They need the class `SeqNet` in `src/prosody.js`, which is only on wip/geckospeach-ci. With the timing files of today the changed file gives the same numbers as before.

First legs on a runner (24 December, 21:33 UTC, under 2 minutes of training each), against the rhythm of the homepage: `h48` on 67,787 sentences: length error -43 %, pitch error -40 %. `g48` on 11,427 sentences: -49 % and -47 %. So the whole sentence as input is worth more than six times the sentences.

## Texts and licence
Common Voice, `server/data/en`, one fixed commit, CC0 1.0: about 46,000 sentences that people gave and about 190,000 of its file `wiki.en.txt` (single sentences that the project took from Wikipedia). 3 to 28 words, each word in our dictionary.
Kokoro-82M is Apache-2.0; its card names no limit for such use. It says that a part of its own training sound came from closed speech services. The owner decided on 24 December 2026, about 21:30 UTC, word for word: "Learning FROM KOKORO is ok". So a rhythm of this work may go to the homepage; before that, an independent check and the owner's ear are necessary.
One sentence in 20 (id starts with h) is never in a training.

## Labels
Branch `ml/geckospeach-labels`, folder `rhythm/labels/`, files of up to 1000 texts, about 0.3 MB each: pitch in steps of 0.1 semitone, energy in steps of 0.1 (ln), lengths exact, and the text. Read one with `pack.load(file)`.
A file never changes; a leg makes only the files that are not there. So a lost leg loses only itself. Women (`heart`, `bella`, `emma`): the CC0 sentences of people only, for a woman's voice. The arms `g96heart` and `g96spreadheart` learn the rhythm of `af_heart` (the woman with the best mark in Kokoro's own list) for the sound of woman 2, with rate 1 and pitch 1 of the homepage. The two human readers are men, so the guard gives no mark there.

## Measures of a training leg
- `length_error` (ln), `pitch_error` (semitones), `level_error` (dB): distance to Kokoro on up to 1000 held-out sentences, after one common factor or shift. `..._vs_today_pct`: against the rhythm of the homepage.
- `guard_...`: the same against the two human readers. More than +10 % gives the mark "guard worse".
- `movement_length`, `movement_pitch`: size of the movement, 1 = Kokoro's own. Under 0.85 gives the mark "flat". An arm `...spread` has more error by its nature: an added real deviation is not the one of this sentence.
- End of an arm (fixed before the first leg): all labels used, and two legs one after the other with less than 0.5 % progress in length and in pitch.
- No number here says that a rhythm sounds like a person. The owner's ear decides.

## Use of a network
`net/rhythm.json` of a leg is a file for `new Prosody(...)` in place of `data/prosody-man.json`. Its mean pitch and mean length are those of the present file, so rate 1.3 and pitch 0.8 of the homepage keep their meaning.
