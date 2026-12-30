# The clearer men with the melody of real readers (30 December 2026)
Joined from `wip/geckospeach-men2` (sound, `../men-clear-20261230/`) and `wip/geckospeach-rhythm2` (melody and pauses, `../real-rhythm-20261230/`). `page.mjs` makes the live page people-live-8. `forms.json`: the four men with the new melody.

## Is a vowel too loud with the new melody? (measured, 97 sentences, 1,218 vowels; `../real-rhythm-20261230/repair/levels.py`)
The new melody goes higher than the networks ever heard, and the learned pulses get stronger with the pitch. dB over the loud sounds of the same sentence:

| | highest vowel | vowels over 7 dB |
|---|---|---|
| man, melody before | 6.3 | 0 |
| man, new melody, no repair | 9.3 | 8 |
| man, `softer` [7, 0.9] | 8.4 | 5 |
| man, less regular folds, `softer` [7, 0.9] | 8.4 | 5 |
| lower man, melody before and new (`softer` [7, 0.9]) | 4.6 and 5.2 | 0 and 0 |
| higher man, melody before and new (`softer` [7, 0.9]) | 7.7 and 9.7 | 3 and 9 |

31 of these sentences, 406 vowels, with the worst ones in it (so this is a choice, not a test):

| `softer` | man: highest, over 7 dB | higher man: highest, over 7 dB |
|---|---|---|
| [7, 0.9] | 8.4, 5 | 9.7, 7 |
| [6, 1.2] | 8.2, 2 | 9.5, 5 |
| **[5, 1.2]** | **7.9, 2** | **8.9, 3** |
| [5, 1.5] | 7.8, 1 | 8.9, 4 |

Taken: [5, 1.2] for all four men. How loud real readers make such vowels was not measured. No person has listened.

## Open
- The form `presentclear` with the melody of before has one sample of 1.15 (text x91 of that list): over 1.0 the browser cuts it. With the new melody the largest sample is 0.95.
- Words in noise of the joined men: not tested.
