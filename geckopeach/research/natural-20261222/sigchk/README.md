# Check of two results: the HuBERT goal (`../signal/`) and the seeds of the valve (`seeds`) (started 2026-12-24, 05:49 UTC)

Branch `wip/geckopeach-signal-check`. The task is to refute the two results, if possible. No person has listened. `ear` x 100: 0 = real speech, lower is better (`gate/score.py`, the reference without `bdl`). +- 1 SE.

## Answer (08:19 UTC, 24 December) [measured if not marked; no person has listened]

| claim | verdict | numbers on 20 new texts, four renders |
|---|---|---|
| HuBERT in the loss lowers `ear` | **confirmed for the clean wave** | -9.5 +- 1.2, two seeds (-9.4, -9.7), 20 of 20 texts |
| all judges agree, the gain is general | **refuted** | behind a phone loudspeaker -2.6 +- 1.6, in a room -0.3 +- 1.4, both +7.7 +- 1.4 (two seeds agree). UTMOS22 turns round (+7 to +38); WavLM and DNSMOS P.808 stay better |
| the control was equal | confirmed | the control with the spectral loss times 1.6: 0.0 +- 0.4 |
| not a filter, not the breath | confirmed | mean spectra equal within 0.9 dB; 32 with the breath of the control (28, control 38) |
| the valve is better in each seed | **confirmed** | -4.5 +- 1.2, four seeds (-3.3, -4.1, -6.0, -4.5); also behind the loudspeaker -5.9 +- 1.1, room -2.6 +- 0.8, both -2.8 +- 1.2 (one pair) |
| `k8` and `v3` are equal | confirmed | -1.0 +- 0.7 |

**Safe as the next base: `k8`** (its live form `J1` is on the page; `v3` is equal). **`h1` is the best network on clean sound, but by the rules of this check it is NOT safe as a base**, because its gain does not stay behind a loudspeaker or in a room. The judge that causes this (UTMOS22) is weak for such sound, so a person must decide.
Nothing was found in the sound over 8 kHz, in the pauses, in the peaks, or in the test texts and training lists. No rule of the two records was changed after its result without a note.

## 1. Rules (written 05:51 UTC, before any sound of the new texts)

**Texts S**: `texts-s.json`, 20 everyday sentences, written for this check. No text is in the training or in the sets N, C, D, M, M2, V + M; no four words in a row are equal (`leak.py`). `join/texts-e.json` is not opened.
**Page code**: master 2dec178a6 (the live page of today, timing `p3`) for ALL networks, 8 bits, renders with seeds 0 to 3, the mean of the four.
**Networks**: `h0 h1` (HuBERT) and `a0 a1` (their control); `k8 v1 v2 v3` (valve) and `d0 d1 c2 d3` (strict control); `y574`; `live` = `J1`, the man 2 of the page of today.
SE as in `../signal/stats.py` (texts and seeds).

| # | question | confirmed if |
|---|---|---|
| S1 | HuBERT in the loss is better | `h` minus `a`: `ear` under -2 SE, both seeds negative, and words wrong (two recognisers, render 0) not over +1 point |
| S2 | the gain is also there for judges that are not relatives of HuBERT | DNSMOS overall higher by more than 2 SE; and the distance in the encoder of Whisper (`whisnear.py`: nearest real frame, as near6) lower by more than 2 SE, if this measure has the known order (recording < `y574` < old live man, < eSpeak NG or WORLD < old live man) on T20 |
| S3 | the gain is not a trick of the wave | after (a) a random all-pass filter (phase only), (b) MP3 at 48 kbit/s and (c) noise at 35 dB, `h1` minus `a1` keeps half or more of its gain in `ear` |
| S4 | the gain is not only another tone colour | one fixed filter for each voice, so that both have the same mean spectrum in speech (`h1` gets that of `a1` and the opposite): `h1` keeps half or more of the gain, and `a1` with the spectrum of `h1` gets less than half. If not: the gain is a filter. That is not an error of the training, but then the simple filter must be tried first |
| S5 | the valve is better in each seed | valve minus strict control: `ear` under -2 SE and three or four of four seeds negative |
| S6 | against the page | `h1` minus `live`, `h1` minus `y574`, `v3` minus `y574`, `v3` minus `k8`: over 2 paired SE. Five or more comparisons are made here, so a result between 2 and 2.9 SE is "weak" |

