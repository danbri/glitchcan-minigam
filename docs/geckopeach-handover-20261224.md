# Geckospeach handover (2026-12-24, 13:20 UTC): checkpoint

**Newer: [state of the evening and first steps for Sunday](geckospeach-handover-sunday.md), with the training that runs on GitHub.**

This file is for a person or a session that knows nothing about the project. It replaces [`geckopeach-handover-20261216.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-handover-20261216.md).
On 2026-12-24 the owner asked to wind everything down to a checkpoint. No new training or experiment starts after this phase.
"Measured" = a program measured it. "Inferred" = we think so. **No person has said that a voice sounds natural.** All scores below come from machine judges; one person (the owner) has done the listening test, see the next lines.
The owner's verdict on 2026-12-22 (the old rules voice): "mostly comprehensible ... appallingly non-natural, dalek foghorn".
**The first listening result (2026-12-24, 13:00 UTC, the owner, phone loudspeaker):** no difference in 12 of 12 pairs (4 pairs: live man 2 against the next man `u0`; 4: live man 3 against the new man 3; 4: `u0` against a more varied form of it). Woman 2 was not in the test. The words of the owner: "They are indistinguishable. The intonation/rhythm is good but not so natural yet". Source: [`results.txt`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/listen/results.txt). So a gain of 13 points of `ear` was not audible for him on that loudspeaker. The pairs had equal times and pitch, so the test did not test rhythm.
**The plan and its diary** (all steps with dates): [`geckopeach-naturalness-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md).

Short names: `N/` = https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/natural-20261222. `W` = `/home/user/wt-diff-dl`, a scratch folder of one container. A file "on `g4-man`" is on the branch `wip/geckopeach-g4-man`.
**`ear` x 100** = our score for "how far from real speech": 0 = real speech, 100 = our old live voices of 2026-12-22, **lower is better** (section 5). The programs `ear.py` and `judge.py` print it without the factor 100.
Other words: **T20, V, M** = fixed sets of 20, 20 and 50 test texts. **`bdl`, `rms`** (men), **`slt`, `clb`** (women) = real speakers of the free corpus CMU ARCTIC. **WavLM, HuBERT** = open networks that learned from recorded speech; WavLM is only a judge, HuBERT is used in the training. **UTMOS22, DNSMOS** = programs that guess the rating of a listener. **MOS** = mean rating by people, 1 to 5. **Words wrong** = errors of a speech recogniser that hears our voice.

## 1. What it is, and what the listener gets today

Geckospeach (called Geckopeach until 2026-12-24; the folder and the web address keep the old name) is text to speech and song in a web page. The sound comes from a physical model: a pulse of the vocal folds goes through a tube with a nose and lips. No recording is played, and there is no server.
Page: https://danbri.github.io/glitchcan-minigam/geckopeach/

| voice | link | how the model is moved |
|---|---|---|
| man, woman, boy, girl | https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=man#voices , https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=woman#voices , https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=boy#voices , https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=girl#voices | rules (old voices); they also sing |
| man with a longer throat (test) | https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=man168#voices | rules |
| **man 3: the main voice** | https://danbri.github.io/glitchcan-minigam/geckopeach/ (start voice, rate 1.3, pitch 0.8) | network of four speakers; a mix: 80 % the two men (their recordings played slower), 20 % a woman (also slower) |
| man 2 (trial) | https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=man2#voices | network; learned from one man (CMU ARCTIC `bdl`) and sounds like him |
| woman 2 (trial) | https://danbri.github.io/glitchcan-minigam/geckopeach/details.html?voice=woman2#voices | the same network; a mix of all four |

**The owner decided on 2026-12-24, about 14:00 UTC: "Only man3 is viable. Everything else is v robotic", "Best man3: rate 70% pitch 15% - set as defaults", "Yes consolidate on man3".** The sliders had no numbers then; 70 % and 15 % were read as positions, so 1.3 and 0.8. No new work on the other voices.
The other voices and the song are on the worklog page now (the old links `?voice=` lead there). "Sing a tune" uses the old man. Its missing notes are repaired (consonants closed the mouth for up to 3 seconds); test: `node geckopeach/tools/song-check.mjs`.

The network voices speak only; they do not sing. They read numbers, money, times and dates. English only, one style, no emotion.
Other pages: worklog with all other voices and older experiments https://danbri.github.io/glitchcan-minigam/geckopeach/details.html (`history.html` leads there); blind listening test https://danbri.github.io/glitchcan-minigam/geckopeach/listen/ (3 minutes); history of the word errors https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html ; speed test https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html ; vowel training https://danbri.github.io/glitchcan-minigam/geckopeach/train.html .

