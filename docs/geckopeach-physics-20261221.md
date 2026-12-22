# Geckopeach: physics audit of the engine source (2026-12-21)

Question: does the engine have STRUCTURAL faults (wrong or missing physics, modules that do not agree), apart from knob
values? Method: read all of `geckopeach/src/{planner,phonemes,voices,articulators,tract-core,engine,transfer}.js`, then
check each doubt with a number: closed form, short renders, and the same measurement on CMU ARCTIC bdl (85 sentences,
PocketSphinx phone times). No speech-recognition judge and no UTMOS22 was run. No default and no voice changed. Line
numbers are those of this commit.

Scripts, tables: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/physics-20261221

## 1. Short answer

1. **The articulators are not too slow. The timing of the releases is wrong.** At bdl's own phone times the engine's
   vowels reach their targets as much as bdl's vowels do (slope of log F2 on the target 0.70 +- 0.02, bdl 0.64 +- 0.04;
   vowels under 70 ms: 0.48 and 0.32). But every stop and nasal opens 5 to 24 ms after the segment end, because the
   planner compensates the travel time of closings and not of openings. Closures are 27 to 36 ms too long (tip, body).
   When the release leads by its own break time, the F1 scatter of vowels under 70 ms at bdl's timing falls from 33 %
   to 20 % (bdl: 20 %).
2. **/t d n s z/ have no tongue-body gesture, so they have no F2 locus.** F2 at the release is the vowel's own F2:
   locus slope 0.93 +- 0.02 for /n/ and 0.83 +- 0.06 for /d/. bdl: 0.51 +- 0.07 and 0.53 +- 0.11. An important cue to
   the place of articulation is absent. A body share of 0.4 to 0.6 towards the IH shape repairs it.
3. **F4 is free, and wrong.** bdl's F4 is 3260 to 3460 Hz in every vowel. The engine's is 3670 to 3740 Hz in front vowels and
   4150 to 4530 Hz in the others. At 3-3.5 kHz the engine is 13 to 38 dB weak (mean 22). A 17.2 cm tube with a 2.6-3.0 cm
   larynx tube, a shorter piriform branch and 6 modes corrects most of this in the closed form.
4. The nose, the velum timing and the voice source have real but smaller faults (section 3).
5. Checked and good: the waveguide, the power normalisation, the block rate, aliasing, the area units (section 4).

Three repairs are in the code as knobs that are OFF (the man and woman render byte-identical): `GESTURE_KNOBS.relLead`,
`GESTURE_KNOBS.corBody`, `CONS_KNOBS.nvLead`. `NASAL_KNOBS.at` and `.piston` are test knobs. **Nobody has judged them yet.**

## 2. The three main faults

### 2.1 Releases are late (fault R)

`planner.js` sends a closing gesture early by its time to contact (`contactTime`, `leadFor`). It sends the release at
the segment end or at the start of the VOT (`add(tr, ...)`, `add(t1, ... off(g))`) with no such lead. The closure degree is held at
1.45, so it must fall by 31 % before contact breaks: 1.1 / omega = 16 ms (tip, 70 rad/s), 23 ms (body, 48 rad/s).

Read from the running engine (`release.mjs`), man voice:

| phone | opening after the command (ms) | closure planned / made (ms) | release noise gain at the opening, share of its peak |
|---|---|---|---|
| /b/ | 4 to 14 | 85 / 83 to 93 | 0.77 to 0.99 |
| /d/ | 16 | 75 / 102 | 0.72 |
| /g/ | 23 to 24 | 80 / 115 | 0.21 to 0.24 |
| /p/ | 4 to 13 | 90 / 88 to 97 | 1.0 |
| /t/ | 16 | 75 / 102 | 1.0 |
| /k/ | 23 to 24 | 80 / 115 | 1.0 |
| /m/ | 4 to 13 | 70 / 68 to 77 | - |
| /n/ | 16 | 60 / 87 | - |

