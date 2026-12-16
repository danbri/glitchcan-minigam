# Geckopeach prosody 3: effort declination per voice, judged on 150 sentences (2026-12-16)

Follows `docs/geckopeach-prosody2-20261216.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-prosody2-20261216.md). Prosody 2 found
candidate N1 (UTMOS22 +0.05 to +0.14 in all voices) but it failed the four-judge rule. This work tried the changes the
record proposed, one voice at a time, and judged each on the 150-sentence held-out set from the start.

Data, transcripts, scripts: `geckopeach/research/prosody3-20261216/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/prosody3-20261216).
Skill: "Prosody 2" in `geckopeach/skills/geckopeach/SKILL.md` (lessons of this work added there).

## 1. Rule and method

The owner's rule, per voice: adopt only if (a) the four-judge WER mean (Whisper small.en, Parakeet-TDT, Moonshine base,
HuBERT large; clean and telephone: 8 cells) improves or stays flat within noise, (b) no judge-condition cell is worse by
more than 2 paired-bootstrap SE, (c) UTMOS22 rises by more than 2 SE. For (a) this work reads "flat within noise" as a
mean change of at most +1 SE of the mean (the SE from the same bootstrap draws over all 8 cells, `scripts/cmp5.py`);
a mean that is worse by more than that is a failure even with no bad cell.

- Sentences: the 150 Harvard sentences of `research/largeset-20261216/sentences.json` (lists 4, 7-20; never used in
  tuning). Renders: `scripts/lr3.sh` (per-voice knobs; prosody2 `lrender.py`, `render-batch.mjs`, 16 kHz FLAC).
- Judges: prosody2 `scripts/judge2.py` (harness judges), queued by `scripts/jq.sh` and, for Whisper per voice,
  `scripts/wq.sh`. UTMOS22: prosody2 `scripts/mos2.py` (DNSMOS skipped for time). Tables: `scripts/cmp5.py` (copy of
  prosody2 `cmp4.py` with the SE of the cell mean).
- Baseline B1 = master after the nose-loss change 1a10f377. The first screens (B0, before that change) are in
  `runs/old/`; the Parakeet transcripts of B0 were identical, word for word, to prosody2's LG0 (so the earlier
  150-sentence transcripts are reproducible).

## 2. UTMOS22 screens (150 sentences, all four voices, paired difference ± SE re the baseline)

Before the nose-loss change (B0, `screen-utmos150.txt`):

| variant | what | man | woman | boy | girl |
|---|---|---|---|---|---|
| N1 | prosody2 candidate (man F0 + effort 2.35/-2.35/-2.75; others effort 1.4/-1.4/-0.6) | +0.117 ± 0.008 | +0.061 ± 0.002 | +0.052 ± 0.003 | +0.051 ± 0.003 |
| A | N1 with effortFinal 0 (no extra drop on the last vowel) | +0.112 ± 0.008 | +0.053 ± 0.002 | +0.045 ± 0.003 | +0.043 ± 0.003 |
| O | onset only: effortStart as N1, effortEnd 0, effortFinal 0 (man with F0 part) | +0.085 ± 0.008 | +0.034 ± 0.001 | +0.024 ± 0.001 | +0.022 ± 0.002 |
| C2 | man F0 part alone (pitchTop 3, declination 5.5, finalLow -5, accentAlign 0.45) | +0.044 ± 0.007 | | | |
| W | weak vowels faster: durUnstr 0.8, durFunc 0.8 | -0.012 ± 0.006 | -0.035 ± 0.010 | -0.003 ± 0.012 | -0.007 ± 0.014 |
| WU | unstressed content-word vowels only: durUnstr 0.8 | -0.001 ± 0.004 | -0.007 ± 0.007 | -0.004 ± 0.009 | +0.001 ± 0.010 |

After the nose-loss change (B1): A1 = A: man +0.114 ± 0.008, woman +0.053 ± 0.002, boy +0.046 ± 0.002, girl +0.044 ±
0.003. O1 = O: +0.088 ± 0.008, +0.034 ± 0.001, +0.025 ± 0.001, +0.022 ± 0.002. Man effort only, no F0 part:
Am (2.35/-2.35/0) +0.050 ± 0.004, Om (2.35/0/0) +0.028 ± 0.003.

The final drop (effortFinal) is worth only 0.005-0.008 of UTMOS22. A faster rate on the weak vowels gives nothing (new
knobs `VOWEL_KNOBS.durUnstr`, `durFunc`, default 1): the engine's weak vowels are already short relative to its
stressed ones (unstressed/stressed 0.45, bdl 0.50; function word 0.41, bdl 0.60). The slow rate is in the stressed
vowels (prosody2 R1: 15% faster vowels, no gain either). Combinations with W were not run.

## 3. Four judges, 150 sentences (B1 > variant, WER %, difference ± paired-bootstrap SE; * = worse by more than 2 SE)