## 2. Result of this phase

All values are measured. `ear` is on T20 (20 test sentences, from text, +- 1 standard error). Do not compare rows with different references: (a) = reference without `bdl`, (b) = reference without all four training speakers.

| voice | state | `ear` | words wrong, T20 | weights | CPU | source |
|---|---|---|---|---|---|---|
| man, old rules | live | 105 +- 4 (a), 107 +- 4 (b) | 3.2 to 5.9 % | no network | 11 to 16 % of a core | [`geckopeach-netvoice-20261223.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-netvoice-20261223.md), [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md), `tools/check.mjs` |
| woman, old rules | live | 112 +- 4 (b) | 4.7 % | no network | the same | [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md) |
| man 2, first network `y574` | live 2026-12-23 | 42 +- 4 (a) | 0 of 257 on other new texts | 327 kB | 20 to 26 % of a core (audio thread) | [`geckopeach-netvoice-20261223.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-netvoice-20261223.md) |
| man 2, network `J1` | **live now** | 34 to 37 (a), 39 +- 4 (b) | 1.0 to 1.5 % | 336 kB | 21 % | [`N/join2/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/join2/README.md); [`N/g4man/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4man/README.md); (b): [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md) |
| man 3, network `m3` | live until 17:00 UTC | 33 +- 4 (b) | 0.0 % | 363 kB for both | not measured apart | [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md) |
| woman 2, network `m3` | **live now** | 34 +- 4 (b) | 0.2 to 0.5 % | the same file | not measured apart | [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md) |
| next man 2, `u0` | branch only | 20.8 +- 3.3 (a); live man 2 minus 13.5 +- 1.6 | 0.7 % | 335 kB | same network size, so about the same [inferred] | [`N/g4man/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4man/README.md) |
| man 3, `h1t` mix M5 | **live since 17:00 UTC** | 20 (b); live man 3 minus 12.9 +- 0.9 | 0.0 % | 363 kB for both | as above [inferred] | [`N/g4four/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4four/README.md) |
| next woman 2, `h1t` mix `wr7` | branch only | 19 (b); live woman 2 minus 14.9 +- 1.3 | 0.0 to 0.2 % | the same file | as above [inferred] | [`N/g4four/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4four/README.md) |

The first sound comes 0.1 to 0.3 s after a press when the files are in the cache, and 0.9 to 1.7 s at the first press [measured, headless Chromium; `netvoice` record and `N/join2/README.md`].

---
### >>> RELEASE STATE (block for the coordinator; it says only what is on `master`) <<<
- State at 17:00 UTC on 2026-12-24. Live networks: **man 3 = `h1t`, mix M5** (`data/net-man3.bin`; the homepage has the same numbers in `data/man3.bin` and `data/man3.json`), man 2 = `J1`, woman 2 = `m3` (`data/net-voices.bin`). Man 3 is the start voice, with rate 1.3 and pitch 0.8.
- The independent check found the new man 3 safe, also at rate 1.3 and pitch 0.8: `ear` 33.5 against 50.0, words wrong 1.4 against 1.3 % ([`N/g4chk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4chk/README.md)). Nobody has said that he sounds better: the owner heard no difference in the test of 13:00.
- **The new man 2 (`u0`) and the new woman 2 do not go live**, because the owner works only on man 3. Woman 2 also failed the check (8 dB too much over 11 kHz). Their page data stay on the branches `wip/geckopeach-g4-man` and `wip/geckopeach-g4-four`; all records are on `master`.
- Last finished independent check of voices on `master`: [`N/r3chk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3chk/README.md) (04:24 UTC), at rate 1 and pitch 1.
- New on `master`: the homepage with man 3 only and with an engine of two files of its own, the worklog `details.html` (`history.html` leads there), the address https://danbri.github.io/glitchcan-minigam/geckospeach/ , the source of the npm package [`packages/geckospeach`](https://github.com/danbri/glitchcan-minigam/blob/master/packages/geckospeach/README.md) (not published; man 3 starts with rate 1.3 and pitch 0.8, as on the homepage; woman 2 with 1 and 1), and the design note [`geckospeach-body-20261224.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckospeach-body-20261224.md) (voice, lips, face and body from one shared timeline).
- New on `master`: the **sound lab** for man 3, https://danbri.github.io/glitchcan-minigam/geckopeach/lab.html (record: [`README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/lab-20261224/README.md)): sliders for breath, folds, effort, melody, chest and nose, room and microphone. The owner sets them by ear and sends a code. Its button "Another reading" speaks the same text with another melody (the rhythm stays; reading 1 = the homepage; letter `a` in the code).
### >>> END OF RELEASE STATE <<<
---

