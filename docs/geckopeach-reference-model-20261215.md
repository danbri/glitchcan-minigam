# Geckopeach: a high-fidelity reference voice model, and how to simplify from it (2026-12-15)

Owner question, 2026-12-15: "Any progress on advanced models and learning procedures? Can we design an even more
physically realistic model even if we subsequently simplify from it?"

Short answer: yes. This document gives the design of an offline REFERENCE model (a "teacher") and the path from it
to the real-time 1D engine. A first prototype of the teacher's tract part runs here and already found one concrete
fault in the engine: **the 1D tract has no radiation mass at the lips**. The same vowel shapes give formants about
8.5% lower (142 cents, mean over F1-F3) in a 3D solver than in the engine, the high formants get the wrong
bandwidths, and the lip opening has too little effect on the formants. The vowel training absorbed the fault, so
the engine's vowels sound at the right formants, but the tract that makes them is not a human one.

Related records:

- Engine: [geckopeach-20261215.md](geckopeach-20261215.md) (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md)
- Other engines and the state of the art: [geckopeach-landscape-20261215.md](geckopeach-landscape-20261215.md)
- Control model and the ceiling test: [geckopeach-control-model-20261215.md](geckopeach-control-model-20261215.md), part 3
  (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-control-model-20261215.md)
- Skill: `geckopeach/skills/geckopeach/SKILL.md`
- Prototype code: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/fdtd
- Live pages: https://danbri.github.io/glitchcan-minigam/geckopeach/ and https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html

## 1. Why a reference model

The ceiling test (control-model doc, part 3) gave the man voice recorded timing, recorded f0 and a per-segment search
of the articulator targets. Whisper still misheard about half of the words (base.en 53.3%, small.en 47.0%; the
speaker himself 4-7%). So the control is not the main limit. The acoustics are. But "the acoustics" has many parts
(source, tract, radiation, losses, side cavities, noise sources), and the 1D engine cannot tell us which part is
wrong, because it is the thing under test.

A reference model is a slower model with fewer approximations. We use it offline only, for three jobs:

1. **Diagnose**: run the same shape in the reference and in the 1D engine; the difference shows what the 1D model
   leaves out, per phone and per frequency band.
2. **Calibrate**: fit the 1D model's free parts (loss filters, radiation filter, side branches, noise source
   placement and spectra) so that its transfer functions match the reference (system identification).
3. **Teach**: make training data (shape to spectrum pairs, source spectra) where real data is missing, for example
   transfer functions of consonant shapes that no MRI data set gives with audio.

The reference is never in the browser. The browser keeps the 1D engine, made better by the reference.

## 2. The recommended reference model

A layered model. Each layer is a separate program with its own check, so that a fault shows in one layer.

| Layer | Recommended model | Why this one | Simpler check model |
|---|---|---|---|
| Source | Triangular body-cover model (three masses, body + two cover masses, a triangular glottis with a posterior gap), self-oscillating, with collision forces, quasi-steady glottal flow with flow separation, coupled to a subglottal and a supraglottal tract | Gives the interaction ripple, the posterior chink (breathy leak), the collision, and muscle-like controls; cheap (a few ODEs per sample) | Ishizaka-Flanagan two-mass model |
| Tract, linear acoustics | 3D FDTD (staggered pressure-velocity grid) of an MRI geometry, with locally reacting walls (yielding wall and viscothermal admittance), the head as a baffle, the nasal tract and sinuses | Higher-order modes above 4-5 kHz, piriform sinuses, interdental and sublingual spaces, real radiation; all in one solver | 2.5D or axisymmetric FDTD; 1D transmission line with a radiation impedance (both built here, section 7) |
| Aeroacoustics (consonants) | Not a CFD solver. Measured source spectra and source positions per place of articulation, applied through the 3D transfer function from the source position to the lips | A large-eddy simulation of one /s/ takes days on a cluster; the browser needs a source model, and real speech gives the source spectrum by inverse filtering | Stevens-type jet and obstacle dipole sources with Reynolds-number gating |
| Control | Not in the reference. Shapes come from MRI (vowels, sustained consonants) and from the articulatory model under fit | The reference is for acoustics only | |

### 2.1 Source: self-oscillating vocal folds

The engine uses an LF pulse (a description of the glottal flow derivative, not a cause). An LF pulse cannot give:

- the **interaction ripple**: the glottal flow depends on the supraglottal pressure, so F1 energy in the tract
  pushes back on the flow and the open phase gets a ripple at F1;
- **skewing** of the flow pulse by the tract inertance (the flow peak comes later than the area peak);
- the **posterior chink**: a gap between the arytenoids stays open during the closed phase, so a DC leak adds
  breathy noise and widens the formant bandwidths (more glottal damping);
- **collision**: the folds hit, the contact force shapes the closing phase and so the spectral tilt;
- **glottal turbulence**: noise from the glottal jet, gated by the Reynolds number of the flow.

Models, from simple to complex:

1. Two-mass model: Ishizaka and Flanagan (1972), "Synthesis of voiced sounds from a two-mass model of the vocal
   cords", Bell System Technical Journal 51(6):1233-1268. (Not opened here. Bibliographic data checked in the
   reference list of arXiv 1909.09585.) A modern re-derivation: Assaneo and Trevisan (2013), "Revisiting the
   two-mass model of the vocal folds", https://arxiv.org/abs/1312.2950 (title and authors checked).
2. Body-cover (three-mass) model: Story and Titze (1995), "Voice simulation with a body-cover model of the vocal
   folds", JASA 97(2):1249-1260. (Not opened. Checked in the reference list of arXiv 1909.09585.)
3. **Triangular body-cover model (TBCM)**: Alzamendi, Peterson, Erath, Hillman and Zañartu (2022), JASA
   151(1):17-30, https://arxiv.org/abs/2108.01115 (abstract read): a self-sustained triangular body-cover model
   with control of the five intrinsic laryngeal muscles; agreement with FEM models, excised larynges and clinical
   data. MATLAB code: https://github.com/VPLab-USM/TBCM-code-and-example (README read: body-cover, muscle
   activation, subglottal and supraglottal tracts through a wave-reflection analog, collision pressure, glottal
   flow). **The repository has no licence file in its metadata**: read it, cite it, re-implement from the paper;
   do not copy its code.
