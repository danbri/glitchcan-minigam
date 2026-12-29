# The new voice live in the browser

2026-12-29. Branch `wip/geckospeach-newlive`. M measured, R read, I inferred, N not tested. **No person has judged the voice.**

- First test build that works: commit 2b2dd5a40. A frozen copy of it is on `master`:
  https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live-1/
- The page of this branch: `geckopeach/snapshots/new-voice-live/index.html`. After a merge:
  https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live/
- **Do not compare the loudness in build 1:** there the new voice is 5.1 dB louder than the voice of today (M). In this branch the two are equal.

## What it is

Text -> times and pitch (network g144) -> picture of the sound (network T, 40 bands each 10 ms) -> 29 controls (network hear2) -> the same
physical engine as today. Teacher: Kokoro-82M, voice am_michael, Apache 2.0. The network hear2 began as that of man 3 (`ci/sound/HEAR.md`), which learned from CMU ARCTIC; the table of the releases is from the same four readers. The study of the networks: `../text-20261229/README.md`.

| file | what | bytes | gzip |
|---|---|---|---|
| `new-voice.js` | page side: times, picture, mouth, sentence after sentence | 23,014 | 9,182 with the next one |
| `new-voice-core.js` | audio thread: that of today, for a text whose length is not known yet | 3,005 | |
| `data/new-voice.bin` | the weights, 8 bit | 1,796,141 | 1,647,550 |
| `data/new-voice.json` | scales, bias values, tables | 272,892 | 97,835 |

In all 2.09 MB, 1.75 MB over the network (budget 3 MB). `words.txt` is that of today. `tools/make-new-voice-data.py` makes the data.

Use: `NewVoice` has the interface of `Geckospeach` (`preload`, `create`, `score`, `play`, `stop`, `onstate`), `prepare(text)` and `mouth(ahead)`, which gives
the open lips, the tongue, the nose and the sound that leaves the loudspeaker now. `score()` makes only the first sentence; `play()` makes the
next ones while the first one sounds. `score.duration` makes all of them, so it is slow for a long text.

`geckospeach.js` has small hooks and exports for this, and `layer()` does four rows at a time (two times faster, the same order of the sums).

## Is it the voice of Python? (`tools/new-voice-check.mjs`, 15 texts in 18 sentences, 58 s)

| comparison | result (M) |
|---|---|
| JavaScript 8 bit against Python float: sounds | equal |
| times of the sounds; closings of the folds | within 0.05 ms; within 0.25 ms |
| picture | difference 37.2 dB under the picture (JavaScript float: 38.4 dB) |
| 29 controls (their spread is about 1) | difference 0.017 (JavaScript float: 0.012) |
| samples, JavaScript 8 bit against JavaScript float | difference 36.0 dB under the sound (32.5 to 38.3) |
| level in the bands, JavaScript 8 bit against Python | 0.84 dB less than the difference that another noise makes |
| Chromium against Node, 18 sentences | difference 191 dB under the sound |

What stays between float and Python is not the weights: Python rounds the times, so a step at the edge of a sound can take the other sound (R, I).

**Man 3 is unchanged (M):** 24 texts and settings against the code of `master`, each sample equal (sha256); 5 texts with repair 1 and with repair 2 of
the folds, equal; `tools/compact-check.mjs`: 128 cases, 0 faults; words of 49,497 texts equal.

## Speed

Chromium headless on this machine, load 1 on 4 cores. From the press of Say to the first sample over 0.003 at the loudspeaker node, without the
delay of the sound card. `tools/new-voice-page-check.mjs [folder] [slow]`. All M.

| from the press to the first sound, ms | new voice | voice of today |
|---|---|---|
| first press, files here (it makes the audio context) | 172 | 188 |
| next presses, the text stood there for a second | 61 to 77 | 84 to 139 |
| press at once after a new text | 170 to 241 | 79 to 139 |
| **page thread 4 times slower:** first press | 235 | 495 |
| the text stood there for a second | 66 to 78 | 181 to 527 |
| press at once after a new text | 631 to 769 | 161 to 400 |