### Man — NOT adopted (four variants, all fail)

| judge | A1: F0 + effort 2.35/-2.35/0 | O1: F0 + effort 2.35/0/0 | Am: effort 2.35/-2.35/0 | Om: effort 2.35/0/0 |
|---|---|---|---|---|
| Whisper clean (15.4) | +2.2 ± 1.0 * | +2.5 ± 1.0 * | +0.3 ± 0.7 | +0.1 ± 0.7 |
| Whisper tel (19.6) | +1.0 ± 1.0 | +0.2 ± 1.0 | +1.3 ± 0.8 | +1.9 ± 0.7 * |
| Parakeet clean (7.9) | -0.2 ± 0.6 | +0.2 ± 0.5 | -0.2 ± 0.4 | +0.1 ± 0.6 |
| Parakeet tel (10.9) | +0.3 ± 0.9 | +0.0 ± 0.7 | +0.3 ± 0.6 | +0.5 ± 0.6 |
| Moonshine clean (23.7) | +1.1 ± 1.1 | +0.8 ± 1.2 | +1.4 ± 1.0 | +0.5 ± 0.9 |
| Moonshine tel (30.5) | +0.9 ± 1.2 | -0.1 ± 1.2 | +0.2 ± 0.9 | +0.9 ± 0.9 |
| HuBERT clean (22.9) | +0.6 ± 0.9 | -0.3 ± 0.9 | +0.8 ± 0.5 | -0.2 ± 0.5 |
| HuBERT tel (26.4) | -0.6 ± 1.0 | -0.5 ± 1.0 | -1.2 ± 0.7 | -0.9 ± 0.7 |
| mean | +0.66 ± 0.39 | +0.34 ± 0.34 | +0.36 ± 0.26 | +0.35 ± 0.25 |
| UTMOS22 (3.613) | +0.114 ± 0.008 | +0.088 ± 0.008 | +0.050 ± 0.004 | +0.028 ± 0.003 |

(baseline WER in brackets). "F0" = the man's prosody2 F0 part: pitchTop 3, declination 5.5, finalLow -5, accentAlign
0.45. With it, Whisper clean loses 2.2-2.5 points; without it, the mean is worse by 1.4 SE and Om loses Whisper tel.
Every man variant has a mean WER change of +0.34 to +0.66: on these judges the man's intelligibility pays for each
prosody change that UTMOS22 rewards.

### Woman: O1 (effortStart 1.4, effortEnd 0, effortFinal 0) — ADOPTED

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 18.4 > 18.4 (+0.0 ± 0.3) | 23.7 > 23.1 (-0.6 ± 0.8) |
| Parakeet-TDT | 11.4 > 11.3 (-0.1 ± 0.3) | 18.2 > 17.2 (-1.0 ± 0.7) |
| Moonshine base | 27.2 > 27.3 (+0.2 ± 0.7) | 33.5 > 34.7 (+1.2 ± 0.8) |
| HuBERT large | 23.1 > 23.3 (+0.3 ± 0.2) | 29.5 > 28.6 (-0.9 ± 0.5) |

Mean -0.12 ± 0.22; no cell worse by 2 SE; UTMOS22 3.526 > 3.559 (+0.034 ± 0.001).

Judged again after master took the woman's coda-d change (velum shut in /b d g/ after a nasal, 7558f788): B2 = that
master, O2 = B2 with effortStart 1.4 (`runs/B2`, `runs/O2`, `O2-vs-B2-woman-4judges.txt`):

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 17.7 > 17.8 (+0.2 ± 0.2) | 23.7 > 23.0 (-0.8 ± 0.6) |
| Parakeet-TDT | 10.7 > 10.9 (+0.3 ± 0.4) | 18.4 > 17.0 (-1.5 ± 0.7) |
| Moonshine base | 27.3 > 27.7 (+0.3 ± 0.8) | 33.9 > 34.8 (+0.9 ± 0.8) |
| HuBERT large | 22.8 > 23.0 (+0.2 ± 0.2) | 29.1 > 28.3 (-0.9 ± 0.5) |

Mean -0.16 ± 0.20; no cell worse by 2 SE; UTMOS22 3.531 > 3.563 (+0.033 ± 0.001). A1 for the woman (slt fit with
the final fall, 1.4/-1.4/0) failed: Parakeet clean +1.1 ± 0.4 (the same cell N1 lost in prosody2: so the cost is the
level fall over the phrase, not the extra drop on the last vowel).

### Girl: A1 (effortStart 1.4, effortEnd -1.4, effortFinal 0) — ADOPTED

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 22.8 > 22.6 (-0.2 ± 0.5) | 37.3 > 35.8 (-1.5 ± 0.9) |
| Parakeet-TDT | 15.9 > 15.5 (-0.3 ± 0.5) | 28.0 > 27.3 (-0.7 ± 0.8) |
| Moonshine base | 32.5 > 31.3 (-1.1 ± 1.0) | 44.4 > 44.6 (+0.2 ± 0.9) |
| HuBERT large | 28.7 > 28.7 (+0.0 ± 0.4) | 37.8 > 38.9 (+1.0 ± 0.8) |