**What is NOT reached:**
1. One person has judged, on a phone loudspeaker: no difference between the two new men and the live ones, and the rhythm and intonation are "not so natural yet". Nobody has tested with headphones.
2. No test on a real iPhone, in Safari or on Android. All page tests ran in headless Chromium.
3. The voice is too even. `u0` is 6 to 9 % more even than the live man 2 [measured, `g4-man`]. On the 20 texts of the check the loudness of vowels varies 12 % less (`u0`) and 17 % less (new woman 2) than in the live voices; the warning limit of the check is 10 % [measured, one render, [`own.txt`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4chk/tables/own.txt)].
4. The high band does not beat with the pulse as in a man. The pulses of `u0` are about 4 dB too soft [measured, `g4-man` C2].
5. Man 2 is a copy of one real speaker: recognisers take 78 to 99 % of his clips for `bdl`. Man 3 is still nearer to his men than our strict limit (0.09 over it, the new man 3 0.10 to 0.12) [measured, [`N/r3chk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3chk/README.md), `g4-four`].
6. All network voices, women too, have the rhythm and melody of one man.
7. No emotion, no other language. The judges hear nothing over 8 kHz.

## 3. How it works now

`text -> words and phones -> times and pitch -> network -> physical engine -> sound (48 kHz)`. Files in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/src, data in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/data.
**Man 3 on the homepage does not load `src/`.** He has two files of his own, written to be read: [`geckospeach-core.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/geckospeach-core.js) (the audio thread, with the core loop first) and [`geckospeach.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/geckospeach.js) (words, times, network), with `data/man3.json`, `data/man3.bin`, `data/words.txt`. `node geckopeach/tools/compact-check.mjs` proves that they say the same as `src/`. The table below is `src/`: the voices of the worklog page, the sound lab, the npm package and the research tools.

| step | file | what it does |
|---|---|---|
| page | [`details.html`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/details.html), [`net-player.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/net-player.js) | menu, buttons; plays the first 0.3 s early, keeps about 4 s ready. `FILES` says which weights each voice uses; `VERSION` (`?v=...`) stops old files in the cache |
| words | [`numbers.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/numbers.js), [`spoken.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/spoken.js), [`g2p.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/g2p.js), `data/cmudict.txt` | numbers to words, words to phones |
| times and pitch | [`net-timing.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/net-timing.js), [`prosody.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/prosody.js), `data/prosody-man.json` | length of each phone, pauses, pitch, ends of questions; learned from `bdl`, question ends from many readers |
| network | [`net-voice.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/net-voice.js), `data/net-man2.bin`, `data/net-voices.bin` | 0.3 million values, 8 bits; 100 times a second it sets tongue, lips, velum, pulse shape, breath and noise |
| sound | [`net-worklet.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/net-worklet.js), [`control-voice.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/control-voice.js), [`tract-core.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/tract-core.js) | audio thread; the pulse of the folds (LF model) and the tube (Kelly-Lochbaum, 45 to 48 sections for men, fewer for women) |

The old voices use the same tube with [`planner.js`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/src/planner.js) and `voice-*.js` in place of the network.
The engine is physical; the network that moves it is not. One fixed equaliser is after the tube. There is no neural vocoder and no filter that changes in time ([`geckopeach-naturalness-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md), section 8).
**Why it works [measured]:** the training sends its gradient through a copy of the engine, so the network hears its own sound. It does not copy tracks.

## 4. Train, export, render, score

**Where the data are.** The programs and most networks are in git. **The training data are only in `W` (7.4 GB with all scratch files), in no branch. If the container is lost, you must make them again from public downloads with the programs below.** Sizes checked with `ls` on 2026-12-24.

