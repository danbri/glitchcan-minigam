# Bandwidth and formant-motion work, 2026-12-16 (WIP notes)

UTMOS22, 30 held-out Harvard sentences, d against the same-day master (paired bootstrap SE). Old base = master
cffbff89 (before the consonant merge); new base B2 = master 0c86691e (consonants merged).

Old base (3.59 man / 3.35 woman):
- man openR 0.4 / 0.5 / 0.6 / 0.75: -0.01 / -0.01 / -0.00 / -0.00. Woman openR 0.1 / 0.35 / 0.5: +0.00 / -0.00 / -0.01.
- subglottal coupling (SOURCE_KNOBS.subglottal 1): woman -0.02, man (no openR) 0.00; man openR 0.5 + sub -0.01, 0.3 + sub
  -0.02; with subSrc 1: man -0.02, woman -0.07.
- v2v coarticulation 0.25 / 0.4 / 0.4 at 0.4 / 0.4 + lips / 0.6: man -0.01 / -0.01 / -0.02 / +0.00 / -; woman -0.00 /
  -0.00 / -0.02 / -0.00.
New base B2 (3.56 / 3.36):
- hfLoss 0.2 / 0.35 (glottal-end shelf at 2 kHz, retrained): man -0.01 / -0.03, woman -0.01 / +0.01.
- wall 1 / 2 (yielding walls, retrained): man -0.03 +- 0.02 / -0.26 +- 0.03, woman +0.06 +- 0.02 / -0.04.
  Wall lowers vowel level re the bypass sources (bursts, lip noise, voice bar): loud-frame level -1.8 / -1.5 dB (W1),
  -3.1 / -2.4 dB (W2), man / woman.

Burg (stressed vowels, 80 ARCTIC sentences; dyn.py): B2 base man 70/116/195, woman 89/139/164; hfLoss 0.2 man
74/116/184, woman 95/141/156 (closed form B2 +4-20 Hz, B3 +0-26 Hz; Burg does not see it). v2v 0.4: F2 speed man
3.10 -> 3.24 Hz/ms, woman 3.18 -> 3.47 (bdl 4.56, slt 6.14); mid-vowel F2 movement AO 38 -> 69 Hz (bdl 76), AA 17 -> 37
(55), UW 32 -> 90 (85), OW 29 -> 85 (62: overshoot).

After the restart (05:36), new base B2:
- wall 0.5 / 0.7: man +0.00 / +0.00, woman +0.05 / +0.06 (+- 0.02). Wall 1 mass 2.5: man +0.02, woman +0.07.
- with the vowel level restored by outGain: wall 1 + outGain 4.1 man -0.02, woman +0.09; wall 0.7 + outGain 3.85 (W07G,
  adopted) man +0.01 +- 0.02, woman +0.08 +- 0.02. Four judges and DNSMOS: final-table.txt, dnsmos-B2-W07G.json.
- W07 (no outGain): four-judge cells all within 2 SE; DNSMOS OVRL woman -0.03 +- 0.01.
