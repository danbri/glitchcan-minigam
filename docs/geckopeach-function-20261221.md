# Geckopeach: function words (2026-12-21)

Question: in every render, the words that the four judges miss most often are short function words ("and", "a", "to",
"the", "of", "in", "is"). Why, and does a planner or front-end change make them clearer?

Data, scripts, transcripts and clips: `geckopeach/research/function-20261221/`
(https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/function-20261221).
Skill: "Function words" in `geckopeach/skills/geckopeach/SKILL.md`.

RESULTS: see sections 4 to 6 (filled in as the work ran).

## 1. Method

- Errors: the four-judge transcripts of master (lateral-20261220 `runs150/C3-man`, `C3-woman`; a fresh render of master
  gave the same UTMOS22 per clip, maximum difference 0.0 on 8 sentences per voice) on the 150 large-set Harvard sentences
  (`research/largeset-20261216/sentences.json`), Whisper small.en, Parakeet-TDT 0.6B v2, Moonshine base, HuBERT large,
  clean and telephone band. `scripts/fwerr.py`: a word-level Levenshtein alignment of the normalised reference and
  hypothesis; per function word, the count of deletions and substitutions (and by what), the words the judges insert,
  and how often the next word is also wrong ("+next").
- Acoustics: the 150 CMU ARCTIC sentences of the duration work (bdl for the man, slt for the woman; all words in our
  lexicon; PocketSphinx forced alignment with OUR phones, `research/duration-20261216`). The engine renders the same
  phrased texts (`duration-20261216/scripts/dur-plan.mjs --wav`, 48 kHz) and the SAME aligner places its phones
  (`align.py`). `scripts/fwmeas.py` measures each function-word token on both sides: word, vowel and consonant
  duration; vowel level re the median stressed content-word vowel of the sentence; F1/F2 at the vowel middle (Praat
  Burg, 5000 Hz man, 5500 Hz woman); the 2-8 kHz burst level at each stop release re the same vowel level; and the
  word's share of the time of the word pair it starts (word + next word). `scripts/fwtable.py` gives the medians.
- Screen: the 50 Harvard sentences of `harness/sentences.py`, Parakeet + Whisper, clean + telephone, UTMOS22
  (`scripts/run.sh 50`). Confirmation: the 150 large-set sentences, four judges, UTMOS22 (`scripts/run.sh 150`),
  four-judge rule with paired-bootstrap SE (`research/prosody3-20261216/scripts/cmp5.py`).