**Faults that the judges do not hear** (they hear 70 to 7200 Hz; the page plays 48 kHz). A network is NOT safe as a base if one of these holds, against `live` and `y574` together (the worse of the two), 80 renders each:
1. peak after the gain of the page over 0.99, or a value that is not finite;
2. level over 8 kHz (8-11, 11-16, 16-23 kHz), against 0.2 to 4 kHz: more than 3 dB higher in vowels or in the whole text;
3. sound in pauses and before the first phone: more than 3 dB higher;
4. clicks (short peaks over 3 kHz that are far over their neighbours, away from stops) and level steps over 6 dB in vowels: more than 1.5 times as many;
5. a fixed tone (a line in the spectrum that does not follow the pitch): more than 3 dB higher over its neighbours;
6. `score2.py` says FAIL where `live` does not.
A direct measure that leaves the value of the man by more than the control does is reported.

**One more control (S7).** With HuBERT the sum of the gradients is larger, but the two costs that hold the outputs (smooth, small raw values) keep their weight. So they are weaker in `h` than in `a`. `a0x` = `a0` with the spectral loss times 1.6 (the size of the two gradients together: 10.1 and 10.1 with cosine 0.3), seed 0, all else equal. If `a0x` has more than a quarter of the gain of `h0`, the control of the record was not equal.

**Safe as the next base**: S1, S2 (DNSMOS), S3 confirmed, no fault of the list. Between two safe networks the lower `ear` on texts S, if the difference is over 2 paired SE; else the one with fewer changes.
Forecast [inferred]: S1 -8 +- 2, S5 -4 +- 2; the risk is in the sound over 8 kHz and in the breath.

**Added 06:08 UTC, before any score of `ear`:**
- S8, other speeds and pitches: rate 0.75 and 1.35, pitch 0.85 and 1.2 (texts S, one render). `h1` minus `live` must be negative in each of the four. If not, `h1` is good only at the middle setting.
- S2 also for the valve: DNSMOS of all eight networks of S5. No rule before; reported.
- The tone measure of fault 5 found only the pitch (128 Hz), because the texts are short. It now looks only over 1 kHz.
- Clicks by the letter of fault 4: `h1` has 3 in 211 s, `live` and `y574` 0. I looked at the three waves: they are normal voice pulses at the end of a sentence, 34 dB under the voice, 15.1 to 15.6 dB over their neighbours (limit 15). With a limit of 12 dB: `h1` 28, `live` 12, `y574` 43, `a1` 41; with 10 dB: 72, 154, 193, 308. So I do not count this as a fault. This is a change after the result.

## 2. Texts S (06:29 UTC) [measured, n = 20 texts, four renders each, paired; all rows in `result.txt`]

| | each seed | near6 | near9 | fault7 | utmos | **ear** |
|---|---|---|---|---|---|---|
| **S1**: `h` minus `a` | -9.4, -9.7 | -5.5 | -3.8 | -11.6 | -17.2 | **-9.5 +- 1.2** (20 of 20 lower) |
| **S5**: valve minus strict control | -3.3, -4.1, -6.0, -4.5 | -0.1 | -0.8 | -8.4 | -8.6 | **-4.5 +- 1.2** (16 of 20) |
| S6: `h1` minus `live` | | -5.4 | -3.5 | -11.8 | -11.3 | **-8.0 +- 1.3** (20 of 20) |
| `h1` minus `y574` | | -7.4 | -4.4 | -31.5 | -28.1 | **-17.9 +- 1.6** (20 of 20) |
| `v3` minus `y574` | | -2.3 | -1.1 | -18.6 | -12.5 | **-8.6 +- 1.6** (18 of 20) |
| `v3` minus `k8` | | -0.4 | -0.5 | -0.8 | -2.2 | -1.0 +- 0.7 (not over 2 SE) |

Values: `h1` 27.6, `h0` 28.5, `live` 35.5, `k8 v1 v2 v3` 36.8 to 37.8, `a0 a1` 38.0 and 37.2, strict controls 41.1 to 42.8, `y574` 45.4.

