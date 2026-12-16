# Spectrum work, 2026-12-16 (WIP notes)

Vowel-frame LTAS (middle 60% of each vowel, dB re 0-8 kHz), 80 CMU ARCTIC sentences, engine renders of the same texts
(spec-*.txt; tools/spec.py). Man, base: 3.0-3.5 kHz -33.4 dB against bdl -15.3; 3.5-4 kHz -30.2 against -17.2.
Woman: 4-6 kHz 7-9 dB stronger than slt.

Cause, from the closed-form transfer (tools/pk.mjs): every man vowel has a strong resonance at 4.5-4.9 kHz (the
larynx tube, 2.05 cm, quarter wave) and a fixed piriform zero at 4.0 kHz (6 sections, 2.2 cm); the valley between F3
(2.5 kHz) and F4 (3.7-3.9) is 15-20 dB deep. bdl has a broad hump at 3.1-3.5 kHz.

Burg bandwidths, stressed vowels (tools/dyn.py): bdl B1-3 71/150/231, engine man 62/105/188; slt 116/196/292, woman
82/133/163. Log-bandwidth SD over a vowel: real 0.29-0.35 (B2, B3), engine 0.16-0.18.

UTMOS22 screens (30 held-out, d vs base; table.txt): larynx 0.15/0.17 man -0.01, woman +0.02/+0.01; piriform
sideLen 0.115 -0.02/-0.09; both -0.04/-0.04; flat loss 0.997 +0.00/+0.04, 0.996 -0.09/+0.00.

WORLD envelope diagnostics (tools/wdiag.py, 20 clips, UTMOS22 after WORLD resynthesis: real bdl 3.72, slt 3.89, engine
man 3.10, woman 2.70): frequency smoothing of the envelope (wider bandwidths) lowers every voice (real -0.25/-0.14,
engine -0.21/-0.06); peak sharpening +0.04/+0.09 real, -0.03/-0.04 engine; time smoothing or time sharpening lowers
every voice. No envelope-only edit raises the engine.

Section-dependent boundary-layer loss (ACOUSTIC.viscous, alpha = viscous / r; off by default; time domain equals the
closed form, tools/eq.mjs spread 0.0000 dB): UTMOS22 man / woman: 0.0011 +0.05/+0.08; 0.003 +0.00/+0.10;
0.003 with flat loss 0.9985 +0.06/+0.12; 0.006 -0.22/-0.01.
More screens (UTMOS22 man / woman): viscous 0.002 + loss 0.9985 +0.08/+0.11; 0.0015 + 0.999 +0.06/+0.06;
0.003 + 0.999 (V30h) +0.09/+0.13; 0.0025 + 0.999 +0.10/+0.11; 0.003 + 0.9995 +0.10/+0.12; 0.004 + 0.999 +0.06/+0.13;
0.004 + 0.9985 +0.01/+0.11. Candidate V30h: check.mjs passes (crest 13.1/14.1 dB, 8.9% of a core). Burg B1-3 man
70/115/191 (base 62/105/188, bdl 71/150/231), woman 89/139/164 (base 82/133/163, slt 116/196/292).
WGSL copy (gpu-fit.js gsec) added; not yet run on Dawn.