4. Newer, more physical, still low cost: Serry, Zañartu and Peterson (2026), a beam-membrane vocal fold model with
   posturing and glottal conformation, https://arxiv.org/abs/2606.13480 (abstract read).
5. Finite-element fold models with 3D flow: best for voice pathology, too slow for a speech teacher, and they add
   little that the TBCM does not give for normal speech. Not recommended.

Recommendation: the **TBCM**, coupled to the tract through the pressure at the glottal exit. In the reference, the
coupling is exact: the FDTD grid gives the supraglottal pressure at each step, and the TBCM gives the flow into the
grid. In the 1D engine this coupling is also cheap (the wave-reflection analog is what the TBCM code uses already),
so the source may later move into the engine itself, in place of the LF pulse, with a small set of controls (lung
pressure, adduction, cricothyroid and thyroarytenoid activation). Mohapatra and Fels (2018), "Limitations of
source-filter coupling in phonation", https://arxiv.org/abs/1811.07435 (abstract read), compare such couplings.

### 2.2 Tract: 3D acoustics on real geometry

What a 1D tube (Kelly-Lochbaum or a transmission line) leaves out:

| Effect | Where it matters | 1D fix (section 6) |
|---|---|---|
| Radiation impedance at the lips (mass and frequency-dependent resistance) | All formants; bandwidths rise with frequency | Radiation filter on the lip area |
| Higher-order (cross) modes in wide cavities | Above about 4-5 kHz in the oral cavity | A residual filter per phone class |
| Piriform sinuses (two blind pouches beside the larynx) | A zero and a pole pair near 4-5 kHz, lowers F4-F5 | A side branch at the larynx |
| Interdental and sublingual spaces, lateral channels | /l/, /r/, /ʃ/; zeros in 2-5 kHz | Side branches switched by the shape |
| Nasal tract with paranasal sinuses | Nasals and nasalised vowels: extra pole-zero pairs below 1 kHz | Helmholtz resonators on the nasal branch |
| Viscothermal and yielding-wall losses | Bandwidths: F1 (walls), high formants (viscothermal) | Frequency-dependent loss per section |
| Curvature and asymmetric cross-sections | Small shifts of F3 and up | Effective length per section |

Published 3D work (none opened in full here; bibliographic data from reference lists of the arXiv papers named):

- Takemoto, Mokhtari and Kitamura (2010), "Acoustic analysis of the vocal tract during vowel production by
  finite-difference time-domain method", JASA 128(6):3724-3738. 3D FDTD on MRI geometry; the piriform sinuses
  and higher modes. (Reference list of arXiv 1909.09585 and 2102.04588.)
- Arnela and Guasch (2014), "Two-dimensional vocal tracts with three-dimensional behavior in the numerical
  generation of vowels", JASA 135(1):369-379. (Same reference lists.) A 2D grid gives wrong formants unless its
  impedance is corrected; section 7 shows the same effect here.
- Arnela and Guasch (2013), "Finite element computation of elliptical vocal tract impedances using the
  two-microphone transfer function method", https://arxiv.org/abs/1302.4382 (title checked).
- Speed, Murphy and Howard (2009), "Characteristics of two-dimensional finite difference techniques for vocal tract
  analysis and voice synthesis", Interspeech 2009; Mullen, Howard and Murphy (2006, 2007), waveguide meshes,
  IEEE TASLP 14(3):964-971 and 15(2):577-585. (Reference list of arXiv 1909.09585.)
- Mohapatra, Zappi and Fels (2019), "An extended two-dimensional vocal tract model for fast acoustic simulation of
  single-axis symmetric three-dimensional tubes" (2.5D FDTD), https://arxiv.org/abs/1909.09585 (read in full):
  formants within about 2% of 3D FEM for /a/, /i/, /u/ at 0.74 mm; 50 ms of audio took 15 min 21 s in serial
  MATLAB at 661.5 kHz; a plain 2D solver as a GPU shader (GTX 1080) took 1.4 s for 50 ms.
- Mohapatra, Zappi and Fels (2021), "A comparative study of two-dimensional vocal tract acoustic modeling based on
  FDTD methods", https://arxiv.org/abs/2102.04588 (read in full): 2D vs 2.5D vs 3D FEM, a circular head baffle;
  50 ms at 0.74 / 0.28 / 0.18 mm took 280 s / 4,980 s / 18,500 s.
- Mohapatra, Fleischer, Zappi, Birkholz and Fels (2022), "Three-dimensional finite-difference time-domain acoustic
  analysis of simplified vocal tract shapes", Interspeech 2022 (doi 10.21437/Interspeech.2022-10649). MATLAB code,
  **MIT**: https://github.com/Debasishray19/fdtd-vocaltract-model (README read: a two-mass model coupled to a 3D
  FDTD tract built from area functions; circular, elliptical and square cross-sections). The 2.5D solver in CUDA
  C++, MIT: https://github.com/Debasishray19/VocalSim-2p5D-FDTD.
- Harandi, Aalto, Hannukainen, Malinen and Fels (2015), 1D vs 3D FEM resonances on the same geometry,
  https://arxiv.org/abs/1512.05811 (abstract read); Aalto et al. (2012), "How far are vowel formants from
  computed vocal tract resonances?", https://arxiv.org/abs/1208.5963 (abstract read): 3D FEM resonances from MRI
  differ from the speaker's formants by about 0.7 semitones for [i] and [u] and about 3 semitones for [a] and
  [ae], mostly from the crude mouth boundary. So the radiation model matters, which section 7 confirms.
- VocalTractLab (Birkholz): a 1D+ model (transmission line with losses, side branches, radiation, a
  self-oscillating glottis). GPL-3.0: https://github.com/TUD-STKS/VocalTractLab-dev (repository metadata read).
  GPL code must not go into Geckopeach (the repository mixes licences, and Geckopeach is a browser library); read
  the papers, not the code. Note: Grafé, Arora and Van hamme (2026), https://arxiv.org/abs/2612.07208 (abstract
  read), report Whisper-type ASR WER 43.9% for speaker-dependent VocalTractLab copy synthesis even with a learned
  encoder. A good 1D+ tract alone does not give low WER either.
