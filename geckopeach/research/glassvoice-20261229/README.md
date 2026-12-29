# Glassvoice, run on our machine (29 December 2026)

The owner sent https://github.com/nicholaslocascio/glassvoice on 24 December ("For tomorrow"). This is a test of its version `1b4024c` (MIT licence, Nicholas Locascio; built on Chimera of Jameson Hodge).
Question: what does it say, is the sound really from its simulator, and how fast is it?

**No person has listened.** All results are numbers and pictures. They do not say if the voice is natural. Man 3 has fewer wrong words here, and the owner called man 3 "Robot, Robot" (2 of 10).

## Listen

`clips/`: 15 texts (t1 to t8 of our training on GitHub; k1 to k6 and p1 of `kokoro/sentences.json` on the branch `wip/geckospeach-kokoro`), all at -20 LUFS.

| name | voice |
|---|---|
| `<id>-glass-pure.mp3` | Glassvoice "Pure 3D v25", speaker Thomas |
| `<id>-glass-fast.mp3` | Glassvoice "Fast 3.2 MB v25", Thomas |
| `<id>-man3.mp3` | our man 3, homepage settings (rate 1.3, pitch 0.8) |
| `t1, t2, t3-glass-pure-low.mp3` | Pure, Thomas, the page's pitch slider at its lowest (-8) |
| `t1, t2, t3-glass-pure-jerry.mp3` | Pure, Jerry (the page's normal speaker) |

**Why Thomas:** the page calls him "Baritone", so he should be nearest to our low man; he also has fewer clicks than Jerry. Jerry was measured too. The choice was not made by the count of words.

**Blind test and side by side page:** record in [`blind/README.md`](blind/README.md) (do not read it before you listen).

## Table (measured, 55 texts each: the 15 above and the 40 of our words test, 551 words)

| | Pure, Thomas | Fast, Thomas | Pure, Jerry | Fast, Jerry | man 3 |
|---|---|---|---|---|---|
| words wrong, Whisper small.en | 7.8 % (4.5 to 11.9) | 13.8 % (9.5 to 18.8) | 4.9 % (2.1 to 8.4) | 12.2 % (8.2 to 16.3) | **0.9 %** (0 to 2.1) |
| words wrong, Parakeet | 6.5 % (3.9 to 9.4) | 17.1 % (11.5 to 23.9) | 6.0 % (3.8 to 8.5) | 12.2 % (8.3 to 16.2) | **0.5 %** (0 to 1.4) |
| the same, only the 15 texts (202 words): Whisper / Parakeet | 4.5 / 6.4 % | 6.9 / 9.4 % | 5.4 / 6.9 % | 12.4 / 8.4 % | 1.0 / 0.5 % |
| pitch, median | **197 Hz** | 147 Hz | **201 Hz** | 179 Hz | 88 Hz |
| pitch, spread | 1.9 semitones | 2.0 | 1.8 | 3.1 | 2.6 |
| loudness as it comes (mean) | -22.2 LUFS | -22.4 | -22.3 | -22.5 | -28.5 |
| highest peak | -1.5 dBFS | -0.4 | -1.1 | -2.3 | -7.8 |
| 4 to 8 kHz against 0 to 1 kHz | -18 dB | -18 | -17 | -21 | -12 |
| 8 to 12 kHz | -23 dB | -22 | -21 | -26 | **-33** |
| 12 to 16 kHz | -29 dB | -29 | -27 | -33 | **-46** |
| clicks (rule of `judge.mjs`) | 10 | 14 | **32** | 20 | 0 |
| processor time for 1 s of sound | 1.17 s | 1.10 s | - | - | **0.21 s** |
| files for the first sentence | 36.7 MB | 26.5 MB | same | same | 3.1 MB |
| the same with gzip | 29.1 MB | 19.7 MB | same | same | 1.2 MB |

Ranges: 95 %, drawn again over the texts. Same program for all: `geckopeach/tools/whisper-score.py`. Our own work was developed with these two recognisers as judges, and the 40 texts are from our own test; so the count is kinder to man 3.
A few "wrong" words are only spelling (neighbour, neighbor). Man 3 speaks faster (1.3), Glassvoice at its normal 1.0; the lengths are nearly equal (121 s, 118 s, 126 s).

## Where the sound comes from (read in the code, then measured)

1. **Read:** `web/playground-worker.js`. Text, dictionary, length network, motor network (`run_diva` or `run_motor`), 66 numbers each 10 ms, then `renderV26InWasm`: it sets the controls and calls `render(480)` of `live-sim.wasm`.
   The result is copied into `outPcm`; the neural sharpener runs only if `refineX` is there, and `refineX` is made only for `quality === "studio"`. Then one gain for the whole clip, and 16 bits.
2. **Measured, 220 clips (4 sets of 55):** the worker file is unchanged; a second file (`scripts/probe-worker.js`) writes down each call into the two WebAssembly modules and each block that `render` gives.
   Every sample of each WAV is a sample of `live-sim.wasm` times one number: largest difference 0.51 of one step of 16 bits (rounding). `load_refine` and `run_refine_pcm48` were called 0 times.
3. **Control:** with "Studio" on, the same test finds `run_refine_pcm48` once and a difference up to 16,711 steps. So the test can see the sharpener.
4. **The page itself:** `scripts/page.mjs` presses the button of the real page; its player gets the same bytes as our WAV (text t1).
5. **No recorded speech found in `live-sim.wasm`:** the module has no imports, so it can get nothing from outside but the numbers that the worker sets. 17.4 of its 18.9 MB are, byte for byte, the files in `crates/biomechanics/data/` (shapes and modes of the MRI tract); the code reads them as such.
   Not tested: we did not build the module from its source.

**What "3D" means (read in the code):** not a full 3D calculation at run time. The 3D shapes from MRI were turned into 24 standing waves offline; the simulator moves these 24, with a model of the folds, jets and noise. The number of the highest mode puts it near 10 kHz (inferred); above that there is no resonance of the tract, only the source and the lips.

## Speed

- Machine: 4 cores, Intel Xeon 2.1 GHz. **Other programs ran all the time (load 6 to 7 for the clock times, 7 to 9 for the processor times).** On a free machine the times are smaller.
- **Clock, headless Chromium, files from the same machine:** first sentence after opening (t1, 2.38 s of sound): Pure 3.3 s, Fast 2.9 s to the finished sound. Next sentences: 0.8 to 1.1 s for each second of sound, both models.
- **The page plays only when the whole text is ready.** So the time to the first sound is the time for the whole text: 2.2 to 3.0 s for a sentence, 8.7 s for p1 (8.7 s of sound).
- If the page played from the first block, the first sound could come after 0.5 to 0.8 s of processor time (measured in Node, `results/speed.txt`: networks, then 0.42 s of silence that the simulator needs to start). But at 1.1 s for 1 s, the sound would stop again and again on this machine.
- **The simulator takes the time, not the network:** 1.02 of 1.17 s (Pure), 1.03 of 1.10 s (Fast). A smaller network makes the download smaller and the voice hardly faster.
- Man 3: first piece ready after 40 to 60 ms of processor time (one paragraph 97 ms), then 0.21 s for each second. **5 times less work.**
- Memory of the two WebAssembly modules: 63 MB (Pure), 45 MB (Fast). The browser's own memory and the dictionary are not in this.
- **On a phone (inferred, not tested):** a good new phone has cores that are perhaps 1.5 to 3 times as fast as this one, so 0.4 to 0.8 s for 1 s: real time is possible there, with little left over, with heat, and only after the page is changed to stream. A cheap phone: no.
- "3.2 MB" is only the motor network. The simulator is 18.9 MB (15.4 MB with gzip), and the first sentence of "Fast" loads 26.5 MB.

## Faults that we found

1. **The men of the default mode are high.** Pure, Thomas ("Baritone") has a median of 197 Hz and Jerry 201 Hz (Praat). Usual for men is about 85 to 155 Hz. "Deep Bass" has 165 Hz. The lowest setting of the page's pitch slider gives Thomas 129 Hz. We do not know why; the Fast network gives Thomas 147 Hz.
2. **Clicks.** All of them lie on one grid of 2 ms (place 11, 107, 203, 299 or 395 in each block of 480 samples, or up to 2 samples later), the step at which the simulator takes new shapes. With its stop bursts off (`PlosiveBurst` 0), 15 texts of Jerry that have clicks had 23, with bursts on 22. So most are steps of the controls and not bursts (inferred). The sound at these places is 8 to 36 dB under the peak of the clip; if a person hears the clicks is not known.
3. **Words lost.** "nobody in our row" was heard as "nobody Naro" (Parakeet), "Do you like your egg hard or soft" was heard as "Do you like the Ricardo soft" (Whisper). List: `results/words.json`.
4. The page cuts a text after 280 signs (read in the code).
5. Before the button, the page asks for about 100 MB, nearly all videos (our small server sends whole files; a real server can send parts).

## Not tested

A person's ear; a phone; Safari and Firefox; a free machine; the author's own scores (PhonBench, his 32 clips); the women, the whisper and the styles; building the WebAssembly from the source; the training.

## Run it again

    node scripts/glass.mjs <glassvoice>/web <texts.json> <out> quality=hd|fast speaker=thomas [probe=1] [pitchSt=-8]
    node scripts/man3.mjs <texts.json> <out> [cpu]
    node scripts/speed.mjs <glassvoice>/web <texts.json> hd|fast 3
    node scripts/page.mjs <glassvoice>/web "Text." thomas hd <wav of glass.mjs> <picture.png>
    python3 -I scripts/band.py <out.json> <name>=<folder> ...        # band and pitch
    python3 -I scripts/clicks.py <folder>                            # place of each click
    node scripts/measure.mjs <judge.mjs> <out.json> <name>=<folder>  # judge.mjs: branch wip/geckospeach-ci, geckopeach/ci/
    python3 -I scripts/words.py <out.json> <judge>=<file of tools/whisper-score.py> ...

`results/`: `runs.json` (times and proof of each clip), `speed.txt`, `words.json`, `band.json`, `level.json`, `t3.jpg` (spectrum and pitch of one sentence in three voices).
