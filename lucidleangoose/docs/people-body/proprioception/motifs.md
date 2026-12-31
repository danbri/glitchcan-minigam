# Seeding the muscle CTRNN

This is a one-time change of weights. [The initializer](../../../scripts/ana-motifs.mjs) has no runtime imports into Holosuite or the trainer. The network still has 494 sensor states, 120 central cells, 150 muscle outputs and the same sensor filter, activation delay and WebGPU physics. PPO may change any seeded central or motor coefficient. The groups can diverge or disappear.

## Where the 120 cells went

The indices here start at zero. Add one for the Central labels in Holosuite. A deterministic shuffle using seed 172501 scatters the new groups across the old network. Within each copy the list is in parent order.

| Cells | Initial role |
| --- | --- |
| 0–5 | Original core |
| 70, 83, 55, 96, 38, 103 | Copy 1 |
| 109, 80, 37, 91, 88, 49 | Copy 2 |
| 112, 65, 29, 116, 113, 98 | Copy 3 |
| 48 | Twelve reciprocal pairs with two slower inhibitory cells each, for bilateral shoulder, elbow, wrist, hip, knee and ankle feedback |
| 16 | Four coupled arm and leg rhythm groups with slow adaptation |
| 16 | Eight fast and slow pairs driven by body rotation, balance errors, foot loads, head motion and wind |
| 8 | Slower recurrent memory of those inputs |
| 8 | Reserve cells |

All copies use the unmodified parent as source. Two-dimensional Perlin noise perturbs sensory connections, cues, biases, time constants and recurrent weights in the copies. It also weakens the original internal loops and varies the share of each motor projection carried by the four homologues. Shares sum to one before float rounding. The new feedback and rhythm circuits add separate projections. Hidden states are nonlinear, so the resulting excitation can change even when projection sums match.

The fast pairs read sensory feedback. Their outputs terminate at muscle excitations. A common bias suppresses the rhythm during balance. Locomotion cues lift it and break symmetry. The walking replay test holds sensors constant for six seconds and measures the last four. The two legs alternate and each arm follows the opposite leg. This is evidence of a rhythmic neural response only. Walking requires a separate physical test.

## Reproduction

Run from lucidleangoose. The old checkpoint remains in git. Use a new destination. The seed operation rejects repeated initialization. The trainer revision stays pinned because the simulator and PPO code are unchanged.

```sh
git show d8e75b3c4:lucidleangoose/docs/people-body/proprioception/round-44.json > /tmp/ana-parent.json
git show 8cba62d9c:lucidleangoose/docs/people-body/proprioception/round-172.json > /tmp/ana-before-motifs.json
node scripts/ana-motifs.mjs /tmp/ana-before-motifs.json c9a3335339865cf4b4fa3b231a66ac7ba1cd5245 172501 /tmp/ana-seeded.json /tmp/ana-parent.json
node --test tests/ana-motifs.test.js
```

## Selecting the seed after round 172

The single shared learner completed 94,584 decisions. The final [round 172](stance-172.json) continued to fall. Its WebGPU landing with motifs had excessive head loads. Reducing reflex and posture readouts to one fifth and shifting the oscillators' initial asymmetry to travel cues helped, but head load still spiked on two of six comparison bodies. Repeating this transformation on the complete live round 44 checkpoint avoided that particular regression. The motor readout share of the original six went from 99.43% to 10.87% by sum of squared coefficients. The share measures wiring strength, not causal contribution.

[Paired measurements](motif-comparison.json) use the same six quiet comparison bodies as PPO selection, 14 blocks, zero exploration and no external assistance. All fell. The chosen initialization is a training restart only. The default still has to be beaten under the existing selection rules.

Both actor and critic come from round 44. The critic retains its observation coefficients, shares the original six hidden coefficients among homologues and clears values for the reassigned cells. Both Adam histories restart to avoid applying momentum to changed parameters. The single checkpoint retains the latest global counters for ticket identity and records both source digests and the decision counts at the restart. No new PPO decisions are credited to the initializer.