Listen (three first texts of S, no selection; each time `y574`, the voice of the page of today, `h1`; same loudness): `y574-live-h1.mp3`.

## 3. Words, direct measures, Whisper (07:02 UTC) [measured, texts S]

- **Words wrong of 191** (two recognisers, render 0): `y574` 1.0 %, `live` 1.0, `h0` and `h1` 0.5, `a0` and `a1` 0.8, `k8` 1.0, `v3` 0.8, `d3` 0.5 %. No difference. So **S1 is confirmed**.
- **`score2.py`**: PASS for `live h0 h1 a0 a1 k8 v3`, NOT SURE for `d3`, FAIL for `y574` (fault7).
- **S2, Whisper half: NOT SHOWN.** `h` minus `a` -0.042 +- 0.033 (1.3 SE; 14 of 20 lower). On T20 the measure has the known order (recording 16.16, WORLD 16.23, `y574` 16.28, old live man 16.48, planner 16.86), but recording minus `y574` is only -0.12 +- 0.07 (1.7 SE). So it is too weak to see a step of this size. It says neither yes nor no.
- **S4: the mean spectra of `h1` and `a1` in speech are the same** within 0.9 dB from 125 to 7000 Hz. So the gain cannot be a filter (the score follows in section 4).

## 4. Is it a trick of the wave? (07:02 UTC, first test) [measured, texts S, n = 20, render 0, `tricks.py`, `tricks.json`]

| `ear` (near6, near9, fault7, utmos) | `a1` | `h1` | gain |
|---|---|---|---|
| not changed | 38 (36 61 24 30) | 28 (30 56 15 13) | -10 |
| MP3, 48 kbit/s | 42 (36 61 36 36) | 32 (30 56 25 17) | -10 |
| noise at 35 dB | 50 (39 63 35 63) | 43 (33 58 28 52) | -7 |
| each with the mean spectrum of the other | 37 | 29 | -8 |
| random all-pass (delay SD 4 ms, changes each 40 Hz) | 130 (32 63 41 **382**) | 146 (27 60 34 **463**) | **+16** |

- MP3, noise and spectrum: the gain stays. **S4 confirmed: it is not a tone colour.**
- **The all-pass turns the result round, but only in UTMOS22; the three WavLM parts keep the gain.** This all-pass is much too strong: both voices get a UTMOS22 far worse than our old live voices, so it is an echo that a person hears, not a hidden change. By the letter S3 (a) FAILED. The test needs a proof that a recording survives it.
- **New test, rule before the result:** all-pass with a smooth delay (one random value for each 500 Hz), SD 0.5 and 1 ms, three filters each, also on 20 recordings (T20, `bdl`). A filter size counts only if the recording changes by less than 10 points. S3 (a) is confirmed if `h1` minus `a1` keeps half or more of the gain in each size that counts. If no size counts: not decided.

### Result of the smooth all-pass (07:21 UTC) [measured, n = 20, three filters each, `allpass.txt`]

| delay SD | the recording changes by | `a1` changes | `h1` changes | `h1` minus `a1` | its three WavLM parts | its UTMOS22 part |
|---|---|---|---|---|---|---|
| 0 | | | | -9.6 | -5, -4, -9 | -17 |
| 0.5 ms | +2.8 | +1.3 | +3.4 | **-7.5 +- 1.4** | -6.3, -4.3, -9.0 | -10.4 +- 3.7 |
| 1 ms | +9.0 | +8.3 | **+15.1** | **-2.8 +- 1.4** | -5.1, -3.9, -8.6 | **+6.2 +- 3.9** |

- Both sizes count by the rule (recording under +10). At 1 ms less than half of the gain stays. **So S3 (a) is NOT CONFIRMED.**
- What it means: the gain in the three WavLM parts does not hang on the phase. **The gain in UTMOS22 does.** The record of `../signal/` names UTMOS22 as the part that is less related to HuBERT and that gains most; this part is the least stable one. HuBERT and UTMOS22 (wav2vec 2.0) both read the wave with the same kind of first layers, so they can share this weakness [inferred].
- It is not proof of a trick: such a filter also hurts recordings, and a wave with the correct form of the pulses has more to lose [inferred].

