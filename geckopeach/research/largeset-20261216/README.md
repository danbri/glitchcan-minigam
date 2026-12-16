# Large-set WER check of the 2026-12-16 engine commits

Question: did the engine commits of the night of 2026-12-16 cost intelligibility? On the 30 held-out sentences the
two-judge chart (`geckopeach/wer-history.json`) showed 8c2faeed > 86eff23a: man Parakeet 9.4 > 11.1%, woman Whisper
19.2 > 22.6%. 30 sentences are too few to decide, so this check uses 150 sentences that tuning never used.

## Method

- Sentences: `sentences.json`, 150 IEEE 1969 Harvard sentences (public test material): list 4 and lists 7-20, in list
  order (list and number with each). Not used: lists 1-3 (TRAIN, HELDOUT), list 5 and nine of list 6 (HELDOUT2 in
  `harness/sentences.py`). Note: the docstring there says HELDOUT2 is "lists 4-5"; its sentences are in fact list 5
  and list 6 (one of them changed: "Adding fast leaves us in a tight spot" for list 6's "Adding fast leads to wrong
  sums"). List 4 was not used by any set, so it is here. Text source: the 720-sentence list in the Hugging Face dataset
  `nineninesix/harvard-sentences-tts-benchmark` (its lists 1-3 and 5 match `harness/sentences.py` word for word).
- Engines (each rendered by its own commit in a detached git worktree, `renderText(text, voice, 48000)`, the
  RENDERER of `tools/wer-history.py`, peak 0.7, resampled to 16 kHz): 8c2faeed (fricatives, glides), 86eff23a (voice
  source), cffbff89 (tube losses; same engine files as master before the consonant change), 0c86691e (consonants,
  master after 1481c400). Voices man and woman. Default knobs of each commit.
- Judges (`harness/judges.py`): parakeet-tdt, whisper-small (small.en, beam 5, temperature 0), moonshine-base,
  hubert-large (fp32 CTC, no language model). Conditions: clean and `tel` (`harness/augment.py`, rng = sentence index).
  4 engines x 2 voices x 150 sentences x 2 conditions x 4 judges = 9600 transcripts, all in `hyp-<judge>.json`.
- Statistics: corpus WER (`harness/text.py`: total edits / reference words); paired bootstrap over sentences, 2000
  draws, seed 0, the same draws for every cell; SE = standard deviation of the bootstrap corpus-WER difference.
  The four-judge rule (the geckopeach skill, "Woman voice bar (four-judge rule)"): a change fails if one
  judge-condition cell is worse by more than 2 SE.
- Run: `geckopeach/tools/largeset-eval.py` (render / judge / report). About 2 h on 4 shared cores (Whisper small is
  most of it; at load 8-10 it took about 10 s per sentence).

## Result

Full tables: `results.md` (also `results.json`).

| judge | condition | voice | 8c2faeed | 86eff23a | cffbff89 | 0c86691e |
|---|---|---|---|---|---|---|
| parakeet-tdt | clean | man | 9.7 | 9.7 | 9.1 | 8.2 |
| whisper-small | clean | man | 18.6 | 19.4 | 17.4 | 16.1 |
| moonshine-base | clean | man | 25.8 | 24.9 | 23.2 | 24.7 |
| hubert-large | clean | man | 25.1 | 24.8 | 24.2 | 24.2 |
| parakeet-tdt | tel | man | 13.5 | 13.1 | 12.6 | 12.0 |
| whisper-small | tel | man | 24.1 | 23.8 | 21.7 | 22.4 |
| moonshine-base | tel | man | 30.2 | 31.0 | 30.0 | 29.5 |
| hubert-large | tel | man | 26.5 | 26.8 | 25.0 | 25.6 |
| parakeet-tdt | clean | woman | 12.7 | 13.4 | 12.8 | 13.1 |
| whisper-small | clean | woman | 21.5 | 21.6 | 20.7 | 20.7 |
| moonshine-base | clean | woman | 28.7 | 32.2 | 30.1 | 28.0 |
| hubert-large | clean | woman | 26.5 | 29.3 | 28.3 | 27.6 |
| parakeet-tdt | tel | woman | 19.7 | 18.0 | 17.2 | 18.0 |
| whisper-small | tel | woman | 28.4 | 28.1 | 25.3 | 25.2 |
| moonshine-base | tel | woman | 37.3 | 36.6 | 35.5 | 36.8 |
| hubert-large | tel | woman | 31.9 | 33.6 | 30.7 | 31.5 |

| voice | change | mean diff (8 cells) | worst cell | cells worse > 2 SE | cells better > 2 SE |
|---|---|---|---|---|---|
| man | voice source (86eff23a) | +0.00 | Whisper clean +0.77 +- 0.84 | 0 | 0 |
| man | tube losses (cffbff89) | -1.27 | Parakeet tel -0.43 +- 0.76 | 0 | 3 |
| man | consonants (0c86691e) | -0.08 | Moonshine clean +1.45 +- 1.41 | 0 | 0 |
| man | net 8c2faeed > 0c86691e | -1.34 | Moonshine tel -0.77 +- 1.50 | 0 | 0 |
| woman | voice source (86eff23a) | +0.77 | HuBERT clean +2.82 +- 0.87 (3.2 SE) | 2 | 0 |
| woman | tube losses (cffbff89) | -1.53 | Parakeet clean -0.60 +- 0.69 | 0 | 2 |
| woman | consonants (0c86691e) | +0.03 | HuBERT tel +0.85 +- 0.78 | 0 | 0 |
| woman | net 8c2faeed > 0c86691e | -0.72 | HuBERT clean +1.11 +- 0.85 | 0 | 1 |

- Man, voice source: no cost. The 30-sentence Parakeet rise 9.4 > 11.1% does not come back on 150 sentences
  (9.7 > 9.7%, +0.09 +- 0.66).
- Woman, voice source: a cost, seen by the two judges with the weakest language model, clean only: HuBERT
  +2.82 +- 0.87 and Moonshine +3.50 +- 1.28 points; Parakeet and Whisper within 1 SE; telephone mixed (Parakeet
  -1.71 +- 0.94, HuBERT +1.71 +- 0.88). It fails the four-judge rule. The 30-sentence Whisper rise (19.2 > 22.6%)
  does not come back (21.5 > 21.6%): the cost is in the segments, which an LM judge repairs from context.
- Tube losses: no cost on either voice; better on 5 cells by more than 2 SE (man Whisper clean and tel, HuBERT
  tel; woman HuBERT tel -2.90 +- 0.81, Whisper tel -2.82 +- 1.07). It gives back most of the woman's voice-source cost.
- Consonants: no change beyond 1.1 SE in any cell, both voices.
- Net, 8c2faeed > master 0c86691e: no cell worse by 2 SE; woman HuBERT clean is still +1.11 +- 0.85 over 8c2faeed.