| only in `W` | size | how to make it again |
|---|---|---|
| `data/bdl.parquet` (recordings) | 97 MB | Hugging Face dataset `MikhailT/cmu-arctic`, revision b88ad416e092c4dfdffc6071f4b8e2d057a160f9. The files of `rms`, `slt`, `clb` are already deleted; get them again |
| `ctrl/data.pkl`; `ctrl/usable.json`, `al.json`, `al.npz`, `plan.json` | 157 MB; 33 MB | `ctrl/align.py`, `ctrl/plantracks.mjs`, `ctrl/cdata.py` ([`N/ctrl/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/ctrl/README.md)) |
| `signal/data-rel2.pkl` = `r3net/data-rel2.pkl` (training data of man 2) | 160 MB | `r3net/refdata.py <data.pkl> <data-r.pkl>`, then `r3net/releases.py <data-r.pkl> <data-rel2.pkl> <table.json>`. The first file must have the name `data-r.pkl` |
| `r3spk/data/{bdl,rms,slt,clb}.pkl`, `r3spk/rel.pkl`, `spk-shift.json` (four speakers) | 1.1 GB | in `speakers/`: `prep.py`, `epo.py`, `../ctrl/align.py`, `plan.mjs`, `drop.py`, `make.py`, `mdata.py` ([`N/speakers/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/README.md)) |
| `signal/hubert/pytorch_model.bin` | 361 MB | download `facebook/hubert-base-ls960` (Apache-2.0) |
| `signal/stats.npz` (spread of the HuBERT values) | 118 kB | `signal/layers.py stats <data.pkl> <hubert.bin> <stats.npz>` |
| `g4man/z8.pkl`, `g4man/bank8.json` | 25 MB, 0.45 MB | `g4man/zdata.py`, `g4man/bank.py` (branch `g4-man`) |
| `r3spk/spkrec/` (three speaker recognisers) | 89 MB | download from the sherpa-onnx releases: ERes2Net, TitaNet small, WeSpeaker ResNet34 |
| `t20.txt`, `js/js.json`, `port/val-text.json`, `signal/vm.json` | under 6 MB | `t20.txt` and a `vm.json` are also in git; `js.json` is the start of `ctrl.py` only |
| `g4women/` (the women's rhythm, not finished) | about 0.4 GB | branch `g4-women`, `N/g4women/` |

Judge models are in `~/.cache/huggingface` (6.9 GB) and download again at first use. Start weights are in git: [`N/r3net/nets/k8.pkl`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3net/nets/k8.pkl) (man 2), [`N/speakers/nets/m3.pkl`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/nets/m3.pkl) (four speakers). The network of the live man 2 is [`N/join2/J1.pkl`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/join2/J1.pkl).
Python: jax 0.12.2, optax 0.2.9, numpy 2.5.3, scipy 1.18.1, onnxruntime 1.29.0, faster-whisper 1.2.1, sherpa_onnx 2.0.4, praat-parselmouth 0.4.7, pyworld 0.3.5, soundfile, pyarrow, pandas. Install:

    pip install --break-system-packages jax optax numpy scipy onnxruntime faster-whisper sherpa-onnx praat-parselmouth pyworld soundfile pyarrow pandas huggingface_hub

Node needs no package, only the tests of the pages (`net-page-check`, `home-check`, `details-check`, `a11y-check`, `listen/test`) need Playwright. For `net-page-check.mjs` you can give its place: `PLAYWRIGHT=<folder of the package> CHROME=<chrome> node geckopeach/tools/net-page-check.mjs`.
**See the page on your machine:** `python3 -m http.server 8080` in the root of the repository, then open http://localhost:8080/geckopeach/ . A push to `master` publishes the page.
Many programs contain the path `/home/user/wt-diff-dl` and some the paths `/home/user/wt-gate`, `wt-measure`, `wt-ctrl`, `wt-pros` or `wt-r3spk`. Change them, or make the same folders.

**Train** (folder `N/`; set `OMP_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2`; CPU only):

    # chain of man 2: ctrl.py (n400, x400, w574) -> train3.py (k2, k8) -> train6.py (g, z) -> usual.py (u0)
    python3 ctrl/ctrl.py <js.json> <data.pkl> <out> --ntrain 574 --steps <n>
    python3 r3net/train3.py <out> --start <net.pkl> --steps <n> --data data-rel2.pkl --valve --rc .01
    # next man 2 (branch g4-man): 70 to 75 minutes for each run
    python3 g4man/zdata.py W/signal/data-rel2.pkl z8.pkl
    python3 g4man/train6.py <out> --steps 3000 --seed 0 --hub 5.7 --layers 7 --band .23 --z z8.pkl
    python3 g4man/usual.py nets/z0.pkl nets/u0.pkl
    # four speakers: m3 (master), then h1 (branch g4-four, 1.3 s for each step, 3,000 steps)
    python3 speakers/mtrain.py <out> --start <net.pkl> --steps <n> --warm 400 --spk bdl,rms,slt,clb
    python3 g4four/train.py <out> --seed 1 --hub --hear bdl,rms,slt,clb,b50,r44,s33,s39,c35
    python3 g4four/top8.py <h1.pkl> <m3.pkl> <h1t.pkl>            # filters over 7 kHz from m3
    python3 speakers/persons.py <h1t.pkl> voices.json man=b50:.4,r51:.4,s39:.2
    # the finished mixes of man 3 and woman 2 are in g4four/voices.json (branch g4-four)

The exact options of each network are in its record: [`N/ctrl/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/ctrl/README.md), [`N/r3net/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3net/README.md), [`N/join2/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/join2/README.md) (`J1`), [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md), `g4man`, `g4four`.

**Export and prove** (from the root of the repository, `R=geckopeach/research/natural-20261222`):

    python3 geckopeach/tools/export-net.py <net.pkl> geckopeach/data/net-man2.bin --bits 8
    python3 geckopeach/tools/export-net.py <h1t.pkl> geckopeach/data/net-voices.bin --bits 8 --voices voices.json
    # the live man 2 needs one more option:  export-net.py $R/join2/J1.pkl <out.bin> --bits 8 --level 1.14
    # proof, one speaker (networks from k8 on need the data file W/signal/data-rel2.pkl):
    python3 $R/port/dump.py <net.pkl> t20 dump.json <data-rel2.pkl>
    node $R/port/same-tracks.mjs dump.json <weights.bin>
    # proof, several speakers: 3 sentences of bdl with the voice "man" of the file
    python3 $R/speakers/mdump.py <h1t.pkl> bdl dump.json 3 voices.json man
    node $R/port/same-tracks.mjs dump.json <weights.bin> "" 48000 man

`same-tracks.mjs` shows that the page and Python give the same tracks; with 8 bits the largest difference is 0.03 to 0.05 of the range. Tested on 2026-12-24: the two exports of `u0` and `h1t` give the same bytes as the page files of their branches, and the two proofs gave 0.053 and 0.029 [measured]. Do the proof for EACH voice before you read a score: one time an error here looked like a bad network ([`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md)).
Then change `VERSION` and each `?v=` in `src/net-player.js`. For man 3 also: `node geckopeach/tools/make-compact-data.mjs`, `node geckopeach/tools/compact-check.mjs`, and a new `?v=` in `ENGINE` of `index.html`. The branches `g4-man` and `g4-four` both use `?v=20261224c` for different files: **use a new name for the release.**

