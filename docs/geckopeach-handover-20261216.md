**Replaced on 2026-12-24 by https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-handover-20261224.md . Read that file first.**
# Geckopeach: handover, 2026-12-16

This document gives the complete state of the Geckopeach project on 2026-12-16 at about 17:15 UTC. It is for the next
person or session that continues the work. Read it first, then the skill:
https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md

## 1. What Geckopeach is

Geckopeach is a physically modelled text-to-speech and singing engine that runs in real time in the browser. It does
not use samples or a neural audio model. The owner's goal: "physically based quality realtime speech".

- Voice source: Liljencrants-Fant (LF) glottal pulse, with per-voice settings (Rd, open quotient, jitter, shimmer).
- Tract: Kelly-Lochbaum waveguide with power-normalised waves, a nasal branch, piriform sinuses, a larynx tube, lip
  radiation, yielding walls, and boundary-layer (viscous) losses in the oral tract and, since 1a10f377, in the nose.
- Control: articulator dynamics and a gestural planner (src/planner.js). Vowel shapes are trained on Hillenbrand 1995
  formants (data/vowels.json).
- Front end: CMUdict lexicon, letter-to-sound fallback, weak forms of function words (Roach 2009), stress and phrasing.
- Second backend: a Klatt-type formant synthesiser on the same planner ("formant"), plus a "hybrid" backend.
- WebGPU: a differentiable formant search (src/gpu-fit.js). The closed form in src/transfer.js and the WGSL copy in
  gpu-fit.js must stay in step with src/tract-core.js.
- Cost: about 11 to 16 % of one CPU core per voice (check.mjs measures it).
- Voices: man, woman, boy, girl (src/voices.js).

## 2. Live pages

| page | URL |
|---|---|
| Hub (live voice, best sentences, progress chart, links) | https://danbri.github.io/glitchcan-minigam/geckopeach/ |
| Word error rate chart (D3, one point per adopted change) | https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html |
| Listening bench (Geckopeach against CHIMERA, eSpeak NG and others) | https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html |
| Training page (WebGPU vowel fit) | https://danbri.github.io/glitchcan-minigam/geckopeach/train.html |

The hub has sections #prosody, #source, #spectrum and #bandwidth.

## 3. How a change is judged

The owner chose machine judges in place of listening tests (2026-12-15: a person's A/B answers were too slow and too
noisy).

