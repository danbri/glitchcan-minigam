# Geckopeach: speech rate and timing structure (2026-12-21)

Question (handover lead 3): the engine speaks at about 3.5 syllables/s, CMU ARCTIC bdl/slt at 4.5 to 4.8, and the
engine's vowels are about twice as long as bdl's. Where in the timing is the gap, and does a faster or differently
structured timing help the judges (intelligibility first) or UTMOS22?

Data, scripts, transcripts, tables and clips: `geckopeach/research/rate-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/rate-20261221).
Skill: "Speech rate" in `geckopeach/skills/geckopeach/SKILL.md`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md).

Result: **nothing is adopted.** Each step towards the ARCTIC rate made the judges worse or lowered UTMOS22 on 150
sentences, for the man and for the woman. The knobs (`RATE_KNOBS` in `src/planner.js`) stay in the engine, all off.
With the knobs off, all four voices render byte-identical to master.

RESULTS_PLACEHOLDER
