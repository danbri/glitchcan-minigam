# Transferring weight across the feet

The first spatial AVBD run had a useful failure. With two feet on level
ground the rightward command moved Ana's centre of mass 42 mm and Mira2's
56 mm in three seconds. The right foot still carried only 440 of 729 N
and 739 of 1082 N respectively. A 45 N·s sideways shoulder impulse took
both past the 0.6 rad roll cutoff. The test used Chromium WebGPU with
SwiftShader, 16 sweeps and 120 Hz. The first run used an uncorrected
proportional and derivative response against the resting muscle springs.

Driving both hips harder brought Mira2 past the support and she tipped.
Shifting the hip moment and using the loaded ankle worked laterally but
Mira2 then pitched forward. Stance-knee flexion, trunk feedback and a
plantarflexor response scaled by sensed load restored sagittal support.
Releasing all asymmetry at once also failed. The foot landed too far
inward. Keep the support reference during knee extension and use a
bounded restoring moment against adduction.

After these changes, a right support request left Ana's left sole 48.9 mm
clear at three seconds and Mira2's 43.0 mm. Opposite requests mirrored.
Both unloaded legs returned and shared pressure within three seconds of
release. All 16 street profiles also lifted and returned. A 15 N·s outward
impulse during single support defeated both models. The local rotational
work and reduced Schur identities pass Lean 4.36 and Lake.

The 36 WebGPU trials include four intentional failures. The 32 other
trajectories stayed below 0.671 mm peak 3D pin gap and 0.424 mm sole
penetration (rounded). Peak lateral excursion of the supporting foot
centre in the first three seconds was 1.717 mm. The 36-person batch
took 21.75 s on Chromium SwiftShader for 240 warmup and 720 measured
ticks including per-step copies and readback. This is a software test
cost. It does not estimate a headset frame rate.

The spatial variant now feeds lateral changes in segment velocity into
the seven two-layer tissue columns. The first symmetry test mistakenly
compared the loaded thigh with the unloaded thigh. Comparing opposite
loaded sides instead, peak lateral asymmetry across the seven sites was
below 0.001 mm. Ana's peak lateral displacements for the inner and
outer layers were 0.52 and 1.06 mm at the thigh, 0.47 and 1.29 mm at the
abdomen and 0.81 and 2.43 mm at the glutes. This uses the numeric test's
default tissue support and her regional depths.