- Blandin, Arnela, Birkholz and others: the multimodal method (1D in the axial direction, a few transverse modes per
  section) is the middle step between 1D and 3D. Named from memory; I found no arXiv copy and did not open it.

### 2.3 Geometry data and licences

| Data | What | Licence / access | Use |
|---|---|---|---|
| Story (2008), JASA 123(1):327-335, Tables I and II | 11 American English vowels, one adult man, 44 sections each, area functions and the speaker's formants | Published numbers. Transcribed in Voice Workshop, `src/dsp/data/mri.ts`, Apache-2.0 repository (https://github.com/MithrilMan/voice-workshop, commit 390ea35e). The JASA page was not opened; the numbers are as Voice Workshop transcribed them | Used in the prototype (`geckopeach/research/fdtd/story2008.json`) |
| USC 75-speaker data set: Lim et al. (2021), "A multispeaker dataset of raw and reconstructed speech production real-time MRI video and 3D volumetric images", https://arxiv.org/abs/2102.07896 (abstract read) | 75 speakers: 2D midsagittal real-time MRI with audio, **3D volumetric vocal tract MRI during sustained speech sounds**, T2 anatomical scans | The abstract calls the raw data "public domain"; the licence of the reconstructed images and 3D volumes was not checked (the paper was submitted to Scientific Data; the data host was not opened) | The best source of real 3D geometry for the teacher, for many speakers and for sustained consonants |
| USC-SPAN StyleGAN2 prior (diffTLM) | A generator of 64 x 64 midsagittal MRI frames, speaker-conditioned (75 IDs) | MIT (model card read: https://huggingface.co/emc348/usc-span-stylegan2) | Midsagittal shapes only; no 3D |
| Foley et al. (2025), a long-form single-speaker real-time MRI data set, https://arxiv.org/abs/2509.14479 (title only) | One speaker, long-form | Not checked | Dynamic shapes |
| ATR MRI data (Japanese vowels) | 3D vowel MRI | Not opened; licence not known | Not used |
| Aalto MRI with simultaneous speech (arXiv 1208.5963) | One Finnish man, MRI + audio | Not checked | Not used |

The nasal tract and the paranasal sinuses are not in the dynamic midsagittal data (diffTLM also has no nasal
tract: see the landscape doc). The USC T2 anatomical scans may show them; this was not checked.

### 2.4 Aeroacoustics of consonants

What the 1D engine does now (skill, "Consonants"): quasi-steady flow through two orifices, noise power
`P^1.5 sqrt(Ac)`, injected at the teeth for sibilants, at the lips for /f v/. What it misses:

- **The obstacle source.** For /s/ and /ʃ/ the jet from the tongue-tip channel hits the teeth. The strongest sound
  comes from the fluctuating force on the teeth (a dipole), not from the free jet. Its spectrum and its position
  set the /s/ centroid (5.5-7 kHz) against /ʃ/ (3.5-4.5 kHz).
- **Source spectrum shape and level per place.** A dipole source has a spectrum that rises then falls, with a peak
  near a Strouhal number of the jet (jet speed over channel width). The engine shapes noise with one corner per
  place.
- **Reynolds-number gating.** Turbulence starts above a critical Reynolds number (velocity x width / viscosity);
  below it the flow is laminar and silent. CHIMERA uses this (landscape doc). The engine uses a power law with no
  threshold, so weak flows make some noise and strong flows are not limited.
- **Vortex sound** at the glottis and at the release of a stop (a vortex ring passing the lips), and the noise at
  the glottis during /h/ and aspiration with a different spectrum from frication.
- **Distributed sources.** Noise is made over a length of the jet, not at one point; the transfer function from
  each point to the lips differs, so the noise spectrum changes with the source position.
- **Source-tract coupling at the constriction**: the narrow channel is also an acoustic element (high inertance),
  which a source injected as a pure pressure ignores.

Why not a CFD teacher: compressible LES or incompressible LES with an acoustic analogy (Lighthill, Curle) of one
sustained /s/ needs a 3D mesh finer than 0.1 mm near the teeth and long runs. That is cluster work for days. The
practical teacher for sources is **real speech**: take a sustained fricative recording, divide its spectrum by the
3D (or calibrated 1D) transfer function from the assumed source position to the lips, and get the source spectrum.
Then fit the 1D source parameters (spectrum, position, level vs flow) to it. diffTLM does a version of this with a
differentiable turbulence gate (landscape doc).

No aeroacoustic paper was opened for this document. arXiv searches for "sibilant", "fricative turbulence noise
source" and "aeroacoustic speech" found nothing relevant; journal pages (JASA) were not reachable. Named from
memory, not checked: Stevens (1971) on airflow and turbulence noise; Shadle (1985) on the obstacle source;
Howe and McGowan on vortex sound; Yoshinaga, Van Hirtum and Wada on /s/ jets and teeth; Pont, Guasch and Arnela on
LES of sibilants. Check these before citing them elsewhere.

## 3. Compute: what can run in real time, what stays offline

Cost of an FDTD step is about the same per cell in 2D and 3D (read 4 to 7 neighbours, write 3 to 4 values: about
32 to 64 bytes of memory traffic per cell update). The time step is set by the grid: `dt <= dx / (c sqrt(D))` for
D dimensions, so a finer grid costs cells AND steps, and the simulation rate is `c sqrt(D) / dx`, far above the
audio rate (output is decimated). With c = 350 m/s: 2D at 1 mm runs at 495 kHz, 3D at 1 mm at 606 kHz.

Measured here: the NumPy prototype (one core, float64) does about 60 million cell updates per second on an idle
core (30,000 cells x 70,000 steps in 35 s), about half that with the machine loaded (load average 12-20).

| Model | Grid | Sim rate | Cells | Cell updates per audio second | Where it runs |
|---|---|---|---|---|---|
| 1D Kelly-Lochbaum (engine) | 0.36 cm sections | 96 kHz (2 steps per sample at 48 kHz) | 43 (man) + nose | 4 million | AudioWorklet, now |
| 1D transmission line, frequency domain (transfer.js, diffTLM) | 32-44 sections | per frame, not per sample | | small | Browser and WebGPU, now (training) |
| 2D FDTD at an audio-like rate (40-80 kHz) | 6-12 mm | 40-80 kHz | 100-500 | 4e6-4e7 | Cheap, but 2-5 cells across the tract and none across a constriction (an /i/ palatal passage is 4-6 mm wide): not a vocal tract. 3D at 40-80 kHz is worse (8-15 mm) |
| 2D FDTD, 2 mm | 2 mm | 247 kHz | about 4,000-5,000 | 1.2e9 | Compute fits an integrated GPU (about 50 GB/s); 247,000 steps per second is the problem (next note) |
| 2D or 2.5D FDTD, 1 mm | 1 mm | 495 kHz | about 15,000-20,000 | 7-10e9 | Desktop GPU for the arithmetic (about 400 GB/s); about 1 million dispatches per second in WebGPU (2 per step) unless one workgroup runs many steps. Estimate, not measured |
| Axisymmetric FDTD (this prototype), 1 mm | 1 mm | 583 kHz (CFL 0.6) | 29,000-34,000 | 1.7-2e10 | Offline: 35 s (idle) to 190 s (load average 20) per 120 ms response here |
| 3D FDTD, 2 mm, small radiation box | 2 mm | 303 kHz | about 80,000 | 2.4e10 | Offline; real time would need about 1.2 TB/s |
| 3D FDTD, 1 mm, head and radiation | 1 mm | 606 kHz | 400,000-600,000 | 2.4-3.6e11 | Offline: about 1-1.5 hours per audio second on one idle core here (NumPy); about 30 s on a 500 GB/s GPU |
| LES of a fricative | < 0.1 mm near the teeth | | 1e7 + | | Cluster, days |

Notes:

- WebGPU has no grid-wide barrier. An FDTD step needs all cells of step n before step n+1, so each step is a new
  dispatch (or two). Native GPUs take a few microseconds per dispatch; at 250,000-500,000 steps per second that alone
  is more than the time budget. Ways round it: a grid small enough for ONE workgroup that loops over many steps
  with `workgroupBarrier()` (a 2D grid of a few thousand cells fits, at 2 mm); or temporal blocking (each workgroup computes a tile
  for k steps with a k-cell halo). Neither was built or measured here.
- Mohapatra et al. (arXiv 1909.09585): a 2D FDTD as a shader on a GTX 1080 took 1.4 s for 50 ms of audio at
  0.74 mm (28 times slower than real time). The authors expect "quasi-real-time" for an optimised GPU 2.5D solver.
  Zappi et al. (2016), "Towards real-time two-dimensional wave propagation for articulatory speech synthesis",
  POMA 26:045005, is in their reference list; not opened.
- No WebGPU vocal-tract FDTD was found. A GitHub repository search for "vocal tract fdtd", "vocal tract webgpu"
  and "webgpu fdtd" found 3D/2.5D FDTD in MATLAB and CUDA (above), CHIMERA's 1D branched FDTD in WASM (landscape
  doc), and WebGPU FDTD for rooms and antennas (for example github.com/ylfeid/epidaurus, MIT; KenshiroSaito/room-echo,
  MIT), but nothing for the voice.