**Added test, rule before the result: what a listener's device does.** (1) Loudspeaker of a phone: high-pass 400 Hz (4th order), resonances of +5 dB at 1 and 3.2 kHz. (2) A small room: reverberation time 0.3 s, direct sound 6 dB over the reverberation. (3) Both. `h1` minus `live` and minus `a1`, `ear` and DNSMOS P.808 (a spectrum judge, no phase).
If `h1` keeps half or more of the gain in `ear` in (1), (2) and (3), then the weakness has no practical effect, and `h1` is safe with this note. If not, `h1` is not safe as a base.

### Result of the device test (07:35 UTC) [measured, n = 20, `device.txt`, `device.json`]

| `ear` | recording | `live` | `a1` | `h1` | `h1` minus `a1` | three WavLM parts | UTMOS22 part | DNSMOS P.808 |
|---|---|---|---|---|---|---|---|---|
| not changed | -1 | 37 | 38 | 28 | -9.5 +- 1.4 | -6, -4, -10 | -18 +- 4 | +0.09 +- 0.02 |
| loudspeaker of a phone | 26 | 58 | 57 | 55 | -2.4 +- 1.7 | -7, -4, -10 | **+11 +- 5** | +0.07 +- 0.02 |
| small room | 54 | 79 | 79 | 78 | -0.7 +- 1.6 | -4, -3, -3 | **+6 +- 6** | +0.09 +- 0.03 |
| both | 91 | 114 | 113 | 121 | **+7.7 +- 1.6** | -4, -2, -2 | **+38 +- 6** | +0.04 +- 0.03 |

- **By the rule `h1` is NOT safe as a base:** in none of the three cases half of the gain in `ear` stays.
- Only UTMOS22 turns round. The three WavLM parts and DNSMOS still say "better" (smaller in a room). UTMOS22 was trained on clean studio sound and also punishes the recording here, so its absolute values are not to be used; but it punishes `h1` more than `a1` and `live` in each of the five changes with a phase or a room.
- So the claim "all four parts agree" is true only for the clean wave. No person has listened, so it is not known which judge is right.

**Is it the added breath? Rule (07:36 UTC, before the result):** `h1` with the breath of `a1` (tracks asp, hf, n0 to n4 and the breath filter; `say-mix.mjs`), the same three devices. If it keeps half or more of the gain of `h1` in each device where `h1` lost it, the breath is the cause and the repair is known (hold the breath to the man in the next training). If not: the cause is not found.

**Result (07:41 UTC): NOT the breath.** `h1` with the breath of `a1`: loudspeaker 55 (`h1` 55, `a1` 57), room 79 (78, 79), both 122 (121, 113). On the clean wave it keeps the gain (32; `h1` 28, `a1` 38). So the weakness is in the regular part of the voice (pulse and tube). The cause is not found.

**The same test for the valve (07:41 UTC, rule before the result):** `v3` minus `d3` and `v3` minus `y574` behind the three devices. The valve gain is in fault7 and UTMOS22 only, so it can have the same weakness. It is "stable" if `v3` is not worse than `d3` by more than 2 SE in any device.

**Result (07:56 UTC) [measured, n = 20, render 0, `device2.txt`]:**

| `ear`, paired | clean | loudspeaker | room | both |
|---|---|---|---|---|
| **HuBERT: `h` minus `a`, two seeds** | -9.8 +- 1.2 | -2.6 +- 1.6 (-2.8, -2.4) | -0.3 +- 1.4 (+0.2, -0.7) | **+7.7 +- 1.4** (+7.8, +7.7) |
| its UTMOS22 part, each seed | -16, -18 | +13, +11 | +8, +6 | +37, +38 |
| **valve: `v3` minus `d3`** | -4.8 +- 1.2 | -5.9 +- 1.1 | -2.6 +- 0.8 | -2.8 +- 1.2 |
| `v3` minus `y574` | -9.5 | -9.2 +- 1.8 | -7.3 +- 1.9 | -6.5 +- 2.1 |
| `h1` minus `y574` | -18.1 | -11.7 +- 1.7 | -7.2 +- 2.2 | +1.7 +- 3.0 |
| `h1` minus `live` | -8.2 | -3.7 +- 2.1 | -0.8 +- 1.5 | +6.9 +- 1.7 |