Results of this fault:
- /g/: the release noise lasts 15 ms from the command, so it is 12 to 14 dB down when the closure opens.
- /t k/: the VOT that you hear is 16 to 24 ms shorter than the planned VOT. bdl /k/ is still aspirated 40 ms after the
  release (-19 dB re the vowel); the engine is at full vowel level (-2 dB).
- The closed time comes out of the vowel. That is a fixed cost of about 20 ms per consonant, so it does most harm at a
  natural rate, where vowels last 50 to 70 ms. The speech-rate record found that the planned consonants are at bdl's
  lengths; the closures that the engine makes are not.

Fix: the release leads by the break time of its articulator (`relLead` 1). Measured: the opening is within 1 ms of the
plan for tip and body (lips before /u/: 8 to 9 ms late still). The /k/ level is then -12 and -19 dB at 40 and
50 ms (bdl -19 and -14; now -2 and 0). The effective
VOT is then 16 to 24 ms longer, and /t/ is over bdl (-10 dB at 40 ms, bdl -3): **test `vot` lower (about 0.035-0.04)
together with `relLead`.** The old `vot` was tuned with the fault in place.

### 2.2 No coronal locus (fault L)

`constriction()` (phonemes.js) gives /t d n s z/ only `tipPlace` and `tipDeg`. The mode weights (the tongue body) go to
the next vowel 70 ms before it (`LEAD_BODY`). Real speakers raise and front the body for a tongue-tip closure. Velars
have a rule for this (`velarShape`), coronals have none.

F2 at the release against F2 of the vowel (`cvaudio.py`: release found in the signal, F2 8 ms after it, Burg; the same
code for both sides; SE by bootstrap over tokens):

| | bdl slope, intercept | engine now | relLead 1 | + corBody 0.4 | + corBody 0.6 |
|---|---|---|---|---|---|
| /n/ | 0.51 +- 0.07, 918 Hz | 0.93 +- 0.02, 117 | 0.87 +- 0.02 | 0.60 +- 0.03, 787 | 0.45 +- 0.04, 1096 |
| /d/ | 0.53 +- 0.11, 886 | 0.83 +- 0.06, 259 | 0.66 +- 0.08 | 0.61 +- 0.03, 740 | 0.45 +- 0.03, 1061 |
| /m/ | 0.80 +- 0.04, 250 | 0.68 +- 0.08, 305 | 0.75 +- 0.05 | 0.70 +- 0.07 | 0.67 +- 0.08 |
| tokens (bdl; engine) | n 30, d 24, m 29 | n 48, d 55, m 41 | | | |

In the engine /n/ has a HIGHER slope than /m/; in bdl it is lower. In the closed form (`locus.mjs`) the slope is 0.97
+ -11 Hz with a tip bump alone, 0.66 with a body share of 0.25 and 0.42 with 0.5. The median F2 displacement 8 ms after
/n/ is 2 % now, 9 % with 0.6, and 13 % in bdl.

This is also the answer to "consonant targets that do not depend on the vowel": the tongue-tip target is fixed, and the
body depends on the vowel completely. Real coronals are between the two.

### 2.3 F4 and the 3-3.5 kHz hole (fault F)

The vowels are fitted to F1-F3 only (`train-vowels.mjs`). Closed form, man, against Hillenbrand 1995 (45 men, vowdata.dat,
32 to 42 with F4): the F4 error is -2 to +2 % for IY IH EY EH AE, and +6 to +19 % for AA AO OW UH UW AH ER.

Rendered audio, the same 85 sentences (`f4.py`, mid-vowel, Burg; band levels in dB re 0-8 kHz):

| vowels | F4 bdl | F4 engine | 3-3.5 kHz bdl | engine |
|---|---|---|---|---|
| IY IH EY EH AE | 3358 to 3462 | 3665 to 3741 | -13 to -16 | -28 to -37 |
| AH ER AA AO OW UW | 3262 to 3420 | 4153 to 4531 | -18 to -32 | -41 to -60 |