- This container: 4 shared CPU cores, no GPU. Node Dawn on lavapipe runs WGSL on the CPU (container-improver
  skill, section 5); it checks a kernel's correctness, not its speed.

Conclusion: real-time 2D/3D in the browser is a research project with an unknown result. **The reference stays
offline**; the browser gains from it through the 1D calibration below.

## 4. The simplification path

The 1D engine has a fixed structure (sections, junctions, a nasal branch, noise sources). Calibration fits that
structure's free parts to the reference, phone by phone, then compresses the per-phone fits into a few rules.

### 4.1 Linear part: system identification of transfer functions

For each shape s (vowel or consonant, from MRI or from the articulator model):

1. Compute `H_ref(f; s)`: the reference transfer function from glottal volume velocity to the radiated pressure
   at a far point (or lip volume velocity), and from a noise source at position x to the same output.
2. Compute `H_1D(f; s, theta)` with `src/transfer.js` (closed form, differentiable, already on WebGPU in
   `gpu-fit.js`), where theta holds the 1D model's calibration parameters.
3. Fit theta to minimise a log-spectral distance weighted by bands that matter (or by peak positions and
   bandwidths).

What theta holds, in the order to fit them:

1. **Radiation**: a reflection filter at the lips as a function of lip area (and lip protrusion): first or second
   order IIR, `R(z; A_lip)`, fitted to the piston or head radiation impedance. The prototype shows this is the
   largest single fault (section 7).
2. **Effective length and area**: a length factor per region (larynx, pharynx, oral, lips) to absorb curvature and
   the inertance of abrupt area changes.
3. **Losses**: frequency-dependent loss per section from the wall admittance (yielding walls raise F1 and widen
   its bandwidth; viscothermal losses widen the high formants). In a Kelly-Lochbaum line this is a short filter in
   each delay or a lumped filter at the glottis and the lips.
4. **Side branches**: piriform sinuses (a pair of quarter-wave branches near the glottis end), the sublingual
   cavity for /ʃ/ and /r/, the lateral channels of /l/, paranasal sinus resonators on the nose. Each is a
   short 1D branch with a three-port junction, as the nose already is.
5. **High band residual**: above about 4.5 kHz the 3D modes do not fit any 1D structure. Fit a small pole-zero
   correction filter per phone class (front vowels, back vowels, sibilants, other fricatives) on the output.

### 4.2 Noise sources

For each place of articulation (labial, dental, alveolar, postalveolar, palatal, velar, glottal):

1. In the reference, place a dipole source at candidate positions (at the obstacle, in the jet) and compute the
   transfer function to the output.
2. From recordings of sustained fricatives (and stop bursts), get the source spectrum by inverse filtering with
   that transfer function.
3. Fit the 1D source: position (section), spectrum (a 2-pole shaping filter whose peak follows the Strouhal
   number), level as `P^a A^b` with a Reynolds threshold. The engine's `CONS_KNOBS` per place already have this
   shape; the fit gives the values from physics and data, not from Whisper.

