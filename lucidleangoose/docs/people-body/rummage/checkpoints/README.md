# Learned networks

| File | What it is |
|---|---|
| [`policy.bin`](../../../studies/rummage/policy.bin) | flat arm, final policy after 60 minutes of practice (51.6 million control steps) |
| `flat-60min.vf` | the value network of the same run; necessary to continue that practice, not to play it |
| `ana-local.pi`, `ana-local.vf`, `ana-local.log`, `ana-local.best` | Ana in 3D: 25 minutes of lessons, then practice on 3 threads in the work container. Last line of the log: 114.7 min it 609 steps 14.97M ; practice wins 0.536 falls 0.000 grip 0.63 lift 0.233 (1405) reward 0.0249 belief error 78 mm ; from rest wins 0.61 falls 0.01 grip 0.71 ; lr 3.6e-5 kl 0.0128 std 0.25 simtime 59% |
| `ana-lesson.pi`, `ana-lesson.vf`, `ana-lesson.log`, `ana-lesson.best` | Ana in 3D: copy of the script after 25 minutes of lessons, before practice. Last line of the log: 24.9 min it 330 steps 3.04M copy error 0.698 belief error 64 mm ; script drives 15/57 ; network drives 57/345 ; share of script 0.15 |

The step reflex and the balance reflex are not networks. Their tuned values are in `rummage/src/d3/step.rs` and `world.rs`.