Mean difference (engine - bdl) for 2-2.5, 2.5-3, 3-3.5, 3.5-4, 4-5 kHz: -2, -9, -22, -13, +4 dB. The level error at 3-4 kHz
changes from vowel to vowel (SD 7 to 9 dB), so a fixed equaliser cannot repair it. In real speech F4 comes mostly from
the larynx tube and hypopharynx and is nearly constant. In the engine that resonance is at 4.5-4.8 kHz.

Causes in the source:
- The larynx tube is 2.05 cm (`LARYNX.len` 0.13): too short, so its resonance is too high.
- The piriform branch is meant to be 2.05 cm, but it is rounded UP to 6 sections = 2.19 cm (`sideSections`). Its zero is at 4.0 kHz,
  not the 4.5 kHz in the skill. Dang and Honda (1997): depth 1.6-2.0 cm, troughs at 4-5 kHz. Without the branch 3-4 kHz rises 3-4 dB.
- The tube is 15.8 cm. With 17.2 cm the mean 3-3.5 kHz level rises 7 dB.

Geometry search, closed form (`geometry.mjs`): each row is a new fit of the 12 vowels to F1-F4. "HF error" is the RMS
difference to bdl in seven bands from 2 to 8 kHz.

| geometry | F1-F3 error (RMS %) | F4 error % | 3-3.5 kHz dB (bdl -15.3) | HF error dB |
|---|---|---|---|---|
| now (15.8 cm, larynx 2.05, piriform 6 sections, 4 modes) | 0.1 0.1 0.2 | 9.8 | -32.3 | 9.1 |
| now, F4 in the fit (Hillenbrand) | 0.2 0.2 0.7 | 0.9 | -32.3 | 9.3 |
| now, F4 target 3400 Hz (as bdl) in all vowels | 0.2 0.2 1.5 | 4.7 | -24.9 | 9.2 |
| 6 modes, F4 in the fit | 0.1 0.1 0.1 | 0.1 | -32.2 | 9.1 |
| 16.5 cm, larynx 2.6, piriform 5, 6 modes, F4 | 0.2 0.2 0.1 | 0.2 | -27.7 | 6.5 |
| 17.2 cm, larynx 2.6, piriform 5, 6 modes, F4 | 1.8 1.8 1.4 | 1.7 | -23.6 | 4.8 |
| the same, F4 target 3400 Hz in all vowels | 1.3 1.4 1.0 | 0.5 | -19.7 | 5.8 |
| 17.2 cm, larynx 3.0, piriform 4, 6 modes, F4 3400, closed-glottis reflection 0.97 | 0.6 0.9 0.6 | 0.5 | -19.1 | 4.0 |

So F4 in the fit alone moves F4, but the error over 2-8 kHz stays (9.1 to 9.3 dB). Length, larynx tube and piriform branch must change together.
The larynx tube loses its energy at the glottal end: a constant reflection of 0.9 widens B4 to about 300 Hz, 0.97 gives 160 to 180 Hz.

Warning: UTMOS22 gave the same or a lower score to earlier, smaller geometry changes (docs/geckopeach-spectrum-20261216.md), and
an equaliser onto bdl's mean spectrum did not raise it. Those tests kept F4 free and the tube at 15.8 cm. A gain is not
sure. The per-vowel movement of F4 is the part that nobody has tested.

## 3. Other faults