### 4.3 From per-phone fits to rules

Per-phone fits are a table (phone to theta). To move between phones, the engine needs theta as a function of the
articulator state. Two ways:

- A smooth interpolation in the articulator space (the 11 articulators of `src/articulators.js`), fitted on
  shapes sampled across that space (hundreds of reference runs: about 1 minute each for the axisymmetric
  prototype here, about 30 minutes each in 3D on this machine).
- A small regression model (linear or a 2-layer MLP, a few hundred weights) from articulator state to theta.
  It runs every 32 samples in the engine, as the articulators do now.

### 4.4 Learning procedures

- **Gradients where the model is smooth.** The frequency-domain 1D model is differentiable: diffTLM (arXiv
  2609.36737, MIT, JAX and PyTorch; landscape doc) fits area functions to audio by gradient descent, with a
  differentiable turbulence gate. Convolutional VocalTrax (arXiv 2611.17181) replaces back-propagation through
  time with a convolution. Lu and Reiss (2026), https://arxiv.org/abs/2602.13834 (abstract read), learn an area
  function and a radiation coefficient with a physics-informed Webster model. For Geckopeach: the calibration
  (4.1) is a smooth least-squares fit; use the closed form of `transfer.js` and finite differences or a JS
  autodiff; it is small.
- **No gradients: evolution strategies.** Time-domain parts (glottal coupling, collisions, noise gates) are not
  smooth. `tools/tune.py` already runs a group-relative ES against Whisper. CMA-ES is the standard choice for
  10-100 parameters; the knob sets here (18 knobs) are in that range. Use ES against the reference spectra first
  and against Whisper last, because Whisper rewards loud noise and slow speech (skill, "Tuning").
- **Learned control** (SPARC, arXiv 2406.12998: EMA features plus a neural vocoder; control-model doc part 2):
  after the acoustics are calibrated. The ceiling test says control is worth 10-15 WER points now; it is worth
  more when the tube is right.
- **Teacher-student for the source.** Run the TBCM offline over a grid of controls (lung pressure, adduction, f0
  target); fit the LF parameters (Rd, Ra, an added ripple term) that best match each TBCM pulse. The engine keeps
  its cheap LF source, but driven by physical controls. Or move the TBCM itself into the engine (its cost is
  small).

## 5. What the prototype measured (section 7) changes in the engine

These are proposals for the agent that owns `geckopeach/src/` (not changed by this work):

1. Replace the constant real lip reflection (`lipReflectionFor`) by a radiation filter with mass (the piston
   impedance or a fit to it, as a function of lip area), in `tract-core.js`, `transfer.js` and the WGSL copy in
   `gpu-fit.js` together. Then retrain the vowels and look at which vowels the shape model can no longer reach.
   Expect trouble: a physical tract that gives the engine's present formants would be about 14.6 cm long (15.8 cm
   / 1.085), shorter than any of Story's 11 MRI lengths (16.1-19.6 cm, 44 sections x the section length). The
   first training at 17.5 cm already failed for front and open vowels (engine record). The radiation load makes
   that gap about 8% larger. So the shape model needs more freedom where real speakers have it: larynx height
   (tract length per vowel), lip protrusion as its own length, a narrower front cavity for front vowels.
2. Make the radiation bandwidth rise with frequency (the radiation resistance grows with (ka)^2). The engine now
   gives F4-F7 the same bandwidth as F1, so the upper spectrum has narrow, evenly spaced peaks (skill, "Vowels and
   voice quality"). With the piston load, the radiation part of the bandwidth goes from a few Hz at F1 to 100-150
   Hz at F4-F5.
3. Keep the 1D structure: for the 11 Story vowels, a 1D line with the piston load is within 1-3% on average (at most 6%)
   of the axisymmetric 3D solution for F1-F4 (section 7). That residual fits an effective length per region; it
   is smaller than the radiation fault.

## 6. Plan, in order

| Step | Work | Cost here | Output |
|---|---|---|---|
| 1 | Radiation filter (and a wall loss, reading 5) in the 1D engine, `transfer.js` and `gpu-fit.js`; retrain vowels; widen the shape model where vowels fail; rerun `check.mjs`, the Whisper sentences and the ceiling test unchanged | Engine owner; retrain 1 min, ceiling about 1 hour | Which vowels fail? Is WER lower? Where is F4? |
| 2 | Extend the prototype: wall admittance (yielding walls) and a glottal opening, so bandwidths can be compared with real speech; a head-sized baffle; fit the loss filter | 1 day | Loss filter values |
| 3 | 3D FDTD in WGSL (Node Dawn to check against this NumPy code; real speed needs a GPU) on Story-like round sections, then on USC 3D volumes once the licence is checked | 2-4 days | Higher modes, piriform effect, sinuses |
| 4 | Fricative source calibration: sustained /s ʃ f θ/ recordings with a free licence, inverse filtering through step 3's transfer functions, fit of the per-place source | 2-3 days | Source spectra and positions per place |
| 5 | TBCM source offline; fit LF controls, or port the TBCM into the engine | 3-5 days | Interaction ripple, posterior chink |
| 6 | Then the learned control model of the control-model doc, part 2 | | |

## 7. First prototype: axisymmetric FDTD against the 1D model

### What was built

Files in `geckopeach/research/fdtd/` (https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/fdtd):

- `story2008.json`: the Story (2008) area functions (11 vowels x 44 sections) and formants, with provenance.
- `export-tracts.mjs` (run against `src/` as on master 2b583136): writes `tracts.json`: the Story areas and the engine's trained man vowels (built with
  `shapeDiameters` from `data/vowels.json`; physical area = pi d^2 / 4), with peaks and -3 dB bandwidths of the
  engine's own 1D model (`src/transfer.js`, read only) in two settings: "lossless" (closed glottis, no wall loss,
  the engine's lip reflection; the radiation is the only loss) and "engine" (the engine's defaults: glottal
  reflection 0.9, loss 0.9995 per step).