**Render and score:**

    # texts.json = {"a1": "First sentence.", "a2": "..."}
    node $R/join/say.mjs <weights.bin> <texts.json> new-s0 seed=0    # also new-s1 seed=1 ... new-s3 seed=3
    # man 3 and woman 2 (file net-voices.bin): add voice=man or voice=woman
    python3 $R/ear/ear.py new-s0 --ref nobdl                    # ear, reference (a). Without --ref the numbers are not comparable
    python3 $R/judge/judge.py new-s0 --against old-s0 --ref nobdl   # ear, ear without UTMOS22, a second opinion, variation
    python3 $R/speakers/score4.py --pair old new                # reference (b), paired; takes old-s0 ... and new-s0 ...
    python3 $R/join/words.py <texts.json> <out>       # wrong words, two recognisers
    python3 geckopeach/research/controller-20261223/measure2/score2.py <out> --texts <texts.json>   # gate

**Page tests** (all in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/tools): `net-text-test.mjs`, `prosody-test.mjs`, `number-test.mjs`, `spoken-test.mjs`, `check.mjs` (one known FAULT, the girl over 5 kHz), `net-page-check.mjs [--throttle 4]`, `compact-check.mjs` (after each change of `src/` or of the compact engine), `home-check.mjs`, `details-check.mjs`, `a11y-check.mjs --axe <axe.min.js>` (accessibility of all pages). `$R/tract/same.mjs` and `$R/port/same-song.mjs` prove that the old voices did not change.

## 5. How a change is judged