| fault | evidence | size | smallest fix |
|---|---|---|---|
| V. The velum closes late after a nasal (`t1 + 0.03`, omega 26: 129 ms for 10-90 %) | `velum.mjs`: the port is over 0.1 cm^2 for 124 ms of the next vowel, but only 28 ms of the vowel before | 49-100 % of the vowel after a nasal is nasal. In English the larger spread is before the nasal (from the literature, not measured here) | `nvLead` 0.04 (start before the release) |
| N1. Nostril end is a constant -0.9 (`tract-core.js` `noseReflection`) | /m/ first pole: bandwidth 178 Hz, with a piston load 104 Hz; peak +4 dB | murmur 100-400 Hz -5 dB re the vowel, bdl -3; with the piston -3 | `NASAL_KNOBS.piston` 1 (raises 700-1000 Hz too, away from bdl) |
| N2. The murmurs of /m/ and /n/ are too alike | 1-1.3 kHz, /m/ minus /n/: bdl +12 +- 1.3 dB, engine +3 +- 0.6; 1.7-2.2 kHz 10-16 dB weak in both | nasal place cue in the murmur | not found (see below) |
| B. Labial releases open slowly | area 0.02-0.25 cm^2 after 10 ms (2-25 cm^2/s); published value about 100 cm^2/s (from memory) | F1 at 0.67 of the vowel 16 ms after /b/, bdl 0.92 (n = 10) | opening speed (`labRelV`, known); a lip target larger than the vowel's |
| K. Velar transitions are small and short | F2 displacement 8-25 ms after /g/: bdl 24-32 % (n = 10), engine 4-13 % | place cue of /g/ | the body shape at release; not solved here |
| G. The glottis is a constant 0.9 wall for the man | quasi-static: at 0.1 cm^2 the reflection is about -0.4 at DC. B1 of AA is then 300 Hz, 90 Hz now | no damping of F1 in the open phase, none in /h/ and aspiration (`openGlottisR` 0.9) | `openR` exists; UTMOS22 was flat or lower. Low priority |
| S. `returnPhase` 0.5 changes more than the return phase | `lfShape` solves Rg again with the scaled Ra: open phase 0.54 -> 0.63 of the period, H1-H2 0.0 -> +1.5 dB | the wrong direction (bdl's radiated H1-H2 is lower than the engine's) | solve Rg with the unscaled Ra |
| A. Glottal opening has no inertia | /p/: voicing falls to 0.14 in 10 ms (first-order, 8 and 12 ms) | hard voice offsets | a second-order abduction gesture, 50-80 ms |
| P. f0 does not follow oral pressure | only a bump of 0.73 st after voiceless sounds | flat f0 through /b d g v z/ | f0 falls with the transglottal pressure |
| D. Formants stand still in long vowels | 80th-percentile F2 speed in vowels of 110 ms or more: bdl 4.4 %/10 ms, engine 1.6 (own timing), 2.9 (bdl timing). bdl's value includes Burg noise | a possible "computery" cue | faults R and L first; `v2v` alone was flat |

The velum place: I expected a fault and the data did not confirm it. The junction is at 0.4 of the tract, and the
engine's own pharynx/mouth division is at 0.524. The oral branch's first zero for /n/ is then 1010-1445 Hz (IY 2345)
against a published range of 1450-2200 Hz (from memory). With the junction at 0.44 or 0.48 the /m/-/n/ difference at
1-1.3 kHz went from +3 to -2 dB; bdl has +12. So do not move it: `NASAL_KNOBS.at` stays 0.4. The missing sinuses are a
better explanation for the 700-1000 Hz excess (4 to 5 dB), but this is an inference.

## 4. Checked, no fault

- **Block rate (32 samples).** Against blocks of 2 samples, noise off, one sentence: median 0.0-0.1 dB below 8 kHz, 95th
  percentile 0.3 dB (under 0.5 kHz) to 2.2 dB (4-8 kHz). The interpolation near a closure is passive.
- **Aliasing of the LF pulse** at 48 kHz: -74 dB re the harmonic at 1 kHz, -51 at 5 kHz, -44 at 7.6 kHz. Not audible.
- **Area = d^2 without pi/4.** It is the same everywhere (`diametersToAreas`, the nose, the velum, the larynx, the lips), and all
  physics (radiation, losses, walls, orifices) reads the area. So "diameter" is only a name for sqrt(area). No fault.
- **Radiation, power-normalised waves, time-domain against closed form:** consistent. The source is multiplied by sqrt(A0) and not
  divided by it, but the first section's area is constant, so this is only a gain.
- **Bandwidths:** B1 76-112, B2 86-124, B3 72-172 Hz (IY has no clear B3). They are above Fant's 1972 closed-tract formula, as the bandwidth record says.
- **Articulator speed.** 10-90 % of a step: vowel modes 76 ms, lips 56, tip 48, body 70, velum 129. These are in the range of
  real transitions (50-100 ms for vowels and glides).