- `fdtd_tract.py`: acoustic FDTD in NumPy, pressure-velocity staggered grid in finite-volume form, either
  **axisymmetric** (r, z: exact 3D acoustics for round cross-sections, including the radiation into 3D space and
  the near field at area changes) or **planar 2D** (a midsagittal slab whose height is the equivalent diameter).
  A partly open boundary cell (open fraction beta) gives each section its exact area on a 1 mm grid. Rigid walls;
  rigid glottis driven by a Gaussian volume-velocity pulse; the lips open into a half space with a rigid baffle
  in the lip plane, impedance boundaries and a sponge layer. Output: lip volume velocity over glottal volume
  velocity, 120 ms response, exponential window of 30 ms (its 10.6 Hz is taken off every bandwidth).
- `oned_tl.py`: an independent 1D transmission line (lossless chain matrices) on the same areas, with two lip
  loads: ideal open end, and a rigid piston in an infinite baffle (exact Bessel/Struve impedance), the same load
  as the FDTD.
- `compare.py`: the tables below.

Run (about 10-25 minutes on 3 niced cores, depending on load):

    node geckopeach/research/fdtd/export-tracts.mjs > geckopeach/research/fdtd/tracts.json
    cd geckopeach/research/fdtd
    nice -n 10 python3 -I fdtd_tract.py tracts.json check.json --set check          # uniform tube
    nice -n 10 python3 -I fdtd_tract.py tracts.json results-story-axi.json --set story
    nice -n 10 python3 -I fdtd_tract.py tracts.json results-gecko-axi.json --set gecko
    nice -n 10 python3 -I fdtd_tract.py tracts.json results-story-planar.json --set story --geom planar
    python3 -I oned_tl.py tracts.json > oned-tl.json
    python3 -I compare.py .

### Check: a uniform tube

17 cm, radius 1 cm, closed at the glottis, flanged open end. Theory (end correction 0.82 a): 491, 1473, 2455,
3437 Hz.

| Model | F1 | F2 | F3 | F4 | F5 | bandwidths (Hz) |
|---|---|---|---|---|---|---|
| FDTD axisymmetric, 1 mm | 492 | 1472 | 2465 | 3453 | 4456 | 4, 17, 55, 96, 142 |
| 1D line, piston load | 491 | 1473 | 2460 | 3453 | 4452 | 3, 21, 54, 95, 141 |
| 1D line, open end | 515 | 1544 | 2574 | 3603 | 4633 | (lossless) |
| Engine 1D, `transfer.js`, closed glottis, no wall loss (lip reflection -0.907 for this area) | 515 | 1544 | 2574 | 3603 | 4632 | 32-33 at every formant |
| Engine 1D, `transfer.js` defaults (glottal reflection 0.9, loss 0.9995 per step) | 515 | 1544 | 2574 | 3603 | 4632 | 78-79 at every formant |

Two independent methods agree within 0.4% in frequency and a few Hz in bandwidth. The engine's lip has no mass,
so every formant of this tube is 4.8% high; and its radiation bandwidth is the same at every formant, where
physics gives 3 Hz at F1 and 140 Hz at F5.

Columns: "1D lossless" is the engine's own model (`transfer.js`, closed glottis, no wall loss; its only loss is the
lip reflection), "3D axisymmetric" is `fdtd_tract.py` at 1 mm. Bandwidths in the 3D columns are radiation only.
"1D engine losses" are the engine's bandwidths with its default losses. Each "f/bw" pair is a peak frequency and
its -3 dB bandwidth.

### Story (2008) MRI vowels: formants (Hz) and radiation bandwidths (Hz)

| vowel | Hillenbrand men F1-F3 | Story recorded | Story computed | 1D lossless F1-F5 (f/bw) | 3D axisymmetric F1-F5 (f/bw) | 2D planar F1-F3 |
|---|---|---|---|---|---|---|
| IY | 343 2323 3005 | 295 1923 2797 | 325 2139 2976 | 266/14 2152/4 3057/14 4150/25 4962/35 | 256/1 2100/4 2918/24 3895/96 4638/92 | 368 1774 2642 |
| IH | 429 2034 2687 | 478 1965 2688 | 413 2103 2626 | 375/16 2126/7 2717/20 4061/10 5068/5 | 362/1 2049/6 2587/21 3940/26 4841/22 | 440 1771 2509 |
| EY | 476 2090 2688 | 509 1917 2617 | 484 1887 2404 | 461/22 1994/35 2461/19 3712/12 4931/14 | 440/2 1849/25 2346/12 3597/22 4749/46 | 467 1652 2320 |
| EH | 588 1803 2604 | 659 1740 2485 | 565 1595 2200 | 562/35 1636/19 2247/15 3805/8 4309/13 | 529/2 1564/6 2167/9 3686/13 4155/33 | 503 1474 2270 |
| AE | 591 1930 2595 | 765 1724 2501 | 810 1655 2310 | 825/31 1729/31 2491/62 4334/26 4772/19 | 783/6 1612/27 2291/86 4529/96 6744/529 | 624 1535 2377 |
| AH | 621 1181 2548 | 752 1300 2698 | 593 836 3099 | 597/36 875/51 3144/11 4074/6 5032/11 | 546/3 809/3 3027/11 3917/15 4825/42 | 539 1057 2649 |
| AA | 756 1309 2535 | 715 1180 2691 | 694 942 2948 | 688/19 1048/119 3068/34 4082/26 4982/22 | 653/3 926/16 2870/67 3875/117 4729/208 | 595 1070 2547 |
| AO | 656 1023 2521 | 665 932 2814 | 557 709 3176 | 560/39 739/71 3221/9 3977/4 5062/9 | 504/3 680/2 3082/9 3865/7 4836/35 | 534 958 2626 |
| OW | 498 910 2459 | 563 835 2637 | 499 768 2421 | 494/53 791/52 2424/2 3552/3 4658/4 | 444/2 736/2 2360/1 3421/2 4513/6 | 475 1006 2242 |
| UH | 469 1123 2435 | 518 947 2355 | 477 789 2499 | 455/29 834/66 2501/2 3252/4 4289/7 | 419/2 747/2 2429/1 3144/2 4174/9 | 441 1002 2215 |
| UW | 380 992 2355 | 430 917 2087 | 314 702 2298 | 253/42 719/67 2303/2 3634/3 4291/5 | 230/1 647/1 2260/1 3540/1 4096/2 | 339 1034 2050 |

