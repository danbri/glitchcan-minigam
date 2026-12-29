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

## What was built

| side | file | what |
|---|---|---|
| voice | `geckopeach/geckospeach.js`, `geckospeach-core.js` | `voice.mouth(ahead)`: lips, tongue, soft palate, sound and strength in the sound that is heard now, or some time later. The numbers are those that made the sound. The audio clock leads |
| rules | `lucidleangoose/src/engine/ana/speech-mouth.js` | from these numbers to `mouth { jaw, shut, open, round }` of the face. No page and no sound in it |
| task | `lucidleangoose/src/engine/ana/speak.js` | the task Speak: text, Say and Stop, four ready sentences, the moods of the task Moods, breath in the chest, a very small movement of the brows |
| panel | `lucidleangoose/src/ana-controls.js` | a new kind of setting: `write`, a line of text; Enter speaks |
| checks | `lucidleangoose/scripts/ana-speak-check.mjs`, `ana-speak-live.mjs`, `tests/ana-speak.test.js` | the measurements below |

**By reference.** Lucid Goose has no file of the voice. The task loads `../../geckopeach/geckospeach.js` from the page's own site when it starts, and
the bundler leaves the address alone. So a better voice is in Ana with no new build. The voice does not know Ana: the homepage only has a link.

The voice is the man of the homepage (man 3, rate 1.3, pitch 0.8). The panel says that it is a man's voice and the only good one today.

## The rules

1. **Jaw.** Each sound has a place of the jaw: low for "ah" (0.2 rad), almost shut for S, SH and T, nearly closed for P, B and M. No faster than 1.8 rad/s, so it
   starts before a closing. The voice has no jaw. These places are choices, not measurements of a person.
2. **Lips.** The lips add the difference between the lip opening of the voice and the opening that the jaw gives. In P, B and M they press together.
3. **Round lips go by the name of the sound** (OO, W, OH, SH). The voice learned from sound only, and its lip length almost never changes (0.02 to 0.05).
   So there is no information about round lips in it. This is the risk that the plan named.
4. **Time.** The muscles of the face need time, so the rules ask the voice 35 ms ahead, and 55 ms ahead for a closing.
5. **Silence.** The reflexes have the mouth again. Before the first sound the lips part, and the chest takes air.
6. **Mood.** Brows and eyes keep the mood. Round the mouth only a tenth of it stays: with a full smile the lips touched in 0 of 280 closings, now in 278 (measured with the open smile too).

F and V: the face has no input for "lower lip to the teeth". They get a smaller opening only. The head does not nod: no input for a small nod exists.

## Measurements (2026-12-24)

Lips and jaw in Node, the ten sentences, `node lucidleangoose/scripts/ana-speak-check.mjs`:

| | first run | final | limit | met |
|---|---|---|---|---|
| a, lips touch in P, B, M | 279 of 280 | 280 of 280 | all | yes |
| a2, strong open vowels 3 mm or more | 114 of 116 | 112 of 116, least 2.2 mm | all | **no** |
| b, closing under 40 ms | 5 of 228 over | 3 of 224 over; middle -2 ms | all | **no** |
| b, opening under 40 ms | 11 of 248 over | 3 of 244 over; middle -12 ms | all | **no** |
| c, fastest jaw | 1.6 rad/s | 1.8 rad/s | 2 | yes |
| d, rules alone | not measured | 0.06 to 0.2 ms for each picture (1.2 ms once, when the machine had no free memory) | 1 ms | yes |

280 = 70 closings, each with four starts of the picture clock. Negative: the picture is early.

- **What is not met.** (b) All misses are in "pub about": the "a" between two Bs is 20 ms long in the voice. The face moves 32 times in a second, so this "a" is shorter than
  one step and the lips stay together. (a2) The miss is the vowel of "promised", 47 ms long between R and M.
- **Between the first run and the final one** the rules were changed with ten other sentences (`--own`) and after a look at the pictures (less lip, more jaw). But the result of the
  ten sentences was seen between these changes, so the final numbers are not from a fresh test.
