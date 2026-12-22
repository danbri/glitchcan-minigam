# Geckopeach: the consonant before a medial "a", all classes (2026-12-21, avoiced)

Input: the open items of https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-dh2-20261221.md (section 8):
medial "a" after a voiced consonant other than /d n/ ("with a", "is a", "for a") still missed (man 20 of 48 on the fresh
set, by the spelling of the previous word); aPreDN 0.4 for the boy and the girl not judged with four judges; the woman's
aPreDN 0.55 (flat on the fresh set, better on ARCTIC). Data, scripts, transcripts, clips:
`geckopeach/research/avoiced-20261221/` (https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/avoiced-20261221).
Skill section: "/DH/ level", part "avoiced", in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

Method (the rule of the fresh-set record): measure against CMU ARCTIC bdl/slt with the same aligner; screen on a new
screen set; confirm ONCE on the fresh set (Harvard lists 21-35) and on the 100 ARCTIC prompts. Four judges (Whisper
small.en, Parakeet-TDT, Moonshine base, HuBERT large), clean and telephone, paired bootstrap SE
(`research/prosody3-20261216/scripts/cmp5.py`); adopt only if the mean WER improves, no cell is worse by more than 2 SE,
and UTMOS22 does not fall by more than 2 SE. Confirm runs judge only the clips that differ from master
(`scripts/judgediff.py`; the base is master 41b18d01 put together from earlier runs, `scripts/mergebase.py`; every
confirm run had only the expected clips changed, and every re-judged unchanged clip gave the base transcript).

Result:
- **ADOPTED, woman: aPreDN, aPreC, aPreVL 0.55** (/d n/, /m ng l r/ and /p t k/ right before a medial "a" at 0.55 of
  their length). Fresh set: four-judge mean **-0.15 +- 0.17**, no cell worse by 2 SE, UTMOS22 +0.003 +- 0.002; medial "a"
  missed 54 -> 42 of 176. ARCTIC: -0.24 +- 0.21, 58 -> 31 of 200. (aPreDN alone was +0.06 +- 0.14 on the fresh set in dh2.)
- **ADOPTED, boy: aPreC, aPreVL 0.55** (with his aPreDN 0.55). Fresh set: **-0.19 +- 0.28**, no cell worse by 2 SE, UTMOS22
  +0.000 +- 0.002; medial "a" missed 40 -> 31 of 176 (after /p t k/ 18 -> 9 of 56). ARCTIC: -0.00 +- 0.11, 44 -> 37 of 200.
- **Girl: NOT adopted.** The same knobs: fresh set -0.00 +- 0.24 (not better); ARCTIC -0.28 +- 0.11; medial "a" missed
  47 -> 42 and 46 -> 41. The owner can decide (section 6).
- **Man: NOT adopted, not confirmed.** No candidate passed the screen (aPreC + aPreVL +0.27 +- 0.31; every single knob
  flat or worse).
- **aPreDN 0.4 for the boy and the girl: NOT adopted.** Fresh set: boy -0.09 +- 0.09, girl -0.05 +- 0.06 (under 1 SE); "a"
  after /d n/ missed boy 5 -> 4, girl 6 -> 8 of 32. ARCTIC: boy +0.26 +- 0.22, girl -0.38 +- 0.20.
- **FAILED: a shorter /n/ in "and a" with less nasal vowel** (aPreClus 0.5, aPreVelLead 0.02): screen man +0.59, woman
  +0.82, boy +1.17, girl +1.28 (2 cells worse by 2 SE); "and a" was then heard as "at the".

Fresh-set count: this record made 2 adoptions on the fresh set (woman, boy); dh2 made 2 (aPreDN for man/girl; aPreDN + /DH/
for the boy). **4 adoptions on the fresh set so far**; the rule rotates to Harvard lists 36-72 after about 10.

## 1. Knobs (off by default; with them off, renders are byte-identical to master)

| knob | table | default | what it does |
|---|---|---|---|
| aPreC | VOWEL_KNOBS | 1 | duration factor of a voiced consonant in aPreCSet right before an unstressed "a" after it inside the phrase |
| aPreCSet | VOWEL_KNOBS | 'M NG L R' | phones for aPreC (space-separated) |
| aPreVL | VOWEL_KNOBS | 1 | the same for a voiceless consonant in aPreVLSet (the closure only: the VOT is not changed) |
| aPreVLSet | VOWEL_KNOBS | 'P T K' | phones for aPreVL |
| aPreClus | VOWEL_KNOBS | 1 | factor of the /n l m r/ before the word-final /d/ of the word before such an "a" ("and a", "held a") |
| aPreVelLead | CONS_KNOBS | 0 | velum lead (s) of a nasal in the word right before such an "a" (0 = LEAD_VELUM, 0.07 s) |