| work for 1 s of sound | new voice | voice of today |
|---|---|---|
| networks, page thread, Node | 106 to 115 ms | 42 ms |
| networks, page thread, Chromium: as it is / 4 times slower | about 100 / 490 ms | |
| audio thread | 178 ms | 173 ms |


- **The page makes the first 0.3 s of the text while nothing sounds** (`NewVoice.prepare`, 0.4 s after the last change of the text or of a slider). So a normal press only plays it. It is about 70 ms of
  work of the page thread; the voice of today does not do that.
- Under 0.3 s: yes in all cases at the normal speed. On a page 4 times slower: yes, but **not with a press at once after a new text (0.63 to 0.77 s).**
- Less than real time: the page thread has work for one tenth of the time, on a page 4 times slower for one half. 15 s of text there: 0 stops in 5 of 5 runs, reserve never under 0.62 s.
- Chromium slows only the page thread, not the audio thread. A device that is really 4 times slower needs 0.7 s of its audio thread for 1 s of sound, as today (I).
- **The live samples are those of Node:** 15 s of text recorded from the page: difference 221 dB or more under the sound, no stop (M, `scripts/live.mjs`).
- With other heavy programs on the machine (load 9 to 14 on 4 cores) the first versions had a short stop at the start in some runs. Then the reserve at the start became 0.3 s (before 0.14 s), more on a slow
  page, and the networks faster. The last version at load 8 to 11: 0 stops in 4 of 4 runs of 15 s (M, see the check below).
- When a page is too slow, the voice fades out in 10 ms, waits for 0.5 s of new steps, and each time two times longer. 8 times slower: 4 stops in 15 s with an earlier, slower version (M): that is too slow for this voice. Today's voice stops
  with a hard edge.
- Not done, possible: a second thread for the networks; WebAssembly with SIMD (the rule is JavaScript and shaders).

## 30 texts (`texts.json`: numbers, prices, names, questions, one word, 57 words)

| | new voice | man 3 |
|---|---|---|
| words wrong, Whisper small.en, of 430 | 3.95 % (M) | 4.19 % (M) |
| words wrong, Parakeet TDT 0.6b v2, of 430 | 3.95 % (M) | 3.95 % (M) |
| clicks (rule of `../glassvoice-20261229/scripts/clicks.py`) | 0 (M) | 0 (M) |
| values that are not finite | 0 (M) | 0 (M) |

16 of the 17 wrong words of the new voice are only another way to write: "1987" for "nineteen eighty seven", "neighbor" for "neighbour" (M, from the text that Whisper wrote). One is
a real fault: "sheep's wall" for "sheep's wool"; man 3 says it right. Machines find the words; they do not say if the voice is good.

Also finite, without a fault (M): "Shh.", "Hmm.", "A.", "...", "Pst!", a number of 9 figures, a small picture sign, 32 words without a stop, 4,200 words (first piece after 63 ms);
pieces of 1, 7, 10 and 50 steps give the same samples; 16, 24, 44.1, 48 and 96 kHz.

## Speed and pitch: where does it become bad?

The networks learned at 1.00 only. 12 sentences, `scripts/range.mjs`, `drift.py`, `driftr.py`.

**Pitch.** First the networks saw the shifted pitch. Then a lower voice lost its strength: at 0.7 the level fell by 5.6 dB, and the colour changed by 5.9 dB. Now the networks see the pitch that
they learned, and only the folds go faster or slower. The change of the colour (14 bands, 250 to 7000 Hz, against 1.00, dB, M):

| pitch | 0.6 | 0.7 | 0.8 | 1.2 | 1.3 | 1.45 | 1.6 |
|---|---|---|---|---|---|---|---|
| networks see the shift | 8.9 | 5.9 | 3.7 | 3.2 | 3.9 | 4.9 | 5.7 |
| **they do not (used)** | 2.8 | 2.2 | 1.8 | 2.6 | 3.1 | 4.0 | 4.8 |
| man 3 | | 3.8 | | | 2.6 | | 3.9 |

**Speed.** Slider and real speed are not equal, because consonants take only one half of the change (as in man 3).

