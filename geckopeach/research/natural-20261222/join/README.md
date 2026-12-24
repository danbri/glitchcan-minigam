# Join of the timing model and the network voice (2026-12-23)

Record with rules and results: docs/geckopeach-netvoice-20261223.md, part 2 (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-netvoice-20261223.md; until it lands on master: branch `wip/geckopeach-netvoice`).

| file | what |
|---|---|
| texts-d.json | 20 texts for finding faults and for choices |
| texts-n.json | 20 texts of the test, used one time on 2026-12-23. They are used now: write new texts for the next test |
| texts-e.json | 20 texts, used one time on 2026-12-24 (../r3chk/README.md). Write new texts for the next test |
| say.mjs | the trial voice from text, offline, with the code of the page |
| words.py | wrong words, Whisper small.en and Parakeet-TDT |
| faults.py | clicks, level, silence |
| same-inputs.mjs | inputs of the network against pros/say.py |
| results.json | all scores, transcripts and faults of D and N |
| clips/new-texts-man-then-man2.mp3 | 31 s: the first text of the first four kinds of N (h1, q1, n1, p1): each time the live man, then man 2. No selection by ear or score |
