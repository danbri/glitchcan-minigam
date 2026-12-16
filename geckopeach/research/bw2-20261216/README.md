# Bandwidths, part 2 (2026-12-16)

Record: docs/geckopeach-bandwidth-20261216.md, "Bandwidths, part 2". Adopted: `ACOUSTIC.noseViscous` 1.

- `tools/`: `budget.mjs` (closed-form B1-B3, loss shares, Fant 1972 / Hawks-Miller 1995), `eq.mjs` (time domain against
  closed form for ACOUSTIC overrides), `mkvar.sh` (variant copy + retrain), `render16.sh` / `render150.py` (renders to
  16 kHz FLAC), `mos16.py` (UTMOS22 + DNSMOS), `judge16.py` / `judges.sh` (four judges, one at a time), `cmp4.py`
  (four-judge rule), `cmpmos.py`, `mbw.sh` + `dyn.py` (Burg on ARCTIC texts), `nas.py` (nasal murmur Burg), `ltas.py`.
  Paths point at the scratchpad of the session; edit before use.
- `scores/`: UTMOS22 / DNSMOS per clip. Variants: base = master 6865662c; retr = retrained control; S1 sideViscous 1;
  H4 / H6 = sideViscous 1, viscous 0.002, hfVisc 0.004 / 0.006; Hn4 = viscous 0.002, hfVisc 0.004; Ha3 = hfVisc 0.003;
  V2 = viscous 0.002; N05 / N1 / N2 / N3 = noseViscous 0.5 / 1 / 2 / 3; *BG = boy and girl.
- `hyp/`: judge transcripts (base, N1, boy/girl, 150-sentence HuBERT woman). `N1-vs-base*.txt|json`: four-judge tables.
- `burg/`: Burg B1-B3 of renders. `hfvisc-side-nose.patch`: the rejected hfVisc / sideViscous code (with transfer.js).