| speed on the slider | 0.6 | 0.7 | 0.8 | 0.9 | 1.15 | 1.3 | 1.45 | 1.6 |
|---|---|---|---|---|---|---|---|---|
| real speed | 0.69 | 0.78 | 0.85 | 0.93 | 1.10 | 1.20 | 1.29 | 1.37 |
| change of the colour of each sound, dB (M) | 3.8 | 2.8 | 2.0 | 1.3 | 1.6 | 2.4 | 3.0 | 3.5 |
| the same, man 3 | | 2.6 | | | | 2.2 | | 3.3 |

Words wrong at the ends, 113 words, Whisper / Parakeet (M): speed 0.6: 0 / 1; 0.7, 1.3 and 1.45: 0 / 0; 1.6: 0 / 1; pitch 0.6, 0.8, 1.3, 1.6: 0 / 0. Man 3: speed 0.7: 0 / 2; 1.6: 1 / 4;
pitch 0.7 and 1.3: 0 / 0. So the words stay clear far outside the range of the page; it is the colour that moves away.

There is no sudden edge. The page has **speed 0.7 to 1.3 and pitch 0.8 to 1.3**: there the change is about that of man 3 at the same settings. This is a choice by numbers; nobody has listened.

## The page

Checked in Chromium at 390 px (M): labels, order of the Tab key, visible focus, Enter, Escape, the status is not said while the voice speaks, controls of 48 px, a long press selects nothing on the
controls and the text stays selectable, no scroll to the side, faults in words. `tools/a11y-check.mjs`: axe 39 rules pass in light and dark, 320 and 1280 px. Its two own faults are no faults of the
page: it measures a radio button (24 px) without its label (48 px), and it expects a Tab stop for each radio button, but a group has one.

**iOS Safari, only read from the code (I), N on a device:** the audio context starts in the press; no function newer than Safari 15.4 (`findLastIndex`); the audio thread loads its second file with a static
`import`, as the sound lab does. `outputLatency` can be missing: then `mouth()` uses `baseLatency`.

## Faults and what is not tested

- The voice is too regular (2.5 to 3 dB), as in the clips. No repair here.
- Not tested: a person who listens, iPhone, Safari, Firefox (only Chromium is on this machine), a screen reader, a real slow telephone.
- The repairs of the folds (`repair: 1` or `2`) run with the new voice and stay finite (M), but their numbers are those of man 3. Not judged.
- One voice only, one pitch melody for a text. `new-voice.js` needs a new `?v=` in all places after a change (see the skill).

## Check by a second session (2026-12-29, branch at 2dcc2dc1a; all M, if there is no other mark)

- **Man 3:** own program, 12 other texts x 6 settings (speed, pitch, 24, 44.1 and 48 kHz, repair 1 and 2, piece size) against the files of `master`: 72 of 72 equal (sha256).
- **Python:** 10 other sentences: same sounds, times 0.05 ms, folds 0.07 ms, picture -36.0 dB, controls 0.0145; Chromium against Node -191 dB; long-term level of the bands against the sound of Python 0.2 to 0.7 dB.
- **First sound:** next presses 57 to 77 ms, at once after a new text 163 to 247 ms. **The first press took 234 to 313 ms here, not 172** (load 2 to 4).
- **Page under `/glitchcan-minigam/`:** 320, 390 and 1280 px, no missing file, no request to another server. Only the keyboard; 25 presses in one moment; 80 quick mixed presses of Say and Stop; 20 quick changes of the voice; Stop
  while the files load; a missing file that comes back; audio context stopped from outside; page frozen for 7 s; a tab that is really hidden (Chromium with a window): no fault. Memory after 40 texts: +1 MB.
- **21 odd texts** (Chinese, Arabic, zero-width characters, HTML, 1,000 letters a, 400 figures, `__proto__`): a message or finite sound. 40,000 words: first sound after 82 ms. 300 words without a stop: the page stands still for 0.7 s
  when it makes the start of the text. The voice of today stands still for 3.7 s with 4,000 words.
- **Loudness, new against today:** +0.3 dB at 1.00; +1.9 dB at pitch 0.8.
- **Repaired:** the page and the data named only Kokoro. The mouth network began as that of man 3, so CMU ARCTIC is now named too, and CMUdict.
- Not tested: ears, iPhone, Safari, Firefox, screen reader.
