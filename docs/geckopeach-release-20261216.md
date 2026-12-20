# Geckopeach: stop releases against CMU ARCTIC (2026-12-16 to 2026-12-20)

Goal: stop releases /p t k b d g/ that match real speech, for fewer word errors and no loss of naturalness.
Starting points: the coda-/d/ record (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-coda-d-20261216.md)
found the /d/ release 13-27 dB stronger than CMU ARCTIC and the /b/ release before /r/ and rounded vowels 2-4 times
slower. Data, scripts, transcripts, tables: `geckopeach/research/release-20261216/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/release-20261216). Lesson: the geckopeach
skill, "Stop releases".

## 1. Method

- References: CMU ARCTIC bdl (man) and slt (woman), 150 sentences each, PocketSphinx phone times with our phones
  (`cref.py`). Engine renders of the same texts at 48 kHz with planner phone times (`arc.sh`, `mrun.sh`).
- Tool: `rel.py` (same code on both sides, 16 kHz, causal filters). Per stop and context (ini = word-initial before a
  vowel, med, sC = after /s/, CR = before /r l w/, nas = after a nasal, cod = word-final before a consonant, end =
  before a pause): release rise (1-8 kHz), burst level and bands re the same band of the vowel, burst decay, VOT, time
  until 0.3-3 kHz is within 6 dB of the vowel (t6). `rel.py env` gives the median 1-8 kHz envelope around the release
  (3 ms windows, dB re the vowel's 1-8 kHz level). `meas.py bon` (from coda-d): word-initial /b/ opening times.
- Judges: the four-judge rule (Whisper small.en, Parakeet-TDT, Moonshine base, HuBERT large; clean and telephone;
  paired-bootstrap SE), UTMOS22 screen first, 50 sentences, then 150 (`q.sh`, `q150.sh`, cmp4.py of prosody2).

## 2. Measurements (engine on master 31ad3a07 against ARCTIC)

Median 1-8 kHz level at the release (0-3 ms) and 24 ms later, dB re the vowel (`env-man.txt`, `env-woman.txt`):

| stop, context | bdl 0 / 24 ms | engine man | slt 0 / 24 ms | engine woman |
|---|---|---|---|---|
| T ini | +3 / 0 | **+14** / -11 | +4 / +1 | **+11** / -12 |
| T cod | -11 / -11 | **+10** / -7 | | |
| D ini | -9 / -3 | **+15** / -2 | -1 / -3 | +4 / 0 |
| D cod | -11 / -7 | **+15** / -7 | -5 / -9 | +4 / -5 |
| K ini | -6 / -13 | +2 / -16 | | |
| B ini | -14 / 0 | **-2** / -4 | -5 / -2 | **-14** / -3 |
| B CR | -22 / -10 | **-7** / -16 | -5 / -5 | **-18** / -9 |
| P ini | -19 / -12 | -12 / -12 | -5 / -7 | **-18 / -14** |

Other measures (`meas-man-e0.txt`, `meas-woman-e0.txt`):
- Burst decay (1-8 kHz 10 dB under its peak): /t d/ engine 3-9 ms, bdl/slt 13-30 ms. The engine release is a short
  click; the real one is a longer, weaker noise.
- /t/ aspiration: bdl and slt keep the 1-8 kHz level near the vowel's for the whole VOT; the engine's falls 10-15 dB
  from 12 ms on (the glottis is told to close at relFric 0.7 of the VOT).
- VOT before /r l w/: bdl /pr tr kr/ 35 / 51 / 62 ms, slt 45 / 12 / 62; engine 10-25 ms. The planner gave a VOT only
  before a vowel, so /tr kr pr/ had no aspiration and the liquid stayed voiced.
- /b/ opening (`meas-bon.txt`): ms until 0.3-3 kHz within 6 dB of the vowel, before /r/, rounded vowel, other vowel:
  bdl 15 / 9 / 9, engine man 38 / 24 / 15; slt 10.5 / 9 / 8, engine woman 42.5 / 14.5 / 9.

Physical causes (decomposition with the transient off, `nb`, and the release noise off, `nf`; `meas-man-decomp.txt`):
- /d/ and coda /t/: the release transient (tract-core.js, `burst`: min(1.5, 1.4 Po) x burstGain, 4 ms decay) is the
  excess; with it off, man D ini 0 dB (bdl -9), D cod -7 (bdl -11). The man's `vBurst` 4 makes his /d b g/ transient
  4 times the woman's.
- Onset /t/: both the transient and the release frication give the spike (each alone keeps +9 to +15 dB).
- /b/ before /r/: the lips open as a critically damped articulator from rest (area grows as t^2; 0.07 cm^2 after 10 ms
  to an /r/ target of 0.6 cm^2), and the /r/ lip target, made before the release, opened the closure 20 ms early.
- The lip state stops at 0 in a closure but kept a closing velocity; resetting it (`lipContact`) changed nothing
  measurable.

## 3. Knobs added (all off by default; renders byte-identical to master)

| knob | file | what it does |
|---|---|---|
| `tGain`, `dGain`, `tdCoda`, `kGain`, `bGain` (1) | phonemes.js CONS_KNOBS | release noise and transient factor of /t/, /d/, word-final /t d/, /k/, /b/ (as pGain for /p/) |
| `votAbduct` (-1) | phonemes.js | aspirated /p t k/: the glottis starts to close at this share of the VOT (-1: at relFric, the old rule) |
| `votCR` (0) | phonemes.js, planner.js | VOT factor of a voiceless stop before /r l w y/ and a vowel in the word; the liquid is devoiced; after /t/ the /r/ tip gesture starts at the release |
| `labRelV` (0) | planner.js GESTURE_KNOBS | lip opening speed (cm^2/s) given at a /p b/ release; before /r/ the /r/ lip target waits for the release |
| `lipContact` (0) | articulators.js ART_KNOBS | a lip closure stops the closing velocity (inelastic contact) |

## 4. Candidates (50 sentences, four-judge rule)

Mean of the 8 cells, WER points (negative = better); UTMOS22 change. Tables: `<name>-vs-base-50.txt`; UTMOS22 screen:
`screen-utmos.txt`. Base = master (man M1, woman W1 of coda-d; a fresh render gave identical Parakeet transcripts).

| name | voice | knobs | mean | UTMOS22 | result |
|---|---|---|---|---|---|
| MA | man | tGain 0.25, dGain 0.08, tdCoda 0.5, kGain 0.5, bGain 0.3, votAbduct 1 (ARCTIC levels) | +1.65 | -0.012 ± 0.010 | worse (Whisper, Moonshine +2.3 to +3.3) |
| MB | man | half way in dB: tGain 0.5, dGain 0.3, kGain 0.7, bGain 0.55, votAbduct 1 | -0.13 | +0.005 | mixed (Parakeet clean -1.8, Whisper +1.5 to +1.8) |
| M2 | man | labRelV 45, votCR 1.6, votAbduct 1 | +0.60 | +0.008 | worse |
| MLV | man | labRelV 45 | +0.57 | +0.008 | FAIL (HuBERT clean +2.8 ± 1.3) |
| **MVC** | man | **votCR 1.6** | **-0.16** | -0.001 ± 0.005 | pass |
| WA | woman | tGain 0.5, dGain 0.5, pGain 1, bGain 2.5, votAbduct 1 | +1.34 | -0.017 ± 0.012 | worse |
| WB | woman | pGain 1, bGain 2.5 | +0.72 | -0.002 | FAIL (HuBERT tel +1.8 ± 0.9) |
| W2 | woman | labRelV 30, votCR 1.6, votAbduct 1 | +0.54 | +0.002 | worse |
| WLV | woman | labRelV 30 | +0.32 | +0.001 | worse |
| **WVC** | woman | **votCR 1.6** | **-0.19** | -0.002 ± 0.009 | pass |

UTMOS22 screen only (not judged): MVA / WVA (votAbduct 1 alone) +0.008 / +0.011 (1.7 / 1.3 SE); MD (/t d/ at ARCTIC
level) -0.010; WC (/t d/ x0.5) -0.010.

ARCTIC-calibrated values (measured with `rel.py` on ARCTIC renders, `c1m`, `c1w`, `lv*`, `vc*`): tGain 0.25 put the man's
onset /t/ peak on bdl (+3 dB); labRelV 30 (man) took /b/ before rounded vowels 24 -> 16 ms and before other vowels
15 -> 11 ms (bdl 9); before /r/ 38 -> 25 ms (bdl 15); woman labRelV 30: 42.5 -> 27, 14.5 -> 10, 9 -> 5 ms (slt 10.5, 9, 8);
votCR 1.6 (man): VOT /kr/ 10 -> 57.5 ms (bdl 62.5), /pr/ 25 -> 45 (35), /tr/ 12.5 -> 23.7 (51).

Both-judge stop errors (Whisper and Parakeet agree the stop is wrong; 50 sentences, clean + telephone; `*.stops.txt`):

| voice | base | MVC / WVC | MA / WA |
|---|---|---|---|
| man | 11 (P5 D3 K1 G1 T1) | 8 (P3 D2 K1 G1 T1) | 18 (T7 K4 D3 P3 G1) |
| woman | 14 (D4 K3 G3 B2 P1 T1) | 10 (D3 G3 B1 K1 P1 T1) | 22 |

Words: woman Parakeet "beside the par trot" -> "beside the park truck" with votCR.

## 5. 150-sentence confirmation (votCR 1.6)

(Section filled in below when the runs finish.)

## 6. Decision

(Below.)
