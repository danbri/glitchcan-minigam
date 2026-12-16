# Voiced stops 2: /g/, "glue", "hogs" (2026-12-16) - work in progress

- meas-base.txt: tools/errors/stops.py measure + bars, CMU ARCTIC bdl/slt (150 sentences) against engine renders of
  the same texts (e0-man, e0-woman). The woman's /b d g/ voice bar (60-400 Hz re vowel) is -1 to +0 dB; slt -9 to -12.
- meas-ww.txt: woman with the voice bar at wall 0.8 and 1.2 (wallGain scaled, woman only). wall 1.0 matches slt.
- gon-*.txt: onset burst bands (research/coda-20261216/gon.py) by next sound; man /g/ 3-8 kHz 10-16 dB over bdl.
