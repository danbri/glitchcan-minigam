# Can PPO refine Ana's CTRNN?

1 January 2027. This follows the [independent review](ana-independent-review-20270101.md). Papers were read in part: abstracts, methods and training details.

## Judgement

PPO can refine this network in principle. The present setup gives it little chance. The evidence does not blame the network: recipe 201 is the same CTRNN with other weights, and it holds 4.5 times as long and responds to pushes. The problem is the search.

- **Experience.** 635,208 decisions through round 1028. [MuscleMimic](https://arxiv.org/abs/2603.25544) used PPO with 16,384 parallel bodies, and 1.2 billion steps for a 354-muscle body. That task is larger and has reference motion, so this is a scale, not a target. At the recorded 158 body-steps/s on a GitHub CPU, 100 million steps need about 7 days.
- **Exploration.** In [96 paired trials](proprioception/host-credit.md), no explorer had a better total return than its quiet control, although 57 held longer. The noise and its variation cost hide the useful changes.
- **Objective.** That record also shows that the 14-block reward prefers rounds 1016 to 1028 to round 980, although they hold for less time. More practice on this reward can make the hold shorter.

## Related work

| Work | Use for Ana | Caution |
| --- | --- | --- |
| [Reflex-Informed RL](https://arxiv.org/abs/2609.11733), 2026 | Closest pattern. A fixed reflex layer, and a policy that changes only four of its parameters. Compared with direct muscle RL and with a CMA-ES reflex controller. | 18-action walking model. MPO, not PPO. |
| [Whole-body standing and falling](https://arxiv.org/abs/2506.09383), CoRL 2025 | Closest task, 700 muscles. The authors report that their RL policies still failed at stable standing after more than one day. A sampling planner succeeded. | Baselines were DynSyn and SAC, not PPO. The planner sets joint targets, which Ana's live controller must not use. |
| [Proprioceptive reflexes in perturbed standing](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7485384/) | Muscle force and length reflexes with a centre-of-mass dead zone. A source for feedback structure and delays. | Sagittal-plane model, nine muscles per leg. |
| [Lattice](https://arxiv.org/abs/2305.20065) | Noise in the latent state, correlated across muscles and time. Has a PPO version and a valid likelihood. | Independent noise was better on its pose tasks. Standing may be similar. Test it. |
| [DEP-RL](https://arxiv.org/abs/2206.00484), [natural walking](https://arxiv.org/abs/2309.02976) | Exploration for redundant muscles. Effort cost increases only as performance improves. | Off-policy MPO. Training curves extend to about 10^8 iterations. |
| [PPO balance study](https://arxiv.org/abs/2308.04462) | Uses PPO with a musculoskeletal balance model. Evidence that PPO can do the task class. | Separate motion and muscle networks. |

## Proposed test

Keep the muscle-only interface. Use the same start (recipe 201), simulated time, bodies and pushes, and at least three seeds for each method.

1. **A:** CMA-ES or another evolution strategy on the existing recipe gains.
2. **B:** PPO on a small correction: 8 to 16 latent signals through fixed muscle groups, with Lattice-type noise. The other weights stay frozen.
3. **C:** the present dense PPO, as the control.

Score time upright after unseen pushes, and the live minus frozen-command difference. Report head impact separately. Continue trials past the fall. Write the budget before the run. If C does not improve and A or B does, stop dense PPO. If none improves, examine the body, contacts and delays. Release the dense weights only after stable standing.

The unproved point is physical feasibility: no controller has yet kept this body standing. An offline sampling planner could test that, without any use in the live controller.