- Recognisers (four, with different designs, so that the work does not fit one recogniser's habits):
  Whisper small.en, Parakeet-TDT 0.6B v2, Moonshine base, HuBERT large.
- Conditions: clean, and telephone band. The harness also has room echo, pink, brown and rain noise, and small tempo
  and pitch changes.
- Naturalness: UTMOS22 (primary) and DNSMOS.
- Sentences: Harvard sentences. 50 for the usual test (20 for tuning, 30 held out), and 150 unused sentences for the
  large-set check (geckopeach/tools/largeset-eval.py).
- **The four-judge rule.** Adopt a change only if the four-judge mean WER improves and no judge-condition cell is worse
  by more than 2 paired-bootstrap SE. For naturalness work, UTMOS22 must also rise by more than 2 SE. Decide per voice.
  Confirm on the 150-sentence set: several 50-sentence effects were noise.
- **Held-out set rotation (2026-12-21).** The 150 large-set sentences (Harvard lists 4, 7-20) decided about 20 adoptions
  on 2026-12-20/21, so they are no longer held out; use them as a screen set only. The new confirm set is Harvard lists
  21-35 (`research/freshset-20261221/sentences.json`, 150, used once), with 100 unused CMU ARCTIC prompts
  (`arctic.json`) as a second check; lists 36-72 are the next rotation. `largeset-eval.py --set fresh|arctic`.
  On the fresh set the total gain of 2026-12-21 holds (four-judge mean -0.69 to -0.80 per voice), but it is about half
  of the sum of the claimed gains; `accentPeakSyl` and G1 gave no WER gain there.
  Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-freshset-20261221.md
- The crest-factor safety check (under 19 dB) rejects candidates that win by distortion. It exists because an early
  tuner found a "reward hack".

Tools: geckopeach/tools/ (check.mjs, largeset-eval.py, wer-history.py, showcase.py, naturalness.py, the error-class
tools in tools/errors) and the harness, geckopeach/harness/ (runs a knob search with no AI in the loop; shards over
machines; Docker file; GitHub Actions template in harness/ci that the owner must copy into .github/workflows/).
Harness guide: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/harness/README.md

## 4. Results so far

Word error rate, %, on the 30 held-out Harvard sentences, clean, one run per point (from
docs/geckopeach-wer-history-20261215.csv). One run is noisier than the paired tests in the records.

| commit | change | man Parakeet | man Whisper | woman Parakeet | woman Whisper |
|---|---|---|---|---|---|
| b3782b98 | first build | 64.1 | 76.9 | 70.1 | 87.6 |
| e1c119ca | tube acoustics | 49.6 | 73.1 | 57.3 | 76.9 |
| 1775e954 | obstruent noise | 20.1 | 32.1 | 32.9 | 41.9 |
| f3923211 | transitions | 20.5 | 26.1 | 24.8 | 26.5 |
| 4cb0e2b3 | vowel timing | 14.1 | 22.2 | 21.8 | 27.8 |
| d284a2ec | affricates | 11.1 | 19.7 | 19.7 | 29.9 |
| ecb614bb | knob search | 9.8 | 19.7 | 17.5 | 17.9 |
| 4b91b2a5 | consonants 2 | 7.7 | 16.2 | 13.2 | 20.9 |
| b1c2e909 | /w/ release | 7.3 | 14.5 | 11.5 | 20.5 |
| 1884bd2f | weak forms | 6.8 | 14.1 | 12.8 | 16.7 |
| aae99bb0 | coda, /l/ | 4.7 | 15.4 | 13.2 | 14.5 |
| 1a10f377 | nose losses | 7.3 | 14.1 | 10.3 | 14.1 |
| 7558f788 | velum in nasal+stop | 7.3 | 13.7 | 10.3 | 14.5 |
| 24d1e5b4 | woman onset effort | 7.3 | 13.7 | 10.7 | 16.2 |
| 02056feb | aspirated VOT before /r l w/ (votCR 1.6) | 7.3 | 14.5 | 10.3 | 16.7 |
| aadaa687 | shorter tense vowels, woman and girl (durTense 0.85) | 7.3 | 14.5 | 9.8 | 17.9 |
| (reference) | eSpeak NG | 5.1 | 12.4 | 5.6 | 16.7 |
| (reference) | CHIMERA | 19.7 | 22.2 | 25.6 | 22.6 |

- The man voice is near eSpeak NG on Parakeet. The woman voice is better than eSpeak NG on Whisper.
- Showcase: man 11 of 30 and woman 10 of 30 sentences are fully right on both judges (6 and 5 at the start of
  2026-12-16). At 02056feb (2026-12-20): man 11 of 30, woman 8 of 30. At aadaa687 (2026-12-20): man 11 of 30, woman 7 of 30. These are single runs on 30 sentences; the
  150-sentence paired test (section 5) is the decision, and it passed for both voices.
- Naturalness, UTMOS22: man about 3.60, woman about 3.53. Kokoro is 4.2; real speech is about 4.35.
- The owner's view (2026-12-15): "comprehensible but computery".

## 5. What was adopted, and what was rejected (records)

All records are in docs/ and geckopeach/research/. Main ones:

| topic | record |
|---|---|
| Research landscape (Pink Trombone, CHIMERA, Voice Workshop, diffTLM, SPARC) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-landscape-20261215.md |
| Engine design | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md |
| Comprehension work and ceiling test | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-comprehension-20261215.md |
| Error classes | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-errors-20261215.md |
| Voice source | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-source-20261216.md |
| Spectrum | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-spectrum-20261216.md |
| Bandwidths and nose losses | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-bandwidth-20261216.md |
| Prosody 2 (measured gaps against CMU ARCTIC) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-prosody2-20261216.md |
| Reference model (more physical, offline teacher) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-reference-model-20261215.md |
| Control model | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-control-model-20261215.md |
| Text-to-control design (language-neutral core, expressive layer later) | https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-text-to-control-20261215.md |

Changes on 2026-12-16 (in order):

- /w/ release (b1c2e909): adopted. "must" for "was" 17 to 0.
- Woman source (d6aa7cb4): woman Rd 1.3, openR 0.5. Adopted on the 150-sentence set.
- Weak forms (c58cfedd, 1884bd2f): adopted. UTMOS22 rose in all four voices. Undo with FRONT_KNOBS.weakForms = 0.
- Coda and /l/ (aae99bb0): adopted. "well" heard as "rail" 9 to 2.
- Prosody 2 (0ceedc19): NOT adopted. Candidate N1 raised UTMOS22 in all voices (man +0.135) but failed the four-judge
  rule on the 150-sentence set. Its knobs are on master with defaults that keep the old renders byte-identical.
- Bandwidths (1a10f377): tube losses that widen B2 and B3 lowered UTMOS22 and were rejected; their code is kept as a
  patch in geckopeach/research/bw2-20261216/. The nose boundary-layer loss (ACOUSTIC.noseViscous 1) was adopted.
- Stop releases, aspirated VOT before /r l w y/ (02056feb, 2026-12-20): `votCR` 1.6 ADOPTED for man and woman in
  `voices.js` `plan.CONS_KNOBS` (global default 0; boy and girl unchanged). 150 sentences, four judges: man mean -0.62,
  UTMOS22 +0.007; woman mean -1.38, UTMOS22 -0.005 (under 1 SE). Release levels at ARCTIC, labRelV and the
  combinations were NOT adopted. Held-out chart point (30 sentences, clean): man Parakeet 7.3 / Whisper 14.5, woman
  10.3 / 16.7 (24d1e5b4: 7.3 / 13.7 and 10.7 / 16.2). Record:
  https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release-20261216.md
- Vowel durations (aadaa687, 2026-12-20): `VOWEL_KNOBS.durTense` 0.85 (stressed tense vowels and diphthongs 15 %
  shorter) ADOPTED for the woman and the girl. 150 sentences, four-judge mean: woman -0.15 +- 0.41, girl -1.17 +- 0.51;
  UTMOS22 flat. It failed for the man and the boy. The candidates K1, K2, K1N, KT and T2 (shorter vowels before /l/, /r/
  and nasals, with or without the time given to the coda, and the combinations) failed for all voices. Held-out chart
  point (30 sentences, clean): man Parakeet 7.3 / Whisper 14.5, woman 9.8 / 17.9 (02056feb: 7.3 / 14.5 and 10.3 / 16.7).
  Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-duration-20261216.md

### 2026-12-20 evening: diagnosis and the lateral channel

- Copy synthesis (847cecdc, docs/geckopeach-copysynth-20261220.md): fitting 15 control offsets every 20 ms to 25
  CMU ARCTIC bdl sentences by log-mel distance makes WER worse (B 21.1 -> full2 28.1 %) while the spectral distance
  falls. Real timing and f0 make this planner worse than its own rules (A 14.5 %). Do not train a control model on
  log-mel copy targets; use an intelligibility loss.
- Free area function (db8b49c9, docs/geckopeach-freearea, -copysynth, -lateral-20261220.md): a free area per section lowers the vowel floor
  only from 5.39 to 5.10 dB; a freer source to 5.00 dB. The shape model is not the main limit; the tube and render
  dynamics are. A lateral side branch lowers the /l/ closed-form floor from 5.19 to 3.43 dB.
- Lateral channel (49e141ee, 927bfa50, docs/geckopeach-lateral-20261220.md): a closed side tube at 0.75 of the tract,
  0.23 long, opened by /l/ (CONS_KNOBS.latArea 0.5). 150 sentences, four judges: man -0.36 +- 0.19 (all 8 cells
  better), woman -0.41 +- 0.22, girl -0.26 +- 0.30 (weak; adopted because it passes the rule as written), boy +0.02
  (not adopted). UTMOS22 flat or up. /l r/ words missed: man 21.4 -> 20.6 %. Remaining wip branch: -lateral.
- Words missed most in every fitted render: short function words ("and", "a", "to", "the").
- Function words (2026-12-21, docs/geckopeach-function-20261221.md): not too short or weak; the fault is vowel quality
  ("in" reduced to the schwa of "and"; "a" and "the" with one vowel). `VOWEL_KNOBS.funcIH` 0.15 ADOPTED for all four
  voices (boy -0.37, girl -0.61): 150 sentences, man -0.50 +- 0.21 (all cells better), woman -0.39 +- 0.18, UTMOS22 -0.001; "in" missed 47 -> 15
  (man). "a" heard as "the" stays open: the "a" changes cost UTMOS22 by 2 SE.
- "a" heard as "the" (2026-12-21, docs/geckopeach-aweak-20261221.md): the phrase-initial part was an ONSET fault (the
  engine's "a" after silence rose in 5 ms, like the release of the near-silent phrase-initial /DH/ of real "the"). A
  25 ms voicing ramp and 40 ms of creak on a phrase-initial "a" (`VOWEL_KNOBS` onsetRamp, onsetCreak, onsetWords 'a')
  ADOPTED for all four voices (7f37b09a): man -0.43 +- 0.18, woman -0.64, boy -0.33, girl -0.51; UTMOS22 flat.

## 6. Work running at handover

| work | branch with saved work | state at 17:20 UTC |
|---|---|---|
| Prosody 3: FINISHED 22:50 UTC. ADOPTED for woman (effortStart 1.4: effort only at the phrase onset; 150 sentences on the coda-d base: mean -0.16, UTMOS22 +0.033) and girl (effort 1.4/-1.4, no final drop: mean -0.33, UTMOS22 +0.044). NOT adopted for man (the F0 part costs Whisper clean 2.2-2.5 points; effort alone fails the mean) or boy. Faster weak vowels (durUnstr, durFunc 0.8) gave no gain. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-prosody3-20261216.md | wip/geckopeach-prosody3 (owner must delete) | a per-voice plan knob overrides the global knob, so a tuner of global VOICE_KNOBS no longer moves woman or girl |
| Voiced stops 2: FINISHED 17:55 UTC, no change adopted. Woman wall 1.0 + gBurst 2 and gBurst 2 failed; man gBurst 0.5 failed; man lVelarGap 0.04 passed on 50 sentences but failed on 150. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-stops2-20261216.md | wip/geckopeach-stops2 (owner must delete) | the remaining voiced-stop errors are mostly coda /d/ (deleted, or heard as N) and /b/ in onset clusters, not /g/ |
| Coda /d/ after a nasal: FINISHED 21:30 UTC, ADOPTED for man (M1, 55526350) and woman (W1, 7558f788): the velum shuts during /b d g/ after a nasal, and the stop release is weaker (x0.3). 150 sentences: man mean -0.07, woman -0.13, UTMOS22 unchanged. Voiced-stop errors (50 sentences, both judges): man 7 -> 4, woman 14 -> 9. Chart point 5551512a. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-coda-d-20261216.md | wip/geckopeach-coda-d (owner must delete) | next: /d/ release 13-27 dB stronger than ARCTIC in every context; /b/ release before /r/ and rounded vowels 2-4 times slower |
| Stop releases against CMU ARCTIC: FINISHED 2026-12-20. ADOPTED `votCR` 1.6 for man and woman (02056feb): 150 sentences man mean -0.62, UTMOS22 +0.007; woman mean -1.38, UTMOS22 -0.005. Chart point 02056feb, 30 held-out sentences, clean (Parakeet / Whisper): man 7.3 / 14.5 (was 7.3 / 13.7), woman 10.3 / 16.7 (was 10.7 / 16.2). Showcase: man 11 of 30, woman 8 of 30. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release-20261216.md | wip/geckopeach-release (work is on master; owner must delete, the proxy refuses branch deletes) | next: `votAbduct` 1 alone; /tr/ VOT still half of bdl's (24 against 51 ms); woman /p b/ releases 9-13 dB under slt |
| Vowel durations against CMU ARCTIC: FINISHED 2026-12-20. ADOPTED `durTense` 0.85 for woman and girl (aadaa687): 150 sentences, four-judge mean woman -0.15 +- 0.41, girl -1.17 +- 0.51, UTMOS22 flat. Not adopted for man or boy. K1, K2, K1N, KT, T2 failed for all voices. Chart point aadaa687, 30 held-out sentences, clean (Parakeet / Whisper): man 7.3 / 14.5, woman 9.8 / 17.9. Showcase: man 11 of 30, woman 7 of 30. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-duration-20261216.md | wip/geckopeach-duration (work is on master; owner must delete) | no duration candidate raised UTMOS22 by more than 2 SE |

If a session ends before these finish, the saved work is on the branches. Continue from them, judge on the
150-sentence set, and apply the four-judge rule.

### GitHub Actions tuning (added 2026-12-20)

The owner installed `.github/workflows/geckopeach-tune.yml` on 2026-12-19 (9741ba4c) and ran the experiment
`geckopeach/harness/examples/continual-man.yaml` (a43a2ad1): man voice, 148 knobs (all of CONS_KNOBS and VOICE_KNOBS),
ES with a group of 4, 6 sentences a batch, 4 judges x 2 conditions, UTMOS22 guard. One dispatch is one generation.

| generation | run | train mean (capped WER) | held-out | result |
|---|---|---|---|---|
| 0 | 50488961379 | 0.240 | 0.158 (start) | 4 of 4 candidates rejected by the crest limit |
| 1 | 50537055644 | 0.198 | 0.158 | not adopted |
| 2 | 50539214263 | 0.228 | 0.192 (+0.034 +- 0.018) | not adopted; UTMOS22 3.392 -> 3.184, blocked by the guard |
| 3 | 50540692340 | - | - | shard 1 stopped: GitHub runner shutdown signal (not a harness fault); merge skipped |

Findings:
- The CI path works end to end: plan, 4 shards, merge, report, artifact chain. The safety and naturalness guards worked.
- The search moved the wrong way. 4 candidates per generation cannot find a direction in 148 dimensions with
  6-sentence batches. Next experiment: `geckopeach/harness/examples/continual-man-ci2.yaml` (7 prosody and source
  knobs, a group of 8, 12-sentence batches; it leaves out the stop and duration knobs that two sessions tune now).
  Local `plan` check: 9 candidates, 1 rejected by the crest limit, 954 jobs a generation.
- Resume needs the same commit (`source-commit` must equal `GITHUB_SHA`). Sessions push to master many times an
  hour, so a resume dispatched on master fails after any push. Dispatch the chain on a fixed ref
  (`gh workflow run ... --ref <branch or tag at the run's commit>`).
- `llm-ci.yml` fails on every push with 0 jobs (an invalid workflow file, last changed 2eceebad). This is not
  Geckopeach work, but it fills the Actions list with red runs.

## 7. Open leads, in order of value

- Physics audit (2026-12-21, docs/geckopeach-physics-20261221.md; knobs OFF, not judged): `GESTURE_KNOBS.relLead` 1 with a new `vot`
  (releases open 16-24 ms late now), then `corBody` 0.4-0.6 (/t d n s z/ have no F2 locus now), then the speech-rate test
  again with both; `CONS_KNOBS.nvLead` 0.04; a 17.2 cm geometry with F4 in the fit.

1. DONE (2026-12-20): the stop releases. `votCR` 1.6 adopted for man and woman (02056feb); release levels set to the ARCTIC values made the judges worse (release record).
2. DONE (2026-12-20): the vowel before /l/. Shorter vowels before /l/, /r/ and nasals failed for all voices; only `durTense` 0.85 was adopted, for woman and girl (duration record).
3. Speech rate: 3.5 syllables/s against 4.6 to 4.9 in real speech; the engine's vowels are twice as long as bdl's.
   A 15 % faster vowel rate alone did not help UTMOS22.
   2026-12-21, tried, NOTHING adopted (knobs `RATE_KNOBS` in planner.js, all off): measured per class with the same
   aligner (man 3.45 / bdl 4.52 syllables/s; the gap is in the stressed vowels, 1.7 x; consonants and pauses near ARCTIC;
   the engine's stress contrast in duration is larger than bdl's). Faster rate, shorter stressed or weak vowels, shorter
   consonants, stronger final lengthening, faster articulators (all or consonant only): on 150 sentences every candidate
   raised the man's four-judge WER (+0.4 to +2.4) or dropped UTMOS22 (woman, boy, girl -0.02 to -0.06). Faster gestures
   recover part of a faster rate's cost. Open: girl `artSpeedC` 1.1 passes the rule on paper (-0.49 +- 0.46, 1 SE; not
   adopted). Next step needs a listening test or the accent timing in syllables (accentFall is
   a fixed 200 ms). Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-rate-20261221.md
   2026-12-21, accent timing in syllables (knobs `accentPeakSyl`, `accentRiseSyl`, `accentFallSyl`, `accentFallShare`,
   off by default): against CMU ARCTIC the fault was the late accent PEAK (engine 0.35 syllables after the stressed
   vowel's onset, bdl/slt 0.05), not the 200 ms fall (in syllables it equals ARCTIC). ADOPTED for the man:
   `accentPeakSyl` 0.25 (150 sentences: mean -0.50 +- 0.37, UTMOS22 +0.039). Also the girl (UTMOS22 +0.035, WER flat -0.05 +- 0.49) and the woman with 0.3 (mean -0.39 +- 0.31, UTMOS22 +0.013); not the boy (0.25: +0.25; 0.3: Whisper clean +1.6, 2 SE).
   Syllable accents take back only a third of the rate cost (+1.92 -> +1.30). Open: the accent height (1-1.7 st over
   ARCTIC), the missing declination and downstep, the large final fall; the owner's listening test of the new man pitch.
   Chart point 3746839c (30 held-out, clean, Parakeet / Whisper): man 6.4 / 12.8, woman 9.4 / 11.5. Showcase: man 11, woman 10 of 30.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-accent-20261221.md
   2026-12-21, accent heights, declination, final fall (pitch record): the largest gap to CMU ARCTIC is the LAST accent
   (2-2.5 st too high in every voice; first accent 0.7-1 st). The existing `nuclear` 0.6 fits last peak, final fall, top
   line and step two thirds of the way. ADOPTED for the girl only, for naturalness (UTMOS22 +0.026 +- 0.005, four-judge
   mean +0.32 +- 0.33, flat). Man, woman, boy: Moonshine worse by 2 SE (also with a TALLER last accent, 1.2); the man's
   UTMOS22 falls with every step towards bdl. Smaller accents, downstep, a higher final low and the new `accentDecl`
   (top line in time, off) lower UTMOS22. Open: a fresh sentence set (the 150 set may favour master by selection), accent
   height by information structure. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-pitch-20261221.md
   2026-12-21, fresh held-out check of the day's adoptions (Harvard lists 21-35 and 100 unused CMU ARCTIC prompts; the
   old 150 had decided about 20 adoptions): the total gain holds (fresh four-judge mean -0.69 to -0.80 per voice, ARCTIC
   -0.68 to -1.99, no cell worse by 2 SE) but is about half the sum of the claimed gains. `funcIH` and the vowel onset
   hold; `accentPeakSyl` is a naturalness change only (man UTMOS22 +0.048), and for the WOMAN it fails (ARCTIC HuBERT
   clean +1.6 +- 0.8, no UTMOS22 gain): the owner is asked whether to remove the woman's `accentPeakSyl` 0.3. G1 shows
   only on ARCTIC; girl `nuclear` holds. Master was not changed.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-freshset-20261221.md
4. Voice source: the remaining bandwidth gap to real speech seems to come from the source (open-phase coupling,
   cycle-to-cycle variation, aspiration), not from tube losses.
   2026-12-21, tried, NOTHING adopted: measured against CMU ARCTIC (the engine's 2-5 kHz band is too periodic, man too lax,
   woman too tense, H1-H2 rises through the phrase where real speech falls), then screened jitter/shimmer, flow-pulsed
   upper-band noise at bdl's level, openR, Rd with stress, man Rd 0.5 on 50 sentences. UTMOS22 fell for every step
   towards the real aperiodicity; noise cost Parakeet tel. Only lead left: man Rd 0.5 for intelligibility (HuBERT clean
   -2.8 +- 1.3, UTMOS22 -0.024 +- 0.006). Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-source2-20261221.md
5. Man voice 3 to 4 kHz tract geometry: kept for a human listening test (now a voice of its own, `man168`: item 10).
6. Learned control (the larger step): fit the engine to real recordings (CMU ARCTIC) or to a neural teacher (Kokoro,
   Apache-2.0) frame by frame with the GPU fit, then train a small text-to-control model. The ceiling test showed:
   with a real speaker's timing and the best mouth shape per sound, WER is 47 % against 4 % for the recording, so rules
   alone will stop before neural quality. diffTLM (tube driven by shapes fitted to real audio) reaches 5.3 % WER, so
   the tube is not the main limit for intelligibility.
   2026-12-20, copy synthesis on 25 bdl sentences (four judges): a frame-by-frame log-mel fit of the controls at bdl's
   timing and f0 gives 17.5 % (B, no fit, 21.1 %; A from text 14.5 %; recording 2.0 %), and stronger fits are worse.
   So with this shape model, tube and source the gap is mostly acoustic, and log-mel copy-synthesis targets are not
   good training data. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-copysynth-20261220.md
7. Function words, "a" heard as "the" (the largest function-word error, 162 of 2752 judgements).
   2026-12-21, DONE for the phrase-initial "a": measured against CMU ARCTIC, the engine's /DH/ is not weak (inside a phrase
   its level matches bdl/slt; the man's has 12-20 dB more 2-8 kHz frication; at a phrase start it is 15-17 dB louder and
   voiced than the near-silent real one). The cue was the onset: the engine's phrase-initial "a" rose in 5 ms, real "a"
   in 10-20 ms. ADOPTED for all four voices (7f37b09a): `VOWEL_KNOBS` onsetRamp 0.025, onsetCreak 0.6, onsetWords 'a'.
   150 sentences, four judges: man -0.43 +- 0.18, woman -0.64 +- 0.22 (all 8 cells better for both), boy -0.33 +- 0.13,
   girl -0.51 +- 0.21; UTMOS22 -0.001 to +0.003; phrase-initial "a" missed man 47 -> 18, woman 57 -> 12, boy 81 -> 31,
   girl 78 -> 23 of 112. Chart point 7f37b09a (30 held-out sentences, clean, one run; wer-history.py), against 3746839c: man Parakeet 6.4 -> 6.8, Whisper 12.8 -> 11.5; woman Parakeet 9.4 -> 9.4, Whisper 11.5 -> 12.0. Showcase (both judges fully right): man 11 -> 12, woman 10 -> 9 of 30. One run on 30 sentences is noisier than the paired 150-sentence test. https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html
   Open: "a" after a voiced sound inside a phrase ("carved a head", "on a swim"; 39-60 of 120 missed, unchanged; creak,
   a voicing dip or a glottal stop there did nothing; the glottal stop cost UTMOS22); aReduce 0.45 did nothing; "at" strong form inconclusive on 11 sentences; the woman's /B/ of "but"
   has no closure dip; Gr (ramp, no creak) has the same effect in the fast check and was not judged on 150.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-aweak-20261221.md
   2026-12-21, /DH/ levels and G1: /DH/ set to the CMU ARCTIC level (phrase-initial near-silent and unvoiced; the man's
   medial 2-8 kHz frication at bdl's level; knobs dhInitVoicing, dhInitGain, dhGain, dhPkDb, off) matched the measures and
   kept UTMOS22, but FAILED the judges: man D1 +0.39 +- 0.24 (phrase-initial "the" missed 7 -> 11), man D2 +0.18 +- 0.19,
   woman D1w +0.51 +- 0.17 (2 cells worse). The judges use the loud voiced /DH/ as the cue for "the". G1 (the soft onset on
   every vowel-initial word after silence, onsetWords '') ADOPTED for man (-0.04 +- 0.10, small) and boy (-0.23 +- 0.16);
   woman and girl lost 2 SE of UTMOS22. Medial "a": a shorter "a" (aMedDur) is deleted instead, a more open one (aMedRed)
   does nothing. Open: the /d n/ release into a medial "a"; the woman/girl/boy medial /DH/ is 6-12 dB weaker than slt's.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-dh-20261221.md
   2026-12-21, dh2: the medial "a" after /d n/ is FIXED in part. The engine's word-final /d n/ before "a" was 100-110 ms
   (CMU ARCTIC 55-60); `VOWEL_KNOBS.aPreDN` 0.55 ADOPTED for man, boy, girl (fresh set: -0.26 +- 0.16, -0.34 +- 0.19,
   -0.17 +- 0.09; "a" after /d n/ missed 15-19 -> 4-6 of 32). Boy also a voiced medial /DH/ (dhMedVoicing 1, dhMedAbduct
   0.2; with aPreDN -0.55 +- 0.33). Woman: not adopted (fresh +0.06 +- 0.14, ARCTIC -0.32 +- 0.19): owner to decide. An
   slt-level approximant /DH/ failed (girl +1.75 on the 50). Open: "a" after other voiced consonants ("on a", "with a").
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-dh2-20261221.md
   2026-12-21, avoiced: the consonant before a medial "a", all classes, against 123 new CMU ARCTIC prompts. /d n/ and /p t k/
   before "a" are x2 the ARCTIC length, /m ng l r/ x1.3-1.6, /v dh z/ near ARCTIC. ADOPTED: woman aPreDN, aPreC, aPreVL 0.55
   (fresh -0.15 +- 0.17; medial "a" missed 54 -> 42 of 176), boy aPreC, aPreVL 0.55 (fresh -0.19 +- 0.28; 40 -> 31). Girl not
   adopted (fresh -0.00, ARCTIC -0.28 +- 0.11: owner to decide); man: no candidate passed the screen; aPreDN 0.4 for boy and
   girl not adopted. FAILED: shorter, less nasal /n/ in "and a" (heard "at the"). Open: "and a" (most-missed pair), the
   low "a" after /p t k/ (-3.5 st). Fresh set: 4 adoptions so far (rotate after about 10).
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-avoiced-20261221.md
   2026-12-21, weaka: "and a": the /d/ of "and" before a medial "a" as a flap (`andDrop` 3) ADOPTED for man, boy, girl
   (aa screen "and a" right 20 -> 25, 19 -> 22, 22 -> 24 of 36; ARCTIC 1 sentence; no "and a" in the fresh set). Woman not
   adopted. The low "a" after an accent (-3.5 st): `aHold` 1 matches ARCTIC and FAILED the screen in all voices.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-weaka-20261221.md

   2026-12-21, later: the girl voice also has aPreC and aPreVL 0.55 (owner's decision: "yes add the shorter consonant to the
   girl voice"; fresh set flat, ARCTIC -0.28 +- 0.11).
8. The larger plan (owner, 2026-12-21: "Larger plan - approved. Keep me posted!"): stop the one-knob steps; measure which
   part of the signal costs quality (replacement test), score with recogniser likelihood, measure all knobs together, and
   audit the physics (first suspect: articulator speed). Branches wip/geckopeach-swap, -loss, -physics; records
   docs/geckopeach-swap-20261221.md, -loss-, -physics- when they land.
   The replacement test is done (nothing in the engine changed): the gap is the spectral envelope under 2.5 kHz, mostly
   within 30 ms of phone boundaries (all of the word errors, 87 % of the naturalness gap); prosody gives 13 %. Real parts
   help naturalness only together (real prosody or loudness alone lowers UTMOS22), so change the sonorants as one group.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md
   The loss and the map of all knobs are done (nothing in the engine changed): one joint step of 359 small knob moves for the
   man gives four-judge WER 18.1 -> 15.1 % (-3.0 +- 0.6) and UTMOS22 +0.146 +- 0.012 on 100 unused sentences (Harvard 36-45, now
   used). The gain is in vowel shapes and consonants; leave out the acoustic part (formants too narrow). Next: the combined
   confirm run (research/combo-20261222), a listening check, then a second round from the new point.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md
   The release, tongue-body and velum repairs of the audit are ADOPTED for the man, with the consonant and vowel durations moved in
   the same step (11 knobs): fresh set -3.38 +- 0.63, ARCTIC -3.20 +- 0.61, UTMOS22 +0.07, all 16 cells better. Repairs and
   timing both give a part of the word gain (shares not known); the repairs give the UTMOS22 gain. Woman, the same setting without vStress, ADOPTED: -5.53 +- 0.78, -3.70 +- 0.75, UTMOS22 +0.10, +0.12.
   Boy (and votCR 1.6), ADOPTED: -7.58 +- 0.84, -5.58 +- 0.94. Girl (the man's
   setting), ADOPTED: -5.93 +- 0.73, -4.60 +- 0.93.
   Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release3-20261221.md
9. For later: shared control ideas with the muscle-driven bodies in lucidleangoose/. See section 14 of
   https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-text-to-control-20261215.md

10. 2026-12-22: START HERE for new work: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-way-forward-20261221.md
   (confirmed and refuted findings, the new rule for changes, next steps). The man voice now has the release and tongue repair and a
   joint step of about 350 values: 16.0 to 9.3 % word errors on 100 unused sentences, four judges. Leads 4 and 6 above are out of date.
   Tract geometry with a correct F4 (16.8 cm, `man168`): built, NOT adopted (old man voice: clean better by 1.1 to 1.5 points,
   telephone worse, two cells over 2 SE; present man voice: no gain in words, UTMOS22 +0.01 and +0.05 on screen sets); it is the voice
   "man, longer throat (test)" on the hub and the bench, for a listening test. Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-geometry-20261221.md

## 8. Limits to expect

From the 2026-12-15 analysis (owner asked "What are the ceilings we should fear hitting?"):

- Measurement limit (now): recognisers score intelligibility only; with 50 sentences the noise is 2 to 4 points.
  Use the 150-sentence set and UTMOS22.
- Prosody limit: rule-based timing and pitch give the "computery" sound.
- Source limit: a fixed LF pulse shape; no fold-tract interaction.
- Tube limit: a 1D tube has no cross modes above about 4 to 5 kHz.
- One-speaker limit: most fits use one male speaker (bdl).
- Real-time limit: far away; the engine uses about 12 to 16 % of one core.

## 9. Rules for the next session

- Read CLAUDE.md. Report in ASD-STE100 Simplified Technical English and give full URLs.
- Commit to master after `git pull --rebase`. Work in progress goes to `wip/<topic>` and is pushed every 20 to 30
  minutes. CPU-costly results go into the repository.
- Lessons go into the skill, not code comments.
- After an adopted engine change: run check.mjs, add the commit to COMMITS in geckopeach/tools/wer-history.py, run
  wer-history.py and showcase.py in a separate worktree, check that the CSV has no lost rows, commit, push, and send
  the owner new samples. Add each commit once only: a duplicate entry writes duplicate rows to the CSV and the JSON.
- The machine has 4 cores. Run one judge process per agent at a time, with `nice`.
- Confirm adoptions on the fresh set (Harvard 21-35, `research/freshset-20261221/`), not on the old 150 (now a screen
  set); rotate to lists 36-72 after about 10 adoptions (skill section "Held-out set rotation").
- Keep the bench page and the hub working on a phone.

## 10. Housekeeping the owner must do

- The proxy refuses branch deletion from the container. These `wip/` branches still exist; their work is on master
  and they can be deleted: wip/geckopeach-bandwidth, -bw2, -coda, -consonants, -fricatives, -largeset, -prosody,
  -prosody2, -source, -spectrum, -w, -weak, -womansource, -release, -duration. Keep wip/geckopeach-prosody3 and wip/geckopeach-stops2
  until their work lands.
- To run the tuner in GitHub Actions, copy geckopeach/harness/ci/geckopeach-tune.yml.template into
  .github/workflows/ (the app cannot add workflow files).