Code: `geckopeach/src/planner.js` (VOWEL_KNOBS and ranges; consonant duration loop, after aPreDN; nasal branch: `s.preA`),
`geckopeach/src/phonemes.js` (aPreVelLead). Byte check (`scripts/bytecheck.sh`, `bytecheck.txt`): 12 large-set sentences x 4
voices, knobs off (master's voices.js): md5 c619b104... in both trees, SAME. `node geckopeach/tools/check.mjs`: 0 FAIL
(`check-summary.txt`); 11.8 % of a core per voice.

## 2. Measures against CMU ARCTIC (`meas/`, `scripts/relmeas.py`, `reltable.py`)

The 150 ARCTIC texts of the dh2 measure hold only 24-26 medial "a" tokens (16 after a consonant other than /d n/). So a
new reference set: every CMU ARCTIC prompt with a medial "a" that is not in the 150 of research/duration-20261216 and not
in the 100 confirm prompts (`scripts/cref-a.py`, the alignment of research/release-20261216/cref.py): 123 bdl prompts, 124
slt (ids: `meas/arctic-a-ids.json`), 158-163 tokens. The engine renders the same texts (`scripts/meas.sh`, phrasing from
the recording), the same aligner (PocketSphinx). relmeas.py now also keeps a voiceless previous phone and a finer group.

Medians, "a" inside a phrase, by the previous phone (prev ms = its aligned length; a ms = the "a"):

| prev | n | bdl | man | slt | woman | boy | girl | woman adopted | boy adopted | "a" ms: ARCTIC / engine |
|---|---|---|---|---|---|---|---|---|---|---|
| /d n/ (DN) | 37 | 50 | 80 (aPreDN) | 50 | 100 | 70 (aPreDN) | 80 (aPreDN) | 70 | 70 | 40 / 50-60 |
| /m ng/ (NAS) | 4-6 | 85 | 110 | 85 | 135 | 135 | 135 | 95 | 95 | 40 / 60-70 |
| /l r/ (LIQ) | 8-11 | 75 | 115 | 90 | 110 | 120 | 120 | 90 | 90 | 30-35 / 55-80 |
| /v dh z zh/ (VFR) | 32-33 | 75 | 100 | 80 | 90 | 80 | 80 | 90 | 80 | 40 / 60-80 |
| /p t k ch/ (VLS) | 23-24 | 60 | 120 | 60 | 110 | 115 | 110 | 80 | 80 | 40 / 75-85 |
| /f th s sh hh/ (VLF) | 4-5 | 105 | 120 | 105 | 120 | 115 | 110 | | | 45-50 / 60-75 |
| vowel | 16-17 | 110 | 130 | 110 | 140 | 170 | 140 | | | 45-60 / 110-125 |

All consonants of these renders against the recordings (medians, not phrase-final): content-word consonants x1.13-1.25,
function-word consonants x1.33, content-word vowels x1.7-2.0. So the gaps that stand out are /d n/ (x1.6-2) and /p t k/
(x1.8-2) before "a", then /m ng/ (x1.3-1.6) and /l r/ (x1.2-1.6). The voiced fricatives before "a" are at the ARCTIC
length for the children and the woman (man x1.33).

Other findings:
1. After /p t k/ the engine's "a" is 3.5-3.8 st lower than the vowel before it (IQR under 1 st), in every voice; bdl and
   slt -0.2 and +0.4 st. After the voiced classes both are within 1 st. The previous word is mostly an accented content
   word ("make a", "smoke a"): the accent bump falls through the long voiceless closure. Not changed here (section 8).
2. "and a": the planned N is 49 ms, but the aligned N of "and" is 100-120 ms (bdl 40, slt 30) and the AH before it 40-69
   ms (bdl 80): the vowel is nasal from the velum lead (LEAD_VELUM 0.07 s), and the aligner counts it as /n/. N+D of "and"
   before "a": engine 130-160 ms, ARCTIC 60-79 (with aPreDN). "and a" is the most-missed pair of the screen set (14-19 of
   36 per voice, heard "and the"). Shortening that /n/ and keeping the vowel oral FAILED (section 3).
3. By the previous word's LAST PHONE (CMUdict; `scripts/acount2.py`), not its spelling, the master fresh set's medial "a"
   misses are: man /d n/ 4/32, other voiced consonants 8/72 (5 of them "from a"), voiceless 18/56 ("smoke a", "make a",
   "coax a", "lack a"). The "20 of 48" of dh2 counted words in -e ("make", "smoke", "like") as voiced. In English text
   the voiced class other than /d n/ is mostly /v dh z/ ("with a", "of a", "is a", "was a"); /m ng l r/ before "a" are
   rare (screen set: 17 of 123 sentences).

## 3. Screen (the aa set: the 123 bdl prompts above, 4 voices; Parakeet + Moonshine, clean + tel; `cmp/aa-*.txt`)

The old 150 hold no /m ng/ and two /l r/ before a medial "a" (a fast check of aPreC 0.7 there changed 1 sentence per
voice and no transcript): uninformative. The aa set is ARCTIC text but not in either confirm set. Screen runs judge the
changed clips only (`scripts/screen.sh`, against aa/AM = master; `scr-table.sh`).

| name | knobs | changed / 123 | man | woman | boy | girl | medial "a" missed (of 536), M -> run |
|---|---|---|---|---|---|---|---|
| AC55 | aPreC 0.55 | 13 | +0.10 +- 0.11 | -0.23 +- 0.17 | -0.34 +- 0.30 | -0.02 +- 0.16 | /m ng/ 4->5, 6->5, 12->7, 10->7 |
| AC40 | aPreC 0.4 | 13 | +0.15 +- 0.06 | -0.23 +- 0.12 | -0.08 +- 0.18 | -0.25 +- 0.24 | /l r/ worse for boy 3->7, girl 4->6 |
| AVL55 | aPreVL 0.55 | 20 | +0.17 +- 0.29 | +0.10 +- 0.34 | -0.19 +- 0.28 | -0.50 +- 0.23 | voiceless 15->16, 26->21, 39->31, 31->28 |
| AVL40 | aPreVL 0.4 | 20 | -0.13 +- 0.22 | +0.21 +- 0.44 | +0.15 +- 0.30 | -0.36 +- 0.33 | as AVL55 or worse |
| AF75 | aPreC 0.75 on 'V DH Z ZH' | 32 | -0.04 +- 0.21 | -0.06 +- 0.22 | +0.19 +- 0.25 | +0.27 +- 0.33 | /v dh z/ 10->8, 14->8, 21->15, 22->21 |
| AN | aPreClus 0.5 + aPreVelLead 0.02 | 36 | +0.59 +- 0.33 | **+0.82 +- 0.43** | **+1.17 +- 0.54** | +1.28 +- 0.45 | /d n/ 37->51, 70->83, 53->72, 46->67 |
| AX | aPreC 0.55 + aPreVL 0.55 | 32 | +0.27 +- 0.31 | -0.17 +- 0.38 | **-0.57 +- 0.40** | **-0.52 +- 0.28** | 71->72, 128->122, 146->134, 123->120 |
| AXW | AX + aPreDN 0.55 (woman) | 67 | | **-0.84 +- 0.53** | | | 128 -> 96 (/d n/ 70 -> 44) |

UTMOS22 changed by -0.006 to +0.010 in every screen row (none down by 2 SE). AN: "and a" heard as "at the" 55 times
(master 0): without the long nasal murmur "and" becomes "at". Bold = taken to the confirm (or a FAIL).

## 4. Confirm (fresh set, Harvard 21-35, 150 sentences; ARCTIC 100) (`cmp/fresh-*.txt`, `cmp/arctic-*.txt`)

| run | voice | set | changed | mean WER change +- SE | worst cell | UTMOS22 change +- SE | medial "a" missed | decision |
|---|---|---|---|---|---|---|---|---|
| XW | woman | fresh | 11 | **-0.15 +- 0.17** | Whisper tel +0.2 +- 0.1 | +0.003 +- 0.002 | 54 -> 42 of 176 (/m ng/ 8 -> 4 of 8) | ADOPTED |
| XW | woman | ARCTIC | 18 | -0.24 +- 0.21 | Moonshine tel +0.2 +- 1.0 | -0.003 +- 0.003 | 58 -> 31 of 200 (/d n/ 37 -> 16 of 80) | |
| X | boy | fresh | 7 | **-0.19 +- 0.28** | Parakeet clean +0.4 +- 0.4 | +0.000 +- 0.002 | 40 -> 31 of 176 (voiceless 18 -> 9 of 56) | ADOPTED |
| X | boy | ARCTIC | 8 | -0.00 +- 0.11 | Moonshine tel +0.6 +- 0.8 | +0.002 +- 0.003 | 44 -> 37 of 200 | |
| X | girl | fresh | 7 | -0.00 +- 0.24 | Whisper clean +0.1 +- 0.4 | -0.001 +- 0.001 | 47 -> 42 of 176 | not adopted |
| X | girl | ARCTIC | 8 | -0.28 +- 0.11 | Whisper clean +0.2 +- 0.1 | +0.000 +- 0.003 | 46 -> 41 of 200 | |
| P40 | boy | fresh | 4 | -0.09 +- 0.09 | Whisper clean +0.1 +- 0.3 | +0.002 +- 0.001 | "a" after /d n/ 5 -> 4 of 32 | not adopted |
| P40 | boy | ARCTIC | 10 | +0.26 +- 0.22 | Whisper tel +0.7 +- 0.4 | +0.008 +- 0.003 | 22 -> 18 of 80 | |
| P40 | girl | fresh | 4 | -0.05 +- 0.06 | Moonshine tel +0.2 +- 0.3 | -0.000 +- 0.001 | 6 -> 8 of 32 | not adopted |
| P40 | girl | ARCTIC | 10 | -0.38 +- 0.20 | Parakeet tel +0.3 +- 0.3 | +0.007 +- 0.005 | 19 -> 19 of 80 | |

X = aPreC 0.55 + aPreVL 0.55; XW = X + aPreDN 0.55; P40 = aPreDN 0.4 in the voice's plan (`knobs/P40bg.json`). No cell is
worse by more than 2 SE in any row. P40 passes the letter of the rule on the fresh set for both, but the gains are under
1 SE, the girl's targeted count got worse, and the boy's ARCTIC row is worse: not adopted.

## 5. Decision per voice

| voice | aPreC 0.55 + aPreVL 0.55 | woman's aPreDN 0.55 | aPreDN 0.4 | aPreClus / aPreVelLead |
|---|---|---|---|---|
| man | NOT confirmed (screen +0.27 +- 0.31) | | | FAILED (screen +0.59) |
| woman | ADOPTED with aPreDN 0.55 (fresh -0.15 +- 0.17, ARCTIC -0.24 +- 0.21) | ADOPTED (in XW) | | FAILED (+0.82, 2 cells) |
| boy | ADOPTED (fresh -0.19 +- 0.28, ARCTIC -0.00 +- 0.11) | | NOT adopted | FAILED (+1.17, 2 cells) |
| girl | NOT adopted (fresh -0.00 +- 0.24; ARCTIC -0.28 +- 0.11) | | NOT adopted | FAILED (+1.28) |

`src/voices.js`: woman `plan.VOWEL_KNOBS` aPreDN, aPreC, aPreVL 0.55; boy `plan.VOWEL_KNOBS` aPreC, aPreVL 0.55. The
adopted renders equal the judged renders (16 kHz FLAC samples equal, `adoptcheck.txt`: woman 11 changed + 2 unchanged
fresh sentences against XW, boy 7 + 1 against X, girl and man 3 each against master: 27 of 27 SAME). Measured after
adoption (`meas/r-A-*.json`): woman /d n/ 100 -> 70, /m ng/ 135 -> 95, /l r/ 110 -> 90, /p t k/ 110 -> 80 ms; boy /m ng/
135 -> 95, /l r/ 120 -> 90, /p t k/ 115 -> 80 (slt 50, 85, 90, 60).

Chart point a6a3cb92 (30 held-out sentences, clean, one run; `tools/wer-history.py`), against 027f627f: woman Parakeet
9.4 -> 9.0, Whisper 12.0 -> 11.5; man unchanged (6.8 / 12.4; his voice did not change). Showcase (both judges fully
right): man 12, woman 9 of 30 (unchanged). https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

Lessons:
1. Classify a word error by the PHONE before it, not the spelling: "make a", "smoke a" are /k/ + "a", and they were half
   of the "voiced" misses of dh2. The voiced class other than /d n/ was not the large fault; /p t k/ before "a" was.
2. The length gap of a consonant before "a" is real only against the engine's general slowness: compare with the same
   speaker's other consonants (x1.13-1.33 here). /d n/ and /p t k/ before "a" are x2.
3. Not every long segment is a fault: the long nasal murmur of "and" is what keeps it "and". Without it the judges heard
   "at" (AN, +0.6 to +1.3). Check what the listener hears in place of the word, then change it.
4. The screen effects of these knobs are small (13-36 of 123 sentences change), so 2-judge screens are noisy (+- 0.2-0.4);
   the targeted counts (by class) gave the more stable signal, and the confirm judged only the changed clips (minutes).

## 6. For the owner

- Girl, aPreC + aPreVL 0.55: fresh set flat (-0.00 +- 0.24), ARCTIC -0.28 +- 0.11, medial "a" missed 47 -> 42 and 46 -> 41.
  ADOPTED on 2026-12-21 by the owner's decision ("yes add the shorter consonant to the girl voice"), not by the four-judge
  rule: `aPreC: 0.55, aPreVL: 0.55` in the girl's `plan.VOWEL_KNOBS` in `src/voices.js`.
- Girl, aPreDN 0.4: ARCTIC -0.38 +- 0.20 but fresh -0.05 +- 0.06 and "a" after /d n/ 6 -> 8: no.

## 7. Clips (64 kb/s MP3, 16 kHz; fresh-set sentences)

| sentence | before | after |
|---|---|---|
| woman 21 "Coax a young calf to drink from a bucket." (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/woman-021-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/woman-021-after.mp3 |
| woman 134 "Pages bound in cloth make a book." (adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/woman-134-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/woman-134-after.mp3 |
| boy 121 "He smoke a big pipe with strong contents." (adopted; Whisper: "He's more public type" -> "He smoke a big pipe") | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/boy-121-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/boy-121-after.mp3 |
| boy 134 (adopted; Whisper "make a burp" -> "make a book") | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/boy-134-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/boy-134-after.mp3 |
| girl 134 (X, not adopted) | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/girl-134-before.mp3 | https://danbri.github.io/glitchcan-minigam/geckopeach/research/avoiced-20261221/clips/girl-134-X-rejected.mp3 |

## 8. Open

- "and a" is still the most-missed pair (screen: 14-19 of 36 per voice, heard "and the"). The N+D of "and" is twice the
  ARCTIC length, but a shorter, less nasal one is heard as "at". Next: keep the murmur and drop the /d/ release (real
  "an' a"), or shorten the D only further for that word.
- The "a" after /p t k/ is 3.5-3.8 st under the vowel before it (ARCTIC about 0): the accent bump falls through the
  closure. A slower fall after an accent before an unstressed function word is a pitch change; not tried.
- "of a" is heard "of the" by both judges in "the shore of a lake" (a language-model prior); "with a" 5-9 of 28. The
  /v dh z/ length is at ARCTIC for the woman and the children: the cue there is not the length.
- The man: no change passed the screen. His /p t k/ before "a" is 120 ms (bdl 60) too; AVL40 was -0.13 +- 0.22 on the
  screen.

## 9. How to run again

    D=geckopeach/research/avoiced-20261221; S=<scratch>/av/runs
    python3 -I $D/scripts/cref-a.py <bdl.parquet> <F>/ref/bdl --n 200 --exclude <dur/bdl/ref.json> geckopeach/research/freshset-20261221/arctic.json
    node geckopeach/tools/errors/vowel-render.mjs <repo> <F>/ref/bdl --annotate                     # then the same for slt
    F=<F> $D/scripts/meas.sh <name> <knobs.json|-> <voice>                                           # render, align, relmeas
    python3 -I $D/scripts/reltable.py r-bdl.json r-<name>-man.json ...                               # table by consonant group
    python3 -I $D/scripts/mergebase.py $S/fresh/MB man=<run> woman=<run> boy=<run> girl=<run>        # master base from earlier runs
    W=1 $D/scripts/run.sh aa AM $D/knobs/M.json man,woman,boy,girl parakeet-tdt,moonshine-base      # the screen base
    $D/scripts/screen.sh <name> <knobs.json> [voices]; $D/scripts/scr-table.sh <name> [voices]       # screen: changed clips only
    $D/scripts/confirm.sh fresh|arctic <name> <knobs.json> <voices>                                  # four judges, changed clips only
    REPO=. python3 -I $D/scripts/acount2.py <base run> <run> --voices woman [--by-word]              # medial "a" by previous phone
    NSENT=150 VOICES=woman python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base run> <run>
    python3 -I $D/scripts/adoptcheck.py <repo> <out> <voice>:<judged run>:<idx,...>
    $D/scripts/save.sh                                                                                # transcripts into runs/
