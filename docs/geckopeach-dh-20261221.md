# Geckopeach: /DH/ at the CMU ARCTIC level, the onset on every vowel-initial word, the medial "a" (2026-12-21)

Input: the open items of https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-aweak-20261221.md
(/DH/ levels, G1, the medial "a"). Data, scripts, transcripts, clips: `geckopeach/research/dh-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/dh-20261221). Skill section: "/DH/ level"
in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Result:
- **/DH/ at the ARCTIC level: NOT adopted for any voice.** The knobs match CMU ARCTIC well (phrase-initial /DH/ near
  silent and unvoiced; the man's medial 2-8 kHz frication at bdl's level), and UTMOS22 does not fall, but the judges
  get worse: man phrase-initial /DH/ (D1) four-judge mean +0.39 +- 0.24, phrase-initial "the" missed 7 -> 11 of 464;
  man medial frication (D2) +0.18 +- 0.19 (Parakeet clean +0.8 +- 0.4); woman phrase-initial (D1w) +0.51 +- 0.17, two
  cells worse by more than 2 SE. The judges use the engine's loud, voiced /DH/ as the cue for "the".
- **G1 (soft onset on every vowel-initial word after silence) ADOPTED for the man and the boy.** 150 sentences, four
  judges: man -0.04 +- 0.10 (a very small gain), boy -0.23 +- 0.16; no cell worse by 2 SE; UTMOS22 -0.001. First word
  of the 12 changed sentences missed: man 28 -> 24, boy 40 -> 32 of 96. Woman and girl: UTMOS22 -0.006 +- 0.003 and
  -0.005 +- 0.002 (2 SE): not judged, not adopted.
- **Medial "a" after a voiced sound: nothing found.** A shorter "a" (aMedDur 0.65) made the judges delete it (medial
  misses 18 -> 25 of 60, deletions 3 -> 21); a more open "a" there (aMedRed 0.3) did nothing (18 -> 18).

## 1. Knobs (all off by default; byte-identical)

| knob | table | default | what it does |
|---|---|---|---|
| dhInitVoicing | CONS_KNOBS | -1 | voicing drive of a phrase-initial /DH/ (-1 = vFricVoicing 0.5) |
| dhInitGain | CONS_KNOBS | 1 | frication gain factor of a phrase-initial /DH/ |
| dhGain | CONS_KNOBS | 1 | frication gain factor of every other /DH/ |
| dhPkDb | CONS_KNOBS | null | dental noise peak gain (6 kHz) for /DH/ only (null = dtPkDb 12 dB, shared with /TH/) |
| aMedDur | VOWEL_KNOBS | 1 | duration factor of "a" right after a voiced consonant in the phrase (after the ARCTIC table blend) |
| aMedRed | VOWEL_KNOBS | -1 | reduction of that "a" (-1 = reduceFunc 0.6) |

Code: `geckopeach/src/phonemes.js` (CONS_KNOBS), `geckopeach/src/planner.js` (fricative branch; `aMed()`; duration
loop; `redOf`). Byte check: 12 large-set sentences x 4 voices with default knobs, md5 equal to origin/master
(`scripts/bytecheck.sh`). check.mjs: 0 FAIL; cost 11.5-13 % of a core per voice (unchanged).

Fault found on the way: a duration factor put before `durTable` is lost, because `durTable` 1 replaces the duration
by the ARCTIC table value (`tableDur`). aMedDur first did nothing (renders identical); it is now applied after it.

## 2. /DH/ against CMU ARCTIC (150 sentences, same aligner; medians; `meas/table-*.md`)

Level of the /DH/ re the vowel, its 2-8 kHz and 50-400 Hz bands re the vowel's same bands (`awmeas.py`).

| token | source | n | /DH/ ms | dB | 2-8 kHz | 50-400 Hz |
|---|---|---|---|---|---|---|
| "the", phrase-initial | bdl | 8 | 90 | -34.5 | -24.2 | -41.2 |
| | engine man (master) | 8 | 100 | -17.5 | -5.0 | -13.9 |
| | D1 parts (DA: voicing 0, gain 0.3) | 8 | 40 | -40.8 | -20.5 | -48.1 |
| | D12 (D1 + D2) | 8 | 45 | -33.2 | -20.5 | -34.0 |
| "the", after a voiced sound | bdl | 47 | 50 | -13.5 | -15.8 | -10.4 |
| | engine man | 47 | 50 | -13.0 | -3.7 | -10.2 |
| | D12 | 47 | 60 | -13.2 | -13.8 | -9.7 |
| "the", after a voiceless sound | bdl | 14 | 55 | -27.5 | -13.1 | -33.9 |
| | engine man | 14 | 65 | -12.7 | +6.8 | -30.4 |
| | D12 | 14 | 75 | -21.0 | -5.3 | -30.6 |
| "the", phrase-initial | slt | 8 | 65 | -34.0 | -20.5 | -35.2 |
| | engine woman | 8 | 100 | -19.8 | -25.1 | -12.8 |
| | D1w (voicing 0, gain 1) | 8 | 50 | -41.9 | -25.9 | -50.8 |
| | engine girl | 8 | 110 | -31.8 | -36.9 | -22.0 |
| | engine boy | 8 | 110 | -28.5 | -33.5 | -16.2 |
| "the", after a voiced sound | slt | 48 | 40 | -7.5 | -9.1 | -5.3 |
| | engine woman / girl / boy | 48 | 50 / 70 / 70 | -13.6 / -17.7 / -19.3 | -8.1 / -11.3 / -10.3 | -10.5 / -10.7 / -8.4 |

Findings:
1. The man's medial /DH/ has 12-20 dB too much 2-8 kHz frication (confirmed). dhPkDb 0 with dhGain 0.6 (D2) puts it at
   bdl's level after a voiced sound (-13.8 against -15.8) and 7-8 dB nearer after a voiceless one. The overall level
   does not change: the voicing carries it.
2. The woman, girl and boy medial /DH/ 2-8 kHz bands are at slt's level (-8 to -11 dB); they need no frication change.
   Their medial /DH/ is 6-12 dB weaker than slt's in total and in 50-400 Hz (slt's medial /DH/ is a loud voiced
   approximant). Not changed.
3. Phrase-initial /DH/: voicing 0 removes the 50-400 Hz excess in every voice. The man needs dhInitGain 0.3; the
   woman, girl and boy are near-silent at gain 1 (woman -42 dB; boy and girl under -50 dB re the vowel peak in a
   5 ms envelope, so the aligner window holds the release and `awmeas.py` reports the release for them: D1 boy
   "-15.9 dB" is the release burst, not frication. Read the envelope, not only the table, for a near-silent segment).
4. Devoicing with the glottis at vFricAbduct gives more airflow than voicing: frication rises for the children's
   short tracts at gain 0.3 (envelope), so the gain per voice must be set from a measurement.

## 3. UTMOS22, 150 sentences (`utmos150.txt`; base = master renders of the "a" study)

| name | knobs | man | woman | boy | girl |
|---|---|---|---|---|---|
| D1 | dhInitVoicing 0, dhInitGain 0.3 | +0.004 +- 0.003 | | | |
| D2 | dhPkDb 0, dhGain 0.6 | +0.007 +- 0.003 | | | |
| D12 | D1 + D2 | +0.003 +- 0.004 | | | |
| D1w | dhInitVoicing 0, dhInitGain 1 | | -0.001 +- 0.001 | | |
| G1 | the voice's plan with onsetWords '' | -0.001 +- 0.002 | -0.006 +- 0.003 | -0.001 +- 0.004 | -0.005 +- 0.002 |

No /DH/ candidate lowers UTMOS22. G1 lowers it by 2 SE for the woman and the girl (12 sentences change).

## 4. Four-judge rule, 150 sentences (`*-vs-master-150-*.txt`; transcripts `runs150/`)

| cell | D1 man | D2 man | D1w woman | G1 man | G1 boy |
|---|---|---|---|---|---|
| Whisper clean | +0.3 +- 0.2 | -0.2 +- 0.5 | +0.9 +- 0.5 | -0.3 +- 0.4 | +0.3 +- 0.2 |
| Whisper tel | +0.9 +- 0.5 | +0.3 +- 0.4 | +0.0 +- 0.3 | -0.3 +- 0.4 | -0.3 +- 0.4 |
| Parakeet clean | +0.2 +- 0.3 | +0.8 +- 0.4 | +0.0 +- 0.3 | -0.1 +- 0.1 | -0.6 +- 0.4 |
| Parakeet tel | +0.3 +- 0.3 | +0.0 +- 0.5 | +0.1 +- 0.5 | -0.2 +- 0.3 | +0.0 +- 0.3 |
| Moonshine clean | +0.0 +- 0.7 | -0.1 +- 0.8 | **+1.9 +- 0.7** | +0.1 +- 0.3 | -0.1 +- 0.4 |
| Moonshine tel | +1.5 +- 0.9 | +1.1 +- 0.7 | +0.2 +- 0.5 | +0.3 +- 0.3 | -0.3 +- 0.4 |
| HuBERT clean | -0.2 +- 0.5 | +0.1 +- 0.4 | **+0.7 +- 0.3** | +0.3 +- 0.3 | -0.3 +- 0.3 |
| HuBERT tel | +0.1 +- 0.5 | -0.5 +- 0.3 | +0.4 +- 0.2 | -0.3 +- 0.2 | -0.6 +- 0.3 |
| **four-judge mean** | **+0.39 +- 0.24** | **+0.18 +- 0.19** | **+0.51 +- 0.17** | **-0.04 +- 0.10** | **-0.23 +- 0.16** |
| decision | rejected | rejected | rejected | ADOPTED | ADOPTED |

D12 (both /DH/ changes, man) was stopped after three judges, because D1 had failed: "the" missed 33 of 978 against 25
(G1, whose "the" tokens are the master renders) and 28 (D1).

Misses ("the", 4 judges x 2 conditions; `awcount-*.txt`):

| run | "the" all (1304) | phrase-initial (464) | after voiced (584) | after voiceless (256) | "a" all (344) |
|---|---|---|---|---|---|
| master man | 34 | 7 | 16 | 11 | 61 |
| D1 man | 36 | 11 | 15 | 10 | 61 |
| D2 man | 30 | 7 | 15 | 8 | 62 |
| master woman | 35 | 6 | 17 | 12 | 61 |
| D1w woman | 38 | 9 | 18 | 11 | 65 |

So the near-silent phrase-initial /DH/ costs "the" (7 -> 11, 6 -> 9) and also other words of the sentence; the
man's weaker medial frication helps "the" a little (34 -> 30) but costs other words (Parakeet clean +0.8).

G1, first word of the 12 changed sentences ("Always", "Oak", "Open", "Add" x3, "Act", "It", "At", "An", "Acid",
"Eight"; `firstword-G1-150-*.txt`), missed of 96: man 28 -> 24 ("At" heard as "but"/"that" fixed), boy 40 -> 32.

## 5. Medial "a" after a voiced sound: fast check (39 "a" sentences, man, Parakeet + Whisper, clean + tel)

| name | knobs | "a" after a voiced sound missed (60) | heard as "the" / deleted (all "a") | all "a" missed (172) |
|---|---|---|---|---|
| master | | 18 | 23 / 3 | 30 |
| R3 | aMedRed 0.3 (more open "a" there only) | 18 | 21 / 3 | 28 |
| A65 | aMedDur 0.65 (bdl 40 ms against the engine's 60) | 25 | 15 / 21 | 42 |

A shorter "a" stops being heard as "the" and is deleted instead. The more open vowel does not move the medial
misses. Not taken to 150 sentences. With M1/M2 (voicing dip, glottal stop; "a" study) four cues have now failed there.

## 6. Decision

| voice | /DH/ (D1, D1w, D2) | G1 (onsetWords '') |
|---|---|---|
| man | rejected (D1 +0.39, D2 +0.18) | ADOPTED (-0.04 +- 0.10; a small gain, all cells within 2 SE) |
| woman | rejected (D1w +0.51, 2 cells worse) | rejected (UTMOS22 -0.006, 2 SE) |
| boy | not run (D1 failed for man and woman) | ADOPTED (-0.23 +- 0.16) |
| girl | not run | rejected (UTMOS22 -0.005, 2.5 SE) |

`src/voices.js`: man and boy `plan.VOWEL_KNOBS.onsetWords` '' (was 'a'). The adopted renders equal the judged G1
renders (16-bit FLAC, difference 0 on 5 man and 4 boy sentences).

Lesson: matching a consonant to ARCTIC is not a target in itself. The judges (and a listener without context) use the
engine's own cues; the "a"/"the" contrast now rests on the onset of "a" and on a loud voiced /DH/ of "the". Removing
the /DH/ voicing at a phrase start removed a cue for "the" that real speech replaces with context and coarticulation
the engine does not have.

Chart point 249b278e (30 held-out sentences, clean, one run; `tools/wer-history.py`), against 7f37b09a: man Parakeet
6.8 -> 7.3, Whisper 11.5 -> 11.5; woman unchanged (9.4 / 12.0). Showcase (both judges fully right): man 12, woman 9 of 30
(unchanged). One run on 30 sentences is noisier than the paired 150-sentence test.
https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 7. Clips (64 kb/s MP3, 16 kHz)

| sentence | before | after |
|---|---|---|
| man 111 "At that high level the air is pure." (G1, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/man-111-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/man-111-after.mp3 |
| boy 130 "Acid burns holes in wool cloth." (G1, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/boy-130-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/boy-130-after.mp3 |
| man 6 "The stray cat gave birth to kittens." (D1, rejected: near-silent /DH/) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/man-006-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh-20261221/clips/man-006-D1-rejected.mp3 |

## 8. Open

- "a" after a voiced sound inside a phrase (man 39 of 120 missed, mostly heard as "the"): creak, voicing dip, glottal
  stop, a more open vowel and a shorter vowel all failed. Next idea: the release of /d n/ into the "a" (a tongue-tip
  release looks like /DH/ + vowel); measure the /d/-to-vowel transition of "carved a" against bdl first.
- The woman's, girl's and boy's medial /DH/ is 6-12 dB weaker than slt's in total (slt: a loud voiced approximant).
  A louder medial /DH/ would be the direction the judges like; not tried.
- G1 for woman and girl: UTMOS22 falls by 2 SE on 12 sentences. A shorter ramp for them might keep it; not tried.
- A half-way phrase-initial /DH/ (voiced, 6 dB weaker) was not tried; the result here says the judges want the cue.

## 9. How to run again

    S=<scratch>/dh/runs
    geckopeach/research/dh-20261221/scripts/meas.sh <name> <knobs.json|-> <voice>      # ARCTIC texts: render, align, awmeas
    python3 -I geckopeach/research/aweak-20261221/scripts/awtable.py m-bdl.json m-<name>-man.json --words the,that --md
    W=1 S=$S geckopeach/research/aweak-20261221/scripts/run.sh 150 <name> <knobs.json> <voices> none   # UTMOS22 first
    geckopeach/research/dh-20261221/scripts/judges.sh $S/150/<name>                      # four judges in turn
    VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>
    python3 -I geckopeach/research/dh-20261221/scripts/firstword.py <base run> <run> man 38,50,53,54,57,76,111,114,129,130,132,135
    S=$S geckopeach/research/dh-20261221/scripts/quick1.sh <name> <knobs.json> man parakeet-tdt,whisper-small   # one render worker

A per-voice plan key (onsetWords) needs the whole plan as a knob: `{"VOICES.man.plan": {...}}` (`knobs/G1-*.json`).
Scripts `meas.sh`, `judges.sh`, `bytecheck.sh` hold scratch paths of this session; set them for a new one.