## 5. The trajectory law

A critically damped step reaches its peak speed after 1 / omega (tip 14 ms, vowel modes 23 ms), so the movement starts
abruptly and has a long tail. Real movements have a symmetric speed curve. A minimum-jerk step with the SAME peak speed
has the same time to 90 % (87 against 88 ms, vowel modes), but its 10-90 % time is 59 ms, not 76, and it arrives.

I tried minimum jerk with the planner's present event times, on bdl's timing: it is worse. The F1 scatter of vowels
under 70 ms is 72 % (33 % now), and 14 % of vowels under 50 ms are still closed in the middle. The reason: it starts
later, and the planner sends commands to START, not times to ARRIVE. So a better law needs time-aligned targets first.
`relLead` is the smallest step in that direction. A speed factor of 1.3 at bdl's timing gives F1 scatter 23 %; `relLead` alone gives 20 %.

## 6. Order of work

1. `relLead` 1 with a new search of `vot` (0.035-0.047), then `corBody` 0.4-0.6. Screen on the 150 sentences, confirm on the fresh set (Harvard 21-35). Expected: intelligibility
   (stops and nasals are in most missed words). This is an estimate from the acoustic measurement, not a judged result.
2. With both on, repeat the speech-rate test. The old test had about 20 ms of false closure in every tip and body consonant.
3. `nvLead` 0.04 and `NASAL_KNOBS.piston` 1.
4. The 17.2 cm geometry with F4 in the fit. It needs a change of `articulators.js`, `fit.js`, the WGSL copy and new vowel shapes for the man.
   Use a listening test by the owner, not only UTMOS22.
5. Then the trajectory law with arrival times, the second-order glottis, the velar and labial releases.

Why did one-knob tests not find this? Faults R and L change the best value of `vot`, `closureLead`, `contactTip`, the durations and the
release gains. Those knobs were tuned around the faults, so each one alone is at a local optimum. (Inference.)

## 7. Limits

- One speaker (bdl), the man voice. Few tokens for /b/ and /g/ in bdl (10 each).
- PocketSphinx places bdl's boundaries 4 to 36 ms after the acoustic release; the engine's boundaries are the planned ones. So
  the CV tables are aligned on the release in the signal, not on the boundary. The reach table (section 1) uses the boundaries.
- In the reach table bdl is measured with Burg and the engine in closed form with the velum shut.
- "Published" values without a link are from memory: labial opening rate, nasal zeros, English nasalisation. The Dang and Honda numbers are
  from a search summary of the paper.
- The woman, boy and girl voices: only the static F4 of the woman was checked (she has the same fault: +4 to +20 % in back and central vowels).

## 8. How to run again

    cd geckopeach/research/physics-20261221
    node static.mjs man; node locus.mjs; node release.mjs; node velum.mjs; node source.mjs; node block.mjs
    node nasal.mjs; node nasalzero.mjs; node dynamics.mjs step; node geometry.mjs out.json        # geometry: 4 to 8 min
    python3 -I ../../tools/ceiling-ref.py <bdl.parquet> <W>/ref --n 85                         # bdl sentences and phone times
    node renderref.mjs <W>/ref A <W>/A; sh runvar.sh <W>                                       # engine renders, variants
    python3 cvaudio.py bdl=<W>/ref A=<W>/A C4=<W>/C4 C6=<W>/C6; python3 nasmeas.py bdl=<W>/ref A=<W>/A
    python3 bdlform.py <W>/ref <W>/bdl85.json <W>/ref/ref.json; python3 bdlform.py <W>/A <W>/A85.json <W>/A/ref.json; python3 f4.py <W>/bdl85.json <W>/A85.json
    PHYS_TMP=<W> node dynamics.mjs reach cd Bt 1; python3 reach.py <W>                         # PHYS_KNOBS='{"GESTURE_KNOBS.relLead":1}'