Mean -0.33 ± 0.27; no cell worse by 2 SE; UTMOS22 3.183 > 3.227 (+0.044 ± 0.003).

### Boy — NOT adopted

A1 (1.4/-1.4/0): mean +0.46 ± 0.24 (worse, 1.9 SE), no cell worse by 2 SE; UTMOS22 +0.046 ± 0.002.

| judge | clean | tel |
|---|---|---|
| Whisper small.en | 21.2 > 21.8 (+0.6 ± 0.6) | 31.0 > 31.9 (+0.9 ± 0.8) |
| Parakeet-TDT | 15.0 > 15.2 (+0.2 ± 0.6) | 22.6 > 23.7 (+1.1 ± 0.9) |
| Moonshine base | 30.8 > 31.2 (+0.3 ± 0.6) | 42.2 > 42.5 (+0.3 ± 1.1) |
| HuBERT large | 27.5 > 27.4 (-0.1 ± 0.4) | 32.2 > 32.5 (+0.3 ± 0.6) |

O1 (1.4/0/0): Parakeet tel 22.6 > 24.3 (+1.7 ± 0.8) *, three-judge mean +0.14 ± 0.27; Whisper not run (a cell had
already failed). UTMOS22 +0.025 ± 0.001.

## 4. Result

| voice | decision | change (voice.plan.VOICE_KNOBS in `src/voices.js`) | UTMOS22 | four-judge mean |
|---|---|---|---|---|
| man | not adopted | none | (A1 +0.114 ± 0.008) | (A1 +0.66 ± 0.39, Whisper clean +2.2 ± 1.0) |
| woman | ADOPTED | effortStart 1.4 | +0.033 ± 0.001 (coda-d base) | -0.16 ± 0.20 (coda-d base) |
| boy | not adopted | none | (A1 +0.046 ± 0.002) | (A1 +0.46 ± 0.24) |
| girl | ADOPTED | effortStart 1.4, effortEnd -1.4 | +0.044 ± 0.003 | -0.33 ± 0.27 |

Renders with the new defaults were byte-identical to the judged renders (checked on sentence 7 for all four voices,
before the coda-d rebase; the woman was then judged again on the new base, above). The girl's voice did not change in
that rebase.
Global `VOICE_KNOBS.effort*` stay 0; a per-voice `plan` override wins over a global knob, so a tuner that sets
`VOICE_KNOBS.effortStart` no longer moves the woman or the girl.

Clips (64 kbps MP3, rendered on master 213d5048 with the coda-d change; before = that master, after = the adopted setting or, for a voice not adopted, the
variant judged; Harvard large-set sentences 7 "The young girl gave no clear response.", 120 "Steam hissed from the
broken valve.", 44 "The play seems dull and quite stupid."):
- man 7: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/man-7-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/man-7-after.mp3 (after = A1, not adopted)
- man 120: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/man-120-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/man-120-after.mp3 (after = A1, not adopted)
- woman 7: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/woman-7-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/woman-7-after.mp3 (adopted)
- woman 120: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/woman-120-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/woman-120-after.mp3 (adopted)
- girl 44: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/girl-44-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/girl-44-after.mp3 (adopted)
- boy 44: https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/boy-44-before.mp3 and https://danbri.github.io/glitchcan-minigam/geckopeach/research/prosody3-20261216/clips/boy-44-after.mp3 (after = A1, not adopted)

## 5. Lessons

- The cost of effort declination is the level fall over the phrase, not only the drop on the last vowel: with
  effortFinal 0 the woman's Parakeet clean cell still lost 1.1 ± 0.4. An onset-only boost (no fall below the median)
  kept two thirds of her UTMOS22 gain and lost no cell.
- The man's F0 declination (+3 > -5 st, accent peak at 0.45) costs Whisper clean 2.2-2.5 points (A1 and O1). Whisper
  was not run on 150 sentences in prosody2; the three faster judges did not show it. Run all four judges before a
  decision.
- Voices differ: the same slt-fitted declination passed for the girl, failed the mean for the boy and failed a cell for
  the woman. Decide per voice.
- Whisper small.en on 300 clips (150 sentences, clean + tel) of one voice: 17 to 44 minutes on the shared 4 cores,
  depending on load; HuBERT 4 to 8; Parakeet 2 to 4; Moonshine 1 to 2; UTMOS22 1 to 2.
- A wait loop with `pgrep -f "<text>"` matched its own shell's command line and stalled the queue 35 minutes. Wait on a
  PID (`kill -0 $P`) or a log line.
