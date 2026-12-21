# Geckopeach: the medial /DH/ and the release into a medial "a" (2026-12-21, dh2)

Input: the open items of https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-dh-20261221.md (section 8):
the woman's, girl's and boy's medial /DH/ is 6-12 dB weaker than slt's; "a" after a voiced sound inside a phrase is still
heard as "the" (man 39 of 120 missed). Data, scripts, transcripts, clips: `geckopeach/research/dh2-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/dh2-20261221). Skill section: "/DH/ level"
(part "dh2") in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Method (the rule of the fresh-set record): screen on the 50 sentences (`harness/sentences.py`) and on the old 150 (a
screen set only); confirm ONCE on the fresh set (Harvard lists 21-35, `research/freshset-20261221/sentences.json`), also
on the 100 CMU ARCTIC prompts (`arctic.json`). Four judges (Whisper small.en, Parakeet-TDT, Moonshine base, HuBERT large),
clean and telephone, paired bootstrap SE (`research/prosody3-20261216/scripts/cmp5.py`); adopt only if the mean WER
improves, no cell is worse by more than 2 SE, and UTMOS22 does not fall by more than 2 SE. Base on the fresh and ARCTIC
sets: the master runs of the fresh-set record (07f5adfa; `src/` unchanged since, and every clip that the knob does not
change is byte-equal to them, `changed.json`).

Result:
- **aPreDN 0.55 ADOPTED for the man, the boy and the girl** (a /d n/ right before a medial "a" at 0.55 of its length).
  Fresh set: man -0.26 +- 0.16, boy -0.34 +- 0.19 (with the /DH/ change below: -0.55 +- 0.33), girl -0.17 +- 0.09; no
  cell worse by 2 SE; UTMOS22 0.000 to +0.001. "a" after /d n/ missed (4 judges x 2 conditions, 32 tokens): man 15 -> 4,
  boy 19 -> 6, girl 17 -> 6. ARCTIC (100): man -0.17 +- 0.14, boy -0.57 +- 0.27, girl -0.16 +- 0.17; "a" after /d n/ missed
  (80 tokens) 37 -> 14, 48 -> 22, 46 -> 19.
- **Woman: NOT adopted.** aPreDN 0.55 on the fresh set: mean +0.06 +- 0.14 (not better; worst cell Whisper tel +0.17 +- 0.12), although
  "a" after /d n/ missed 16 -> 8 of 32. On ARCTIC it is better: -0.32 +- 0.19, 37 -> 16 of 80. The rule (confirm on
  the fresh set) says no; the owner can decide (section 6).
- **A louder, voiced medial /DH/ (towards slt): ADOPTED for the boy only**, with aPreDN (dhMedVoicing 1, dhMedAbduct 0.2;
  "the" missed 40 -> 35 of 1192 on the fresh set). Girl: the same change with aPreDN gave +0.04 +- 0.24 on the fresh set
  (aPreDN alone -0.17): not adopted. Woman: flat on the 50 screen (+0.16 +- 0.30), not confirmed. The slt level in full
  (an approximant, dhMedDeg 0.9) FAILED the screen for the girl (+1.75 +- 0.55, Moonshine tel +6.4 +- 2.4): "the" after a
  voiced sound was then heard as "a" or deleted (girl 1 -> 16, boy 5 -> 15 of 224).

## 1. Knobs (off by default; with them off, renders are byte-identical to master)

| knob | table | default | what it does |
|---|---|---|---|
| dhMedVoicing | CONS_KNOBS | -1 | voicing drive of a /DH/ after a voiced sound, not phrase-initial (-1 = vFricVoicing 0.5) |
| dhMedAbduct | CONS_KNOBS | -1 | glottal opening of that /DH/ (-1 = vFricAbduct 0.4) |
| dhMedDeg | CONS_KNOBS | -1 | dental constriction degree of that /DH/ (-1 = dentalDeg 1 = contact) |
| aPreDN | VOWEL_KNOBS | 1 | duration factor of a /d n/ right before an unstressed "a" after a voiced consonant inside a phrase |

Code: `geckopeach/src/phonemes.js` (CONS_KNOBS and ranges), `geckopeach/src/planner.js` (fricative branch: `dhM`, `vAb`;
consonant duration loop, after the other consonant factors). Byte check (`scripts/bytecheck.sh`): 12 large-set sentences
x 4 voices, knobs off (master's voices.js), md5 b49d08c7... in both trees: SAME. `node geckopeach/tools/check.mjs`: 0 FAIL;
10.4 % of a core per voice.

## 2. Measures against CMU ARCTIC (150 ARCTIC texts, same aligner; medians; `meas/`)

### 2.1 /DH/ of "the" after a voiced sound (`meas/table-dh.md`, awmeas.py)

| source | knobs | n | /DH/ ms | level dB re vowel | 2-8 kHz | 50-400 Hz | HNR dB | dip dB |
|---|---|---|---|---|---|---|---|---|
| slt | | 48 | 40 | -7.5 | -9.1 | -5.3 | 19.0 | -10.2 |
| woman master | | 48 | 50 | -13.6 | -8.1 | -10.5 | 2.2 | -21.6 |
| woman V1 | voicing 1, abduct 0 | 48 | 60 | -5.5 | -13.8 | -1.0 | 19.7 | -9.2 |
| woman V3 | voicing 1, abduct 0.2 | 48 | 60 | -7.2 | -9.9 | -4.0 | 12.0 | -12.7 |
| woman A1 | degree 0.85 only | 48 | 65 | -10.5 | -9.0 | -8.1 | 11.4 | -13.9 |
| woman V2 | V1 + degree 0.85 | 48 | 70 | -2.4 | -9.6 | +0.1 | 21.0 | -3.4 |
| girl master | | 48 | 70 | -17.3 | -8.9 | -10.7 | 3.2 | -32.7 |
| girl V3 | voicing 1, abduct 0.2 | 48 | 70 | -12.5 | -10.9 | -4.3 | 6.2 | -23.5 |
| girl V4 | V3 + degree 0.9 | 48 | 65 | -6.4 | -12.6 | -1.9 | 17.3 | -13.1 |
| boy master | | 46 | 70 | -19.0 | -12.5 | -8.6 | 3.3 | -29.8 |
| boy V3 | voicing 1, abduct 0.2 | 48 | 70 | -12.7 | -14.7 | -3.4 | 6.5 | -20.4 |
| boy V4 | V3 + degree 0.9 | 48 | 70 | -8.2 | -11.3 | -2.0 | 15.6 | -14.8 |

V3 puts the woman's medial /DH/ at slt's level in all three bands. For the short child tracts V3 is still 5 dB weak
(the closure dip is 10-13 dB deeper than slt's); V4 (a less tight constriction) reaches slt. The knobs act only after a
voiced sound: after a voiceless one slt's /DH/ is weak (-29.5 dB), as the engine's. (The woman's V1, V2, A1, V3 rows
were measured before that limit was added; their "after a voiced sound" rows are not changed by it.)

### 2.2 Release into a medial "a" and "the" (`meas/table-rel.md`, `scripts/relmeas.py`)

Previous phone /d n/ ("DN"), medians:

| word | source | n | /d n/ ms | dip dB | release 2-8 kHz dB | first 10 ms dB | rise ms | F1 onset/mid | F2 onset/mid | vowel ms | f0 re previous vowel st |
|---|---|---|---|---|---|---|---|---|---|---|---|
| a | bdl | 8 | 60 | -7.3 | +0.4 | -0.0 | 2 | 457/481 | 1570/1537 | 50 | -0.5 |
| a | man master | 8 | 110 | -6.8 | +0.6 | -0.2 | 0 | 565/554 | 1554/1515 | 65 | -0.2 |
| a | man aPreDN 0.55 | 8 | 80 | -7.5 | +0.5 | +0.0 | 0 | 559/568 | 1557/1511 | 60 | -0.2 |
| a | slt | 8 | 55 | -1.5 | +0.7 | +0.2 | 0 | 571/621 | 1910/1849 | 60 | -0.6 |
| a | woman master | 8 | 105 | -2.0 | +1.0 | -0.4 | 0 | 658/656 | 1844/1755 | 80 | -0.3 |
| a | girl master | 8 | 100 | -5.0 | +0.4 | -1.9 | 0 | 706/713 | 1407/1412 | 100 | -0.3 |
| a | boy master | 8 | 100 | -6.5 | -0.7 | -1.8 | 2 | 692/700 | 2020/1737 | 95 | -0.4 |
| the | bdl | 14 | 70 | -8.2 | -24.7 | -5.6 | 18 | 437/446 | 1398/1352 | 40 | -0.9 |
| the | slt | 14 | 60 | -0.5 | -8.2 | +0.7 | 0 | 594/563 | 1866/1879 | 40 | -0.2 |

Findings:
1. The release itself (burst level, first 10 ms, rise time, formant onset, f0) of the engine's "a" after /d n/ is at the
   ARCTIC level. The one large difference is the /d n/ before it: 100-110 ms in every voice against 55-60 ms in bdl and
   slt (after other voiced consonants: 80-100 against 80). A long tongue-tip closure, then a release into the vowel, is
   the pattern of /DH/ + vowel, so "carved a" is heard as "carved the".
2. aPreDN 0.55 shortens it to 80 ms (aligned; 0.4 was not measured). The vowel is not changed (a shorter "a" was deleted
   by the judges in the /DH/ record).

## 3. Screens

### 3.1 Fast check, old 150 (the 39 sentences with "a"; Parakeet + Whisper, clean + tel; `cmp/quick-acount-P.txt`)

Medial "a" missed (by the previous word's spelling: DN = ends in d, n, de, ne; `scripts/acount.py`):

| voice | master: all / DN | aPreDN 0.55: all / DN | aPreDN 0.4 (Parakeet only): DN, master DN |
|---|---|---|---|
| man | 22/116 / 14/32 | 12/116 / 4/32 | 0/16 (3/16) |
| woman | 24/116 / 17/32 | 15/116 / 8/32 | 4/16 (7/16) |
| boy | 27/116 / 21/32 | 16/116 / 10/32 | 2/16 (8/16) |
| girl | 28/116 / 20/32 | 21/116 / 13/32 | 3/16 (9/16) |

0.4 and 0.55 are near; 0.55 was taken (smaller change, the woman is better at 0.55).

### 3.2 50 sentences, four judges (`cmp/50-*.txt`)

| name | knobs | voice | mean WER change +- SE | worst cell | UTMOS22 change | "the" after voiced missed (224) | screen |
|---|---|---|---|---|---|---|---|
| V3 | dhMedVoicing 1, dhMedAbduct 0.2 | woman | +0.16 +- 0.30 | Parakeet tel +1.0 +- 0.6 | +0.009 +- 0.008 | 1 -> 1 | flat: stop |
| V4 | V3 + dhMedDeg 0.9 | girl | **+1.75 +- 0.55** | **Moonshine tel +6.4 +- 2.4** | +0.012 +- 0.011 | 1 -> 16 | FAIL |
| V4 | V3 + dhMedDeg 0.9 | boy | +0.54 +- 0.40 | Whisper tel +2.8 +- 1.7 | +0.011 +- 0.012 | 5 -> 15 | worse: stop |
| V3 | as above | girl | -0.48 +- 0.51 | Moonshine tel +1.8 +- 1.7 | +0.033 +- 0.009 | 1 -> 1 | pass |
| V3 | as above | boy | -0.16 +- 0.33 | Parakeet tel +1.3 +- 0.8 | +0.018 +- 0.012 | 5 -> 4 | pass (weak) |
| P55 | aPreDN 0.55 | all | man +0.16, woman -0.06, boy +0.03, girl +0.19 (2 of 50 sentences change) | | 0.000 to +0.004 | | uninformative |

The woman's "the" is nearly never missed (6 of 512 on master), so a louder /DH/ has nothing to win for her; her medial
"a" after a voiced sound got a little worse (13 -> 16 of 32). The slt-level approximant /DH/ (V4) makes "the" sound like a
vowel: the judges heard "a", "le", "last".

## 4. Confirm (fresh set, Harvard 21-35, 150 sentences; ARCTIC 100) (`cmp/fresh-*.txt`, `cmp/arctic-*.txt`)

aPreDN changes only the sentences with "a" after /d n/ (fresh: 4 of 150, sentences 77, 86, 123, 130; ARCTIC: 10 of 100).
Those clips were judged and the others take the base transcripts (`scripts/judgediff.py`; every clip that was re-judged
for a check, 1-2 per voice, judge and condition, gave the base transcript again: the judges are deterministic here).

| run | voice | set | mean WER change +- SE | worst cell | UTMOS22 change +- SE | "a" after /d n/ missed | decision |
|---|---|---|---|---|---|---|---|
| P55 | man | fresh | **-0.26 +- 0.16** | Whisper clean +0.0 +- 0.0 | +0.001 +- 0.001 | 15 -> 4 of 32 | ADOPTED |
| P55 | woman | fresh | +0.06 +- 0.14 | Whisper tel +0.17 +- 0.12 | +0.001 +- 0.001 | 16 -> 8 of 32 | not adopted |
| P55 | boy | fresh | -0.34 +- 0.19 | Moonshine clean +0.2 +- 0.4 | -0.000 +- 0.001 | 19 -> 6 of 32 | (in PV3) |
| P55 | girl | fresh | **-0.17 +- 0.09** | Whisper clean +0.17 +- 0.11 | -0.000 +- 0.000 | 17 -> 6 of 32 | ADOPTED |
| PV3 | boy | fresh | **-0.55 +- 0.33** | Whisper clean +0.6 +- 0.5 | +0.007 +- 0.005 | 19 -> 6 of 32; "the" 40 -> 35 of 1192 | ADOPTED |
| PV3 | girl | fresh | +0.04 +- 0.24 | Whisper clean +0.6 +- 0.6 | +0.011 +- 0.005 | "the" 48 -> 41 of 1192 | not adopted (P55 alone instead) |
| P55 | man | ARCTIC | -0.17 +- 0.14 | | +0.000 +- 0.002 | 37 -> 14 of 80 | |
| P55 | woman | ARCTIC | -0.32 +- 0.19 | | -0.002 +- 0.002 | 37 -> 16 of 80 | |
| P55 | boy | ARCTIC | -0.57 +- 0.27 | | -0.002 +- 0.003 | 48 -> 22 of 80 | |
| P55 | girl | ARCTIC | -0.16 +- 0.17 | | -0.009 +- 0.006 | 46 -> 19 of 80 | |
| PV3 | boy | ARCTIC | -0.57 +- 0.37 | HuBERT clean +0.8 +- 0.8 | +0.001 +- 0.005 | "the" 44 -> 47 of 440 | (P55 alone -0.57 +- 0.27: the /DH/ part adds nothing here) |

No cell is worse by more than 2 SE in any row of this table.

## 5. Decision per voice

| voice | aPreDN 0.55 | voiced medial /DH/ (dhMedVoicing 1, dhMedAbduct 0.2) |
|---|---|---|
| man | ADOPTED (fresh -0.26 +- 0.16, ARCTIC -0.17 +- 0.14) | not tried (the man's medial /DH/ level is at bdl's: -13.0 against -13.5 dB) |
| woman | NOT adopted (fresh +0.06 +- 0.14; ARCTIC -0.32 +- 0.19) | NOT adopted (screen +0.16 +- 0.30) |
| boy | ADOPTED with the /DH/ change (fresh -0.55 +- 0.33, ARCTIC -0.57 +- 0.37) | ADOPTED (with aPreDN; fresh PV3 - P55 = -0.21, ARCTIC 0.00: a small or no gain) |
| girl | ADOPTED (fresh -0.17 +- 0.09, ARCTIC -0.16 +- 0.17) | NOT adopted (with aPreDN +0.04 +- 0.24); the approximant (V4) FAILED the screen |

`src/voices.js`: man and girl `plan.VOWEL_KNOBS.aPreDN` 0.55; boy `plan.VOWEL_KNOBS.aPreDN` 0.55 and
`plan.CONS_KNOBS` { dhMedVoicing: 1, dhMedAbduct: 0.2 }. The adopted renders equal the judged renders (16 kHz FLAC
samples equal: man and girl 6 fresh sentences against P55, boy 7 against PV3, woman 4 against master; `adoptcheck.txt`).

Lessons:
1. The cue for "a" against "the" after /d n/ was not in the "a" at all, but in the consonant before it: the engine's
   word-final /d n/ is twice the ARCTIC length, and a long tongue-tip closure released into a vowel is /DH/ + vowel.
   Five cues on the vowel (creak, a voicing dip, a glottal stop, a more open vowel, a shorter vowel) had failed.
   Measure the neighbours of a confused word, not only the word.
2. The fix is a count of a targeted word, and it travelled to new text: "a" after /d n/ missed about 60 % less on both
   new sets, in all four voices. The woman's mean did not follow on the fresh set (4 sentences).
3. "Louder /DH/, as slt" helps only up to a point: a /DH/ with slt's total level but an open constriction stops being a
   consonant for the judges. A voiced /DH/ with the closure kept (V3) is neutral to a small gain.

Chart point 027f627f (30 held-out sentences, clean, one run; `tools/wer-history.py`), against 58fd54c5: man Parakeet
7.3 -> 6.8, Whisper 11.5 -> 12.4; woman unchanged (9.4 / 12.0; her voice did not change). Showcase (both judges fully
right): man 12, woman 9 of 30 (unchanged). The 30 sentences hold few "a" after /d n/; one run on 30 sentences is noisier
than the paired confirm. https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 6. For the owner

- The woman's aPreDN: on the fresh confirm set it is flat (+0.06 +- 0.14), on ARCTIC better (-0.32 +- 0.19); "a" after
  /d n/ missed 16 -> 8 and 37 -> 16. To adopt it, add `aPreDN: 0.55` to the woman's `plan.VOWEL_KNOBS` in
  `src/voices.js`.

## 7. Clips (64 kb/s MP3, 16 kHz; fresh-set sentences)

| sentence | before | after |
|---|---|---|
| man 77 "The junk yard had a mouldy smell." (aPreDN, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/man-077-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/man-077-after.mp3 |
| girl 130 "Nine rows of soldiers stood in a line." (aPreDN, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/girl-130-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/girl-130-after.mp3 |
| boy 123 "Pack the records in a neat thin case." (aPreDN + /DH/, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/boy-123-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/boy-123-after.mp3 |
| boy 19 "The wreck occurred by the bank on Main Street." (voiced medial /DH/, adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/boy-019-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/boy-019-after.mp3 |
| woman 130 (aPreDN, not adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/woman-130-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/woman-130-P55-rejected.mp3 |
| girl 19 (voiced medial /DH/ + aPreDN, not adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/girl-019-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/dh2-20261221/clips/girl-019-PV3-rejected.mp3 |

## 8. Open

- "a" after other voiced consonants (VC: "on a", "with a"...) is still missed as often as before (fresh: man 20 of 48);
  aPreDN acts only on /d n/. The same measure for /l r m z v/ before "a" (relmeas.py class C: engine 90-100 ms, ARCTIC 80)
  shows a smaller length gap there.
- aPreDN 0.4 was better on Parakeet in the fast check for the girl and the boy (DN 3/16, 2/16 against 5/16, 3/16); not
  judged with four judges.
- The boy's voiced /DH/ alone (without aPreDN) was not judged on the fresh set; the difference PV3 - P55 (-0.21) is its
  estimate.

## 9. How to run again

    D=geckopeach/research/dh2-20261221; S=<scratch>/dh2/runs
    $D/scripts/meas.sh <name> <knobs.json|-> <voice>        # ARCTIC texts: render, align, awmeas + relmeas (set paths)
    python3 -I $D/scripts/reltable.py r-bdl.json r-<name>-man.json        # release table
    W=1 $D/scripts/run.sh 50|150|fresh|arctic <name> <knobs.json> <voices> [judges]   # render, UTMOS22, judges
    $D/scripts/quick1.sh <name> <knobs.json> <voices> parakeet-tdt,whisper-small        # old-150 "a" sentences only
    REPO=. python3 -I $D/scripts/acount.py <base run> <run> --voices man,woman          # medial "a" by previous word
    python3 -I $D/scripts/judgediff.py <repo> <base run> <run> utmos22,parakeet-tdt,... --check 1   # judge changed clips only
    NSENT=150 VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>
    python3 -I $D/scripts/adoptcheck.py <repo> <out> <voice>:<judged run>:<idx,...>     # adopted = judged?
    $D/scripts/save.sh                                                                    # transcripts into runs/

For a knob that changes few sentences, render the whole set and judge only the changed clips (judgediff.py): the fresh
confirm of aPreDN took 6 minutes in place of about 70.
