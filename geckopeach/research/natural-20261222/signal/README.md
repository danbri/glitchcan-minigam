# A training goal that hears speech as a whole (started 2026-12-23, 20:18 UTC)

Branch `wip/geckopeach-signal`. Start: `k8` of `../r3net/`. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20 held-out sentences. +- 1 SE. No person has listened.
Idea: in the training our voice says the same recorded sentence with the same pulse times. So the inner layers of an open speech model can be compared frame by frame: our sound against the recording. The gradient goes through the speech model into the wave, then through the engine into the network.

## 1. The speech model and the judges (written 20:21 UTC, before any result)

Model in the loss: **HuBERT base** (`facebook/hubert-base-ls960`, Apache-2.0, 95 million values, 7 convolutions + 12 transformer layers). `hubert.py` = our WavLM code without the relative positions; against the ONNX export: largest difference 0.000006 (rms 0.40) [measured].

| | training speech | task | form | what it shares with HuBERT |
|---|---|---|---|---|
| HuBERT base (loss) | LibriSpeech, 960 h | guess the cluster of hidden parts | 7 conv + 12 layers | |
| WavLM base+ (near6, near9, fault7) | 94,000 h (LibriSpeech is in it) | the same kind, plus mixed speakers and noise | the same + relative positions | **much: the same form, the same kind of task, a part of the speech; its targets come from the HuBERT method** |
| UTMOS22 | wav2vec 2.0 base (LibriSpeech, 960 h), then human scores of synthetic speech | other task (contrast), then opinion | the same 7 conv + 12 layers | form and first speech; not the scores |
| DNSMOS (used here as a more distant judge) | human scores of noisy real speech | opinion | small CNN on spectra | nothing known |
| Whisper, Parakeet (words) | other | recognition | other | nothing or little |

So a gain in near6, near9 and fault7 alone is NOT an independent proof. UTMOS22 is partly independent. DNSMOS, the direct measures (`score2.py`), the words and the plain spectral loss are the independent checks. All are reported apart.

## 2. Cheap test before a training: rule (written 20:21 UTC, before any result)

Material, all on V at the recorded times (`material.py`): the recording; WORLD copy; damage of known size in steps (noise 40/25/15 dB; spectrum smoothed over frequency; spectrum smoothed over time 40/80/160 ms; ring modulator 0.2/0.5/1); steady pitch; our networks n400, s192, x400, y574, w574, k2, k4, k6, k8, k9, k12;
and `fit-src`, `fit-mouth`: `w574` with its source or its mouth fitted to the sentence (`../ctrl/half.py`). The last two are the important ones: on other sentences the spectral loss went DOWN by 1.2 dB and the judge said +17 to +23 (worse).

Distance: each layer is divided by its spread on recordings of the training list; then the mean over the frames of the root mean square over the values. The present spectral loss is computed on the same files.

- **L1 (known order).** Share of the steps of damage that a layer puts in the correct order, by sentence. A layer must have 95 % or more.
- **L2 (our sounds).** All pairs of our own sounds (the eleven networks and the two fits) of the same sentence with a difference in `ear` over 10: share of pairs in the same order as `ear`. The same number for UTMOS22 alone, because `ear` holds WavLM parts.
- **L3 (the trap).** Is `fit-src` and `fit-mouth` farther from the recording than `w574`? The judge says yes, the spectral loss says no.
- **Decision.** GO if one layer or group of layers passes L1 and is better than the present spectral loss in L2 by more than 2 SE over the sentences, for `ear` AND for UTMOS22 alone. If more than one passes, take the best L2 for UTMOS22; between layers that differ by under 1 SE take the cheapest. If nothing passes: this idea stops.
