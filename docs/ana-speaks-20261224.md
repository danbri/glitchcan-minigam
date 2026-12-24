# Ana speaks: the voice of Geckospeach moves her lips and jaw (2026-12-24)

Request of the owner (2026-12-24): connect with the newest Ana, by reference and without a copy of code. This is the first step of
[one performance](geckospeach-body-20261224.md).

## Test rule, written before the first run

Ten sentences of ordinary speech with many P, B and M (written before the first run, not changed after it):

1. My mum put the bread in the bag by the back door.
2. Please bring me a cup of coffee and a piece of apple pie.
3. Bob promised to paint the bathroom before Monday.
4. The bus stopped near the park, but nobody came out.
5. Maybe we can meet at the pub about half past seven.
6. I bought a pair of brown boots for the trip to Berlin.
7. The baby stopped crying when she saw the rabbit jump.
8. Put the map on the table and point to the museum.
9. Mum, may I borrow your blue umbrella tomorrow morning?
10. It is impossible to sleep when the pipes bang all night.

Man 3, rate 1.3, pitch 0.8. The true tracks of the voice, the true `Face` and `Reflexes` of Ana with her resting face, 60 pictures in a
second, and the face moves in each second picture, as in the app (`docs/studies/faces/body.js`: at most 32 times in a second). Four starts of the
picture clock (0, 1/4, 1/2 and 3/4 of its period).

What the voice closes: a P or B with a closing in its table of stops, and an M or any P or B with a lip opening below 0.15 cm. The closing in the sound is
the start of the sound in the score; the opening is the release of the stop (P, B) or the end of the sound (M).

| | rule | limit |
|---|---|---|
| a | the lips of the face mesh touch in each P, B and M that the voice closes: in one picture or more, all seven middle pairs of lip points are nearer than 0.35 mm (the limit of `check-face-drive.mjs`) | all |
| a2 | the mouth is not simply shut: in each strong AA, AE, AO, AW, AY the lips are 3 mm apart or more | all |
| b | time from the closing in the sound to the closing in the picture, and from the opening to the opening, on the audio clock | under 40 ms, early or late. A closing after a silence is not heard, so there only the opening counts |
| c | speed of the jaw | 2 rad/s or less, about 0.2 m/s at the front teeth. A choice, no source was read for it |
| d | time of the page for each picture against `do=face` with the same view | measured; the rules for the mouth alone: under 1 ms for each picture |

Then the page in software WebGPU: no errors, the sound runs, pictures of an open vowel, a closed M and a round OO, looked at.
A real phone cannot be tested here.