Mean (and largest) shift, 3D minus the engine's 1D (`transfer.js`, lossless), cents (100 cents = 1 semitone, about 6%), peaks matched by index: F1 -118 (184, n=11); F2 -129 (213, n=11); F3 -76 (144, n=11); F4 -52 (109, n=11); F5 -13 (599, n=11)

KL = the engine's Kelly-Lochbaum model (`transfer.js`, lossless); TL = the 1D transmission line of `oned_tl.py`.
Steps from the engine 1D to 3D (story), mean cents (min, max), F1..F4:

| step | F1 | F2 | F3 | F4 |
|---|---|---|---|---|
| TL open - KL | -2 (-11..+3, n=11) | +7 (-1..+22, n=11) | +0 (-0..+1, n=11) | -0 (-0..+0, n=11) |
| TL piston - TL open | -78 (-128..-36, n=11) | -92 (-209..-11, n=11) | -37 (-125..-0, n=11) | -26 (-84..-0, n=11) |
| 3D - TL piston | -38 (-96..-15, n=11) | -44 (-100..-20, n=11) | -40 (-56..-21, n=11) | -25 (-61..+131, n=11) |
| 3D - KL | -118 (-184..-57, n=11) | -129 (-213..-42, n=11) | -76 (-144..-33, n=11) | -52 (-109..+76, n=11) |

Planar 2D (height = diameter) vs 1D, mean |cents|: F1 243; F2 322; F3 192

### The engine's man vowels (trained shapes, 15.8 cm)

| vowel | Hillenbrand men F1-F3 (training target) | 1D lossless F1-F5 (f/bw) | 1D engine losses F1-F4 bw | 3D axisymmetric F1-F5 (f/bw) |
|---|---|---|---|---|
| IY | 343 2323 3005 | 344/15 2321/11 3005/104 4018/17 5347/16 | 38 54 127 57 | 328/2 2231/32 2617/117 3855/27 5098/66 |
| IH | 429 2034 2687 | 429/26 2032/30 2689/37 3939/12 5205/12 | 52 64 70 51 | 406/2 1906/25 2539/26 3809/23 5027/42 |
| EY | 476 2090 2688 | 476/28 2087/54 2692/59 3941/26 5129/25 | 54 87 96 61 | 449/2 1876/50 2504/32 3757/38 4904/60 |
| EH | 588 1803 2604 | 587/41 1801/56 2610/46 3901/27 5096/23 | 71 90 80 59 | 545/3 1639/25 2456/28 3736/40 4907/55 |
| AE | 591 1930 2595 | 590/33 1923/62 2601/57 3961/31 5169/30 | 63 98 95 62 | 555/3 1737/47 2432/41 3772/62 4940/97 |
| AH | 621 1181 2548 | 619/61 1183/52 2552/57 4221/13 5121/7 | 100 86 74 41 | 544/3 1073/3 2344/21 4051/12 4963/10 |
| AA | 756 1309 2535 | 751/63 1314/62 2545/50 4056/27 5260/18 | 109 106 71 50 | 670/6 1199/8 2374/32 3868/42 5038/52 |
| AO | 656 1023 2521 | 650/64 1029/62 2529/56 4285/18 5424/7 | 116 107 72 37 | 566/3 928/3 2335/23 4092/18 5209/12 |
| OW | 498 910 2459 | 497/65 913/44 2462/31 4422/7 5152/3 | 103 77 47 29 | 435/2 834/2 2328/8 4256/5 4998/2 |
| UH | 469 1123 2435 | 468/78 1125/30 2435/19 4130/5 5009/3 | 108 63 38 39 | 409/2 1057/2 2341/4 4011/2 4892/2 |
| UW | 380 992 2355 | 380/65 993/13 2359/13 4344/2 5101/3 | 93 49 29 32 | 339/1 942/1 2277/3 4207/1 4965/1 |

Mean (and largest) shift, 3D minus the engine's 1D (`transfer.js`, lossless), cents (100 cents = 1 semitone, about 6%), peaks matched by index: F1 -165 (237, n=11); F2 -141 (184, n=11); F3 -119 (239, n=11); F4 -70 (84, n=11); F5 -64 (82, n=11)

Steps from the engine 1D to 3D (gecko), mean cents (min, max), F1..F4:

| step | F1 | F2 | F3 | F4 |
|---|---|---|---|---|
| TL open - KL | -14 (-20..-7, n=11) | -11 (-15..-3, n=11) | -13 (-14..-12, n=11) | -13 (-14..-13, n=11) |
| TL piston - TL open | -109 (-159..-33, n=11) | -92 (-147..-20, n=11) | -87 (-221..-19, n=11) | -28 (-53..-2, n=11) |
| 3D - TL piston | -42 (-76..-11, n=11) | -38 (-72..-14, n=11) | -20 (-33..-5, n=11) | -30 (-43..-14, n=11) |
| 3D - KL | -165 (-237..-82, n=11) | -141 (-184..-68, n=11) | -119 (-239..-61, n=11) | -70 (-84..-50, n=11) |

### Grid convergence (Story EY and AA, 1 mm against 0.5 mm, 80 ms response)

| vowel | grid | F1 | F2 | F3 | F4 |
|---|---|---|---|---|---|
| EY | 1 mm | 440.3 | 1849.8 | 2346.9 | 3597.5 |
| EY | 0.5 mm | 442.3 | 1856.3 | 2347.9 | 3610.2 |
| AA | 1 mm | 653.6 | 926.5 | 2870.4 | 3875.4 |
| AA | 0.5 mm | 658.0 | 935.7 | 2891.6 | 3885.0 |

At 1 mm the FDTD is 0.0-1.0% (0-17 cents) low against 0.5 mm. So most of the "3D minus TL piston" step (20-45
cents mean) is not grid error. (0.5 mm took 4 minutes per vowel here at load average 19.)

### Reading

1. **The method is right.** On the uniform tube the FDTD and an independent 1D line with the same piston load agree
   within 0.4% in frequency and within a few Hz in bandwidth, and both match the textbook end correction.