- **Sound.** The samples are the same as before the change (SHA-256 over 1,251,328 samples, 8 texts). `compact-check.mjs`: 91 cases, 0 faults.
- **Page in software WebGPU** (Chromium, 390 x 780): no errors, the sound is not silent, Say, Stop, end and change of task free the audio; without the files of the voice she says
  one sentence and goes on. On a machine with too much other work the check of sound and jaw failed in one of seven runs (it looked for 2.5 s only; now it looks longer), and the page stopped for lack of memory in two others. Pictures of an open vowel, a shut M and a round OO: looked at, they fit.
- **(d) Page time**, software WebGPU on a busy machine with 4 cores, without drawing: 7.3 ms for each picture with `do=face` (three runs: 9.1, 7.3, 5.6) and 7.9 ms while she speaks
  (11.2, 6.4, 6.2); a second time 5.6 and 6.5 ms. The rules with the questions to the voice: 0.11 and 0.19 ms for each picture in the page. An earlier form asked the browser for the audio clock about 60 times for each
  picture; now it asks once. This says nothing about a phone.
- **Tests of the app** (`npm test`, Node 24): 1911 of 1936 passed, 5 failed. The same 5 failed before the change: missing or other packages in this container, and one address in
  `ana-hair-falls.test.js` when all tests share one process.

## Limits

- Not tested: a phone, Safari, a real loudspeaker, a Bluetooth headset, VoiceOver, a person who looks and listens. The time between sound and picture was calculated on
  the audio clock, not filmed. The picture itself comes one or two screen periods later; this is not in the numbers.
- Before the sound starts, the page calculates on its main thread (about 0.1 to 0.2 s on this machine). A slow phone can miss some pictures then.
- GitHub Pages lets a browser keep a file for 10 minutes. In that time after a change of the voice, files of two versions can be together.
- The first visit of the task loads about 3 MB (2.5 MB is the dictionary, before the compression of the server).
- English only, 200 characters at most.

## Build and release

The task is not live before a new build of the app. Until then the link on the homepage opens Ana with the task Balance and the notice that there is no task Speak.
So release the app before, or together with, the homepage.

    cd lucidleangoose && npm ci && npx vite build --outDir <site>/lucidleangoose/app      # a test build outside the repository
    ln -s <repository>/geckopeach <site>/geckopeach
    node scripts/ana-speak-live.mjs <site> <folder for pictures>

A release goes with `scripts/release/rel2.sh <commit> <message file>` and then `pub-k.sh`, by the session that has the agreement about releases of Lucid Goose
([handoff](../lucidleangoose/docs/handoff-20261224.md)). After it: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=speak&view=face

## In the newest Ana (2026-12-29)

Branch `wip/ana-face-voice`, from `wip/ana-anatomical-paths` (49 links, one shared controller, real hands). What changed for Speak:

- **Controller.** Speak uses the same motor context as Balance and Moods (`contexts` in `src/engine/ana/controller.js`). Without this entry she does not open the task.
- **Breath.** The new body has one clock of breath for all layers and clothes. In Speak the task changes its number (`breathe()` in `actor.js`), and a held breath of a check still wins.
- **Head.** Speech does not turn the head. `head-turn.js` is gone; the head goes with the solver, and only her eyes find the viewer.
- **Address.** `say=` goes away when she changes task, also when the other task is at another place.
- **Voice.** `geckopeach/` is that of master, with `mouth()` and `heard()`, and with the optional sinus of the other branch, which is off for Ana.

Measured again with `scripts/ana-speak-check.mjs`: the same numbers as in the table above (280 of 280, 112 of 116, 3 of 224 and 3 of 244 over 40 ms, 1.8 rad/s).
A standalone snapshot is checked with `node scripts/ana-snapshot-check.mjs <folder> <folder for pictures>`: it serves only that folder at the address that it will have.
