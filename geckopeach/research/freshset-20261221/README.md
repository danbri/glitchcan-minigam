# Fresh held-out sets and the check of the 2026-12-21 adoptions

Record: docs/geckopeach-freshset-20261221.md
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-freshset-20261221.md). Skill section:
"Held-out set rotation" in https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

| file | what it is |
|---|---|
| sentences.json | the fresh confirm set: Harvard lists 21-35, 150 sentences (list, n, text) |
| arctic.json | 100 CMU ARCTIC prompts (id, text) that no earlier work used |
| scripts/make-sets.py | builds both sets and checks that no sentence occurs in the repository (or the scratchpad) |
| scripts/knobs.mjs, knobs/*.json | leave-one-out knob files: F funcIH, P accentPeakSyl, O vowel onset, G G1, N girl nuclear; M = master; ID = control |
| scripts/run.sh | render a set with knobs (RR = another commit's worktree), 16 kHz FLAC, UTMOS22 |
| scripts/lane.sh | the four judges in turn on run dirs |
| scripts/compare.sh, summary.py, tables.py | four-judge rule (prosody3 cmp5.py) per comparison; summary-*.md/json; tables.md |
| scripts/firstword.py, firstword-fresh.txt | first-word misses for sentences that start with "a" (or a vowel) |
| scripts/save.sh | copies transcripts, manifests, knobs, UTMOS22 from the scratch runs into runs/ |
| runs/<set>/<name>/ | hyp-<judge>.json ({voice: {clean, tel: [150 or 100]}}), mos.json (UTMOS22 per clip), manifest, knobs |
| cmp/<set>-<name>.txt/.json | the cells of each comparison |

Base B = 1350af8e (rendered from a detached worktree), master M = 07f5adfa. Audio stays in the scratchpad.