Write the rule before the result. Compare the same texts, four renders, at least two trainings with other start numbers (seeds). An independent check then tries to refute the result with new texts.
- **`ear`** ([`N/judge/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/judge/README.md), [`N/judge/CHECK.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/judge/CHECK.md)) = mean of three WavLM measures and UTMOS22. It agrees with ratings by people for older kinds of synthetic voice (rank 0.98 over 10 systems of 2012; 0.81 +- 0.08 in new groups) . For modern neural voices it is not reliable (0.24 and -0.22 in one test, 0.60 +- 0.14 in another) [measured].
- **Its limits:** between two versions of one voice **10 points are only about 0.11 to 0.16 MOS** [measured, [`extra.txt`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/judge/chk/extra.txt)]. 20 points or more: safe. 10 to 20: probable. Under 10: a hint. Between different systems, 65 to 75 % of the variance of `ear` comes from UTMOS22, so look also at `ear` without it. For the new voices the gain without UTMOS22 is 7 to 12 points in place of 12 to 15. It is nearly deaf for a too even voice, melody and breath, and hears nothing over 8 kHz.
- **Gate** (`score2.py`): four parts of `ear` and ten direct measures, with limits from 18 real speakers. PASS is necessary, not sufficient.
- **Device test** ([`N/sigchk/device.py`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/sigchk/device.py)): the sound behind a phone loudspeaker, in a room, and both. The old rule was "keep half of the clean gain". A real man keeps only 74, 72 and 36 % of his distance [measured, [`N/device/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/device/README.md)], so "half" with both devices is not possible even for a perfect voice.
- **Hiss** ([`N/speakers/hiss.py`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/hiss.py)): S and SH up to 20 kHz against recordings, because no judge hears this. Limit 3 dB.
- **Words** ([`N/join/words.py`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/join/words.py)): Whisper small.en and Parakeet; not over 2 points more wrong words. The scorer reads "£9" as dollars, so one error is its own.
- **Likeness** ([`N/speakers/likeness.py`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/likeness.py)): three recognisers say if a mix sounds like a real speaker.

**First tables of the running check of the new voices** [measured; [`result.txt`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4chk/tables/result.txt), rules in [`N/g4chk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4chk/README.md), 12:42 UTC; no verdict yet]: 20 new texts, reference (b). Man 2 39.0 -> `u0` 23.8 (-15.2 +- 1.9); man 3 30.5 -> 18.8 (-11.7 +- 0.9); woman 2 34.2 -> 21.1 (-13.0 +- 1.5). Not reported yet: words, twelve sound changes and the likeness of the new man 3 and woman 2. `u0` is more even than the live man 2.

**The blind listening test decides what the judges cannot.** Page: https://danbri.github.io/glitchcan-minigam/geckopeach/listen/ . 14 pairs, no login. At the end the person gets a code and sends it to the owner. Do the test before you read its record, because the record holds the key: [`README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/listen/README.md). Count:

    node geckopeach/listen/count.mjs GL1-XXXXX-XXXXX-XXXXX GL1-...     # or a text file, or - for standard input

Save the codes in `geckopeach/listen/results.txt`. "Decided" needs p < 0.017 for the answers and also for the persons: at least 7 persons who all agree. One person gives a direction only.
**State: 1 code** (the owner, phone loudspeaker): "no difference" 12 of 12, and no false difference in the 2 pairs with the same file. `node geckopeach/listen/count.mjs geckopeach/listen/results.txt` prints it. All three questions are not decided.

## 6. What we learned (all measured by machine)

**Worked:**
- Train through the engine; the control was the largest fault, not the tube. [`geckopeach-diff-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-diff-20261222.md), [`N/ctrl/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/ctrl/README.md)
- A timing and pitch model from the man's own speech: about -25 against our rules. [`N/pros/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/pros/README.md)
- More speech from 8.5 to 27.8 minutes: about -10. [`N/ctrl/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/ctrl/README.md)
- Depth of the closure in stops (`k8`): -7 to -9; -4.5 +- 1.2 on new texts over four seeds. [`N/r3net/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3net/README.md), [`N/sigchk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/sigchk/README.md)
- Four speakers plus speakers made longer or shorter: voices that are mixes. [`N/speakers/NET.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/NET.md)
- Distance in the first layers of HuBERT as a training goal: -9.3 +- 0.7 for one man, -13.6 +- 0.8 for four speakers. [`N/signal/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/signal/README.md), [`N/g4four/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4four/README.md)
- A loss on regular and irregular sound in 5 bands: the breath is right again, and the gain holds much better on devices. [`N/g4man/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4man/README.md)
- Learn with numbers for the habits of each phone, then speak with the usual values: -5.8 +- 0.6. [`N/g4man/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4man/README.md)