- **The valve is stable. The HuBERT gain is not**, and both seeds show the same.
- Which part does it (`part.py`, UTMOS22 only): `h1` minus `a1` is -18 clean, -13 with a high-pass at 200 Hz, **+3 at 400 Hz** (-6 with zero phase), -17 and -16 with the resonances alone, -12 with a low-pass at 4 kHz. So a large part of the UTMOS22 gain is in the lowest harmonics (under 400 Hz) and their phase. A small loudspeaker does not play them.
- Limit of this test: UTMOS22 is not made for such sound (the recording also goes from -33 to +50 with the high-pass at 400 Hz). It is a warning and not a proof that a person hears `h1` as worse on a phone.

## 5. The other checks

**S2, DNSMOS** [texts S, two renders]: `h` minus `a`: overall +0.054 +- 0.016 (17 of 20), P.808 +0.065 +- 0.024. **Confirmed**, but small, and against the voice of the page overall is not proven (+0.023 +- 0.018; P.808 +0.072 +- 0.023).
Valve minus strict control: overall -0.014 +- 0.016 (no difference), P.808 +0.076 +- 0.018.

**S7, the control (08:19 UTC):** `a0x` minus `a0` = 0.0 +- 0.4; `h0` minus `a0x` = -9.4 +- 1.3. One seed. The control of the record was fair.

**S8, speeds and pitches: confirmed** (`rate-pitch.txt`, one render, `h1` minus `live`): rate 0.75 -8.2 +- 1.4, rate 1.35 -5.8 +- 1.7, pitch 0.85 -8.9 +- 1.1, pitch 1.2 -12.2 +- 1.4.

**Faults that the judges do not hear** (`unheard.txt`, 80 renders each): none in `h0 h1 k8 v3` against the page.

| | peak after the gain | vowels 8-11, 11-16, 16-23 kHz re 0.2-4 kHz, dB | pauses, dB | level steps for each second of vowel |
|---|---|---|---|---|
| `live` / `y574` | 0.87 / 0.73 | -51, -58, -61 / -49, -56, -59 | -50 / -47 | 0.43 / 0.69 |
| `h1` / `a1` | 0.75 / 0.72 | -54, -60, -59 / -51, -58, -60 | -47 / -48 | 0.24 / 0.36 |
| `k8` / `v3` | 0.72 / 0.72 | -51, -58, -60 / -51, -57, -60 | -48 / -48 | 0.32 / 0.36 |

**Files read** [measured]:
- All tables of `ear` in the two records come out again from their score files with `stats.py`. The weights in `nets/` are the trained files (same checksums).
- Training of `h` and `a`: 574 recordings, last `b0140`; none of V or T20. The spreads for the HuBERT distance come from the training list. HuBERT did not train on ARCTIC.
- Rules in git: no rule text was removed after a result. Two notes: (a) `signal` dropped one step of its cheap test after the result (written there; with the first form no layer passed 95 %, so the letter of the rule said stop); it does not touch the main rule D1. (b) `seeds` changed its strict control two times after it saw the training logs, but before any score (commits 23:36, 00:56, 01:38; first score 02:28).
- `h1` had one step with a value that was not finite (skipped by the trainer). No effect found.
- `signal` says that UTMOS22 gains most "so the gain is not only that of the WavLM family". Section 4 shows that this part is the least stable one.

## 6. Limits

No person has listened. Device test: one loudspeaker filter and one room, both made by me, one render, 20 texts; valve with one pair there. UTMOS22 is not made for such sound. The first all-pass of S3 was too strong. The Whisper distance is too weak to say something.

## 7. What must come next

1. **The owner listens on the phone's own loudspeaker and with headphones**: `y574-live-h1.mp3`. If `h1` is better on both, the warning of UTMOS22 is wrong and `h1` can be the base.
2. If not, or with no answer: train from `k8` or `J1` with the same HuBERT loss, but the speech model hears both sounds (ours and the recording) through the same random device in each step: high-pass 100 to 500 Hz, a random smooth filter, a random room. Test clean and with `device.py`.
3. Add `device.py` to the check of each new network.
