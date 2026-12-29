# The new voice live in the browser

2026-12-29. Branch `wip/geckospeach-newlive`. M measured, R read, I inferred, N not tested. **No person has judged the voice.**

- First test build that works: commit 2b2dd5a40. A frozen copy of it is on `master`:
  https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live-1/
- The page of this branch: `geckopeach/snapshots/new-voice-live/index.html`. After a merge:
  https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/new-voice-live/
- **Do not compare the loudness in build 1:** there the new voice is 5.1 dB louder than the voice of today (M). In this branch the two are equal.

## What it is

Text -> times and pitch (network g144) -> picture of the sound (network T, 40 bands each 10 ms) -> 29 controls (network hear2) -> the same
physical engine as today. Teacher: Kokoro-82M, voice am_michael, Apache 2.0. The study of the networks: `../text-20261229/README.md`.

| file | what | bytes | gzip |
|---|---|---|---|
| `new-voice.js` | page side: times, picture, mouth, sentence after sentence | about 20,500 | 8,600 with the next one |
| `new-voice-core.js` | audio thread: that of today, for a text whose length is not known yet | 2,700 | |
| `data/new-voice.bin` | the weights, 8 bit | 1,796,141 | 1,647,550 |
| `data/new-voice.json` | scales, bias values, tables | 272,892 | 97,835 |

In all 2.09 MB, 1.75 MB over the network (budget 3 MB). `words.txt` is that of today. `tools/make-new-voice-data.py` makes the data.

Use: `NewVoice` has the interface of `Geckospeach` (`preload`, `create`, `score`, `play`, `stop`, `onstate`) and `mouth(ahead)`, which gives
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

Chromium headless on this machine, which other programs used at the same time (load 1 to 4). From the press of Say to the first sample over 0.003 at the
loudspeaker node, without the delay of the sound card. `tools/new-voice-page-check.mjs [folder] [slow]`.

| | new voice | voice of today |
|---|---|---|
| next presses | 158 to 215 ms (M) | 98 to 172 ms (M) |
| first press, files here (makes the audio context) | 290 ms (M) | 217 ms (M) |
| next presses, page thread 4 times slower | 720 to 980 ms (M) | 173 to 440 ms (M) |
| first press, page thread 4 times slower | 1.3 s (M) | 0.8 s (M) |
| networks, page thread, for 1 s of sound | 115 ms (M) | 42 ms (M) |
| audio thread, for 1 s of sound | 170 ms (M) | 173 ms (M) |

- The goal "under 0.3 s" is met at the normal speed of this machine. **It is not met with a page thread 4 times slower.** The voice does not stop there: the
  networks need about one half of the time of the sound, and the reserve grows to 4 s.
- Chromium slows only the page thread, not the audio thread. A device that is really 4 times slower needs 0.7 s of its audio thread for 1 s of sound, as today (I).
- With 10 to 14 programs on the 4 cores: once a short stop at the start of "Hello there." (M). The start reserve is 0.22 s now, before 0.14 s.
- When a page is too slow, the voice fades out in 10 ms, waits for 0.5 s of new steps and goes on. Today's voice stops with a hard edge.
- Not done, possible: the page can make the first piece before the press; a second thread for the networks; WebAssembly with SIMD (the rule is JavaScript and shaders).

## 30 texts (`texts.json`: numbers, prices, names, questions, one word, 57 words)

| | new voice | man 3 |
|---|---|---|
| words wrong, Whisper small.en, of 430 | 3.95 % (M) | 4.19 % (M) |
| words wrong, Parakeet TDT 0.6b v2, of 430 | 3.95 % (M) | 3.95 % (M) |
| clicks (rule of `../glassvoice-20261229/scripts/clicks.py`) | 0 (M) | 0 (M) |
| values that are not finite | 0 (M) | 0 (M) |

15 of the 17 wrong words of the new voice are in the five texts with figures, and man 3 has nearly the same: the reference has words, the recogniser writes figures (I). The other two: one in
the text of the thistles, one in the text of the river. Machines find the words; they do not say if the voice is good.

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

WORDS_RANGE

There is no sudden edge. The page has **speed 0.7 to 1.3 and pitch 0.8 to 1.3**: there the change is about that of man 3 at the same settings. This is a choice by numbers; nobody has listened.

## The page

Checked in Chromium at 390 px (M): labels, order of the Tab key, visible focus, Enter, Escape, the status is not said while the voice speaks, controls of 48 px, a long press selects nothing on the
controls and the text stays selectable, no scroll to the side, faults in words. `tools/a11y-check.mjs`: axe 39 rules pass in light and dark, 320 and 1280 px. Its two own faults are no faults of the
page: it measures a radio button (24 px) without its label (48 px), and it expects a Tab stop for each radio button, but a group has one.

**iOS Safari, only read from the code (I), N on a device:** the audio context starts in the press; no function newer than Safari 15.4 (`findLastIndex`); the audio thread loads its second file with a static
`import`, as the sound lab does. `outputLatency` can be missing: then `mouth()` uses `baseLatency`.

## Faults and what is not tested

- The voice is too regular (2.5 to 3 dB), as in the clips. No repair here.
- Not tested: a person who listens, iPhone, Safari, Firefox, a screen reader, a real slow telephone.
- The repairs of the folds (`repair: 1` or `2`) run with the new voice and stay finite (M), but their numbers are those of man 3. Not judged.
- One voice only, one pitch melody for a text. `new-voice.js` needs a new `?v=` in four places after a change (see the skill).