**Failed or gave nothing:**
- Rules and searches for single knobs, and fits to one recording: nice numbers, no better voice on new text. [`geckopeach-naturalness-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md)
- Random habits to repair the even voice: `ear` 5.4 worse and no more spread. [`N/g4man/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4man/README.md)
- Random numbers with an energy distance (`k9`): 85 +- 3 points worse. One depth for all closures and learned clicks: no gain. [`N/r3net/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/r3net/README.md)
- Random variation of phone length: each draw costs 2.5 to 8 points. [`N/vary/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/vary/README.md)
- HuBERT alone: the gain turns round behind loudspeaker and room together (+7.7 +- 1.4). [`N/sigchk/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/sigchk/README.md)
- Random devices in the training: worse than no device, +5.5 with both. The cause: all gain is under 2.5 kHz, all damage over it. [`N/device/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/device/README.md)
- More speech from 27.8 to 39.1 minutes of the same man: -0.7 +- 0.5, not shown. [`N/more/README.md`](https://github.com/danbri/glitchcan-minigam/blob/wip/geckopeach-more/geckopeach/research/natural-20261222/more/README.md) (branch)
- A man under the strict likeness limit from two men: costs 19 to 36 points. [`N/g4four/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4four/README.md)
- Other machine judges and other weights: not better than `ear`. [`N/judge/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/judge/README.md)

## 7. Open work, in order of value [the order is inferred]

1. **Sound lab for man 3** (live, see RELEASE STATE). The owner found his best setting with two sliders in a minute; the judges did not find it. Put the setting of his code into `src/` and the compact engine (how: skill `geckopeach`, "The compact engine"); rate and pitch also into the sliders of `index.html`, into `create()` of `geckospeach.js`, into `OWN` of `tools/make-home-clips.mjs` and into the package.
   Then rhythm and intonation of man 3: "good but not so natural yet". `ear` does not hear melody. A step under 20 points of `ear` is no reason for more work on the sound ([`geckopeach-naturalness-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md), 13:05 UTC).
2. **More people listen**, also with headphones (section 5), and the new voices: finish the check, then release or not (section 9).
3. **Real iPhone test**: loudspeaker and headphones, sound after a lock of the screen, battery, long text.
4. **The high band must beat with the pulse.** In a man the breath at 2.5 to 7.5 kHz is strongest when the folds close; in our engine it is strongest when they are open. A repair network (`m0`: HuBERT only under 2.5 kHz, breath with its own size inside the period) was **not accepted**: 6 points better clean, 3 points worse behind loudspeaker and room together. The low harmonics became right, the high band did not. Do not repeat it in this form: [`N/device/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/device/README.md).
5. **Voices that are too even.** Chance does not repair this. 30 to 51 % of the "random" rest of phone length is the same in two persons who read the same sentence, so a better model can find more in the text. More readers alone do not give it: 302 LibriTTS readers with 8,000 sentences did not make the prediction of lengths better (0.38 to 0.39 against 0.37) [measured, [`N/g4women/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/g4women/README.md)].
6. **The women's own rhythm and melody.** Stopped, because the owner works only on man 3. A timing file of their own is nearer to real women in length (error 0.410 to 0.362) and in pitch (2.29 to 1.48 semitones); it was not judged by a person. The same branch.
7. **More real men, for a man who is nobody.** Two men are not enough. Find 5 or more men with a free licence and good recordings.
8. **Emotion.** Pressure, tension and breath can be moved in the engine. Emotional speech with a free licence is necessary; no search was made.
9. **Other languages.** Phones, dictionary, timing and speech for each language. Nothing exists.
10. **Lucid Goose.** Plan: [`geckospeach-body-20261224.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckospeach-body-20261224.md). First step: a face says ten sentences with our lip values, no training. The face can read jaw, lips and breath from the voice 100 times a second; a first test in Node worked ([`geckopeach-naturalness-20261222.md`](https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-naturalness-20261222.md), section 9). The mouth can be wrong when the sound is right, so do not show it as anatomy. Put this work in the app: [`one-platform.md`](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/one-platform.md). The soft tongue is a separate study: [`tongue-gym.md`](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/tongue-gym.md).

## 8. Rules

- **Sealed:** ARCTIC sentences b0451 to b0539 of all speakers. Nobody reads, hears, trains on or scores them before a final proof. `N/join/texts-e.json` was used one time by the check of round 3; it is not fresh now.
- **T20** ([`t20.txt`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/controller-20261223/t20.txt)): never in training, one time after a choice, never for a choice. It was used many times, so its values are a little too good. V and M are for choices. A new claim needs new texts, written before the render.
- **No judge in the loss.** WavLM, UTMOS22 and Whisper are only judges.
- **Licences:** CMU ARCTIC: free use, also commercial; name the source. LibriTTS: CC BY 4.0, only pitch and times. HuBERT: Apache-2.0. WavLM: CC BY-SA 3.0, only as a judge. UTMOS22: MIT. CMUdict: BSD style. The sound of the rating corpora (Blizzard) is only for measurement and must not be published. Details: [`N/speakers/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/speakers/README.md), [`N/judge/README.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/judge/README.md).
- **Voices copy nobody.** Use speech only from corpora whose speakers agreed to it. A published voice must be a mix that is under the median likeness of two different ARCTIC speakers of the same sex, in all three recognisers. Man 2 and man 3 do not meet this today, and the page says so.
- **Text:** no claim about naturalness without people. Say measured or inferred.
- **Work:** save often to `wip/<topic>`; finished work goes to `master`. More lessons: [`SKILL.md`](https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

## 9. Decisions for the owner

1. **Listen:** the test with the phone loudspeaker is done. Do it one time with headphones? Can you ask 7 or more persons?
2. **npm package** `@foafos/geckospeach`: the organisation name on npm, the name of the copyright holder, the licence texts of CMU ARCTIC and Hillenbrand, and if the rhythm of a real speaker (`bdl`) may be in a public package. Only the owner publishes; there are no keys here.
3. **Sound lab:** the best setting for man 3.
4. **Man 3 is a little near to two real speakers** (numbers in section 2). Is that acceptable for a public voice?
5. **May man 2 stay**, although he sounds like the real speaker `bdl`? Is the speaker rule of section 8 correct?
6. **Where do the training data go?** About 1.5 GB is only in the container. A dataset store or a release of this repository is possible.
7. **Money:** GPU time (a limit of 50 dollars was the idea), and a workflow file for GitHub runners. Not necessary for the checkpoint.
8. **Delete old branches** (section 10).

## 10. Branches

State at 12:56 UTC on 2026-12-24 (`git branch -r --merged origin/master`; for the others each geckopeach file was compared with all its versions in the history of `master`; checked again at 13:15 UTC with all files of each branch: the same result, and no branch of list B has a file of another project that is only there) [measured].
**The owner must delete branches at https://github.com/danbri/glitchcan-minigam/branches , because the proxy of the container refuses it.** All names start with `wip/geckopeach-`.

**A. Merged into master: can go (43, with `wip/geckospeach-npm`).** accent, anatomy, attack2, avoiced, aweak, check, coda, coda-d, controller, device, dh, duration, ear, gate, join, join-check, judge, judge-check, ladder, lateral, listen, listen-check, handover, home, measure, natural, netvoice, pitch, prosody4, pulse, r3-check, r3-melody, r3-net, r3-speakers, rate, seeds, signal, signal-check, source2, tract, vary, womansource.

**B. Not merged by git, but every file version is in the history of master: can go (19).** bandwidth, consonants, dh2, freearea, freshset, geometry, hiss, largeset, lgesture, loss, men, prosody, prosody2, prosody3, release, release3, source, spectrum, stops2.

**C. Not merged; only old forms of files that master has in another form, or small remains: can go after a short look (13).** bw2, copysynth, fricatives, function, physics, weak, w (old `planner.js`, documents or skill text); swap (2 test scripts), swap2, voices (old documents), weaka (one check output, old `voices.js`), diff (`full-judge.md`, scores of `n192`), combo (`specs/rate.json`, a script and old voice files).

**D. Not merged; real work is only there: keep, or merge first.**

| branch | only there |
|---|---|
| g4-man | the next man 2 `u0`: page file, networks `g0 g1 z0 z1 u0 u1`, programs, record |
| g4-four | the next man 3 and woman 2: page file, networks `a0 a1 h0 h1 h1t`, record |
| g4-check | the independent check of both (was running) |
| g4-women | the women's rhythm: rules, programs, measurements; page code for one timing file for each voice. It contains g4-four |
| more | training with 39.1 minutes: programs, networks, record |
| lessrobotic | listening samples of the old rules voice with new knobs (2026-12-22), not adopted |
| round2 | second round of the rules voice: `ceiling.mjs`, coarticulation, settings; stopped. It has a copy of the lessrobotic files |
| targets | phone targets from real men, token data; stopped |
| `wip/geckospeach-polish`, `-physics`, `-lab` | the sound lab for man 3 (on `master` now) |