2. **The engine has no radiation mass.** The step "TL piston - TL open" moves every formant down: F1 by 78-109 cents
   on average (about 5-6%), F2 by about 92 cents, F3 by 37-87, F4 by about 27. It is largest on F1 of rounded
   vowels (small lip opening: OW, UH, UW, AO) and on F2 and F3 of front vowels. The engine's reflection
   (`lipReflectionFor`, a real number between -0.97 and -0.85) has no imaginary part, so it adds no end correction.
3. **The training absorbed it.** The engine's vowels match Hillenbrand within 2% in their own 1D model. In 3D the
   same shapes come out 119-165 cents low on F1-F3 (mean over F1-F3: 142 cents, 8.5%). So the engine's 15.8 cm tube
   acts like a physical tract of about 14.6 cm plus its lip end correction. That is shorter than any MRI length of
   Story's speaker (16.1-19.6 cm). The engine record says the first training at 17.5 cm left front and open vowels
   5-14% low on all formants; with a real radiation load the gap is about 8% larger. The cause is in the shape
   model (it cannot make these formants with a human length), and the massless lip hid part of it. The effect on
   F4 (too high now: 3.9-4.4 kHz against 3.4-3.7 kHz in real men, skill) after a retrain is not known; measure it.
4. **3D adds a smaller, real step.** "3D - TL piston" is a further 20-45 cents down on average (up to 100 cents),
   from the near field at the area changes (the 44 sections are steps). The grid check shows that at most a
   third of it is grid error. A 1D model can absorb this in an effective length per region (section 4.1, item 2).
5. **The radiation bandwidths are wrong in shape.** In 3D the radiation bandwidth grows with frequency: 1-6 Hz at
   F1, and 42-97 Hz at F5 of the front vowels IY-AE. The engine's lip reflection does not depend on frequency, so
   its radiation damping does not grow: in the engine's model with no other loss, F1 bandwidths are 15-78 Hz and
   F5 bandwidths of the same front vowels 12-30 Hz (with its default losses, F1 38-116 Hz). So the engine's F1
   bandwidth is about right in size for the wrong reason (lip radiation in place of wall and glottal loss), and
   its high formants are too narrow. When the lip filter is fixed, a wall loss must be added in the same change,
   or F1 becomes too sharp.
6. **A naive 2D midsagittal grid is not a reference.** With the slab height equal to the equivalent diameter, the
   planar 2D model is 190-320 cents (mean absolute) away from the 1D line, and its bandwidths are many times too
   wide (the slab radiates as a slot). This agrees with Arnela and Guasch (2014) and Mohapatra et al. (2019): 2D
   needs an impedance correction or a depth term (2.5D). Use axisymmetric, 2.5D or 3D.
7. **The geometry is the next limit.** Against Story's own recorded formants, all the models are low on F1 and F2:
   mean F1 error -173 cents for the lossless 1D line, -286 cents for 3D, -182 cents for Story's own computation
   (peaks matched to the nearest recorded formant). More physics moves these MRI shapes further from the
   recordings, not nearer. Likely causes (not checked): the teeth are not visible in MRI, so the front areas are
   too large; wall yielding, which raises F1 of closed vowels (Story's own F1 for /i/ is 325 Hz, our lossless line
   266 Hz), is not in our models. Aalto et al. (arXiv 1208.5963) report 0.7-3 semitones between 3D resonances and
   formants of the same speaker. So the teacher needs teeth-corrected geometry and a wall model before its
   absolute formants are trusted. Its RELATIVE statements (1D against 3D on the same shape) do not depend on that,
   and they are what the calibration uses.

### Limits of the prototype

- Round cross-sections only (axisymmetric). No curvature, no asymmetric modes (the first one, (1,1), cuts on at
  1.84 c / (2 pi a), about 5.9 kHz for a = 1.75 cm, and is excluded by the symmetry), no piriform sinuses, no
  interdental spaces, no nasal tract.
- Rigid walls and a rigid closed glottis: bandwidths are radiation only (real F1 bandwidths are 50-100 Hz, mostly
  wall and glottal losses). So this compares formant positions and the radiation part of the bandwidths only.
- An infinite baffle at the lips, not a head.
- Story's area functions are one speaker; the engine's shapes are fitted to Hillenbrand means for a 15.8 cm tract,
  so the two sets are not the same tract.
- No /s/: no published /s/ area function was at hand, and the linear FDTD has no noise source model (section
  2.4). The fricative test is step 4 of the plan.
- 1 mm grid, 120 ms. Grid error at 1 mm: 0-1% low (table above).

## 8. Sources: what was opened

Opened and read (abstract or more) in this work: arXiv 1909.09585 (full), 2102.04588 (full), 1512.05811 (full
text searched), 2108.01115, 2606.13480, 1811.07435, 1208.5963, 2102.07896, 2602.13834, 2610.24490 (Kröger,
DYNARTmo: tube with nasal branch, lumped aerodynamics; abstract), 2612.07208, 1312.2950 (title), 1302.4382 (title),
2509.14479 (title), 2406.12998 and 2609.36737 and 2611.17181 (titles; read in full for the landscape doc);
GitHub READMEs of Debasishray19/fdtd-vocaltract-model, Debasishray19/VocalSim-2p5D-FDTD, echen01/diffTLM,
VPLab-USM/TBCM-code-and-example; repository metadata (licence) of TUD-STKS/VocalTractLab-dev and the others in the
tables; the Hugging Face card of emc348/usc-span-stylegan2; Voice Workshop's `mri.ts` and `THIRD_PARTY_NOTICES.md`.

Checked only in the reference lists of opened papers (bibliographic data, not content): Ishizaka and Flanagan
1972; Story and Titze 1995; Takemoto, Mokhtari and Kitamura 2010; Arnela and Guasch 2014; Speed, Murphy and Howard
2009; Mullen, Howard and Murphy 2006 and 2007; Zappi et al. 2016; Story 2008.

Not opened (host not reachable or not tried): JASA and IEEE pages, ISCA archive, the USC data host, ATR. The
aeroacoustics authors in section 2.4 are from memory. export.arxiv.org (the arXiv API) is blocked by this
environment; arxiv.org search and abstract pages work.
