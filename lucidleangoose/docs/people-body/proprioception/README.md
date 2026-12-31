# Proprioceptive muscle policy

[Inspect a live sensor](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?network=physical) · [Input units and frames](../ana-clock.md#reference-frames)

This learner starts with the deployed round 24 direct-muscle actor and 120 central cells. It adds 447 sensor channels with small nonzero input weights. The earlier 25,200 decisions predate those channels. The previous [round 44](../central-120/) increased peak digit load and reduced time to ground. It remains archived separately. Use this directory only for the 494-sensor model. Retain the actor, critic and both optimizer histories together.

## Signal checks before training

Run `npm run audit:ana-direct -- --landing` from lucidleangoose. Chromium with SwiftShader observed 32,184 new sensor values across six bodies and twelve steps. The maximum filtered error against the CPU calculation was 9.63 × 10⁻⁸. Reconstructing gravity moments from the SI link ledger gave a maximum absolute discrepancy of 2.91 × 10⁻⁶ N·m across 5,904 joint samples. The four mobile tissue coordinates all moved. Single ticks with lane reordering and grouped ticks agreed exactly. Maximum recurrent replay discrepancy over the landing trajectory was 6.38 × 10⁻⁷. Lean checked distinct coefficient addresses and row isolation for all 150 muscle pulses.

The filter comparison checks routing and numerical agreement. Only the gravity moments were independently reconstructed from the link ledger. Estimated inertial moments and specific force depend on the simulated motion. These tests establish no improvement in balance.

The same WebGPU audit also compared two copies of the reference body at reset, both with silent muscle commands. Fitting a 3 kg boot to the right foot changed the right knee gravity moment by +0.290224 N·m and its first filtered signal by +0.0241305. Both changes on the left knee were zero. This tests sided sensing in that initial posture. After motion begins both legs can respond to the load.
