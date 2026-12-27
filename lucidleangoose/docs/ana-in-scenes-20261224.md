# Ana in scenes: what she can touch, and what practice needs (2026-12-24)

Questions of the owner: can Ana act in the scenes that exist (Moglob, Drift City, Canary Wharf), sit on the dragon, explore a maze, fight a second Ana, or stand on shoulders in a triangle; can reinforcement learning do it; does it need more compute or a GPU? Read from the code, not tested in a scene.

## Today
| Part | State |
| --- | --- |
| Her body in physics | 74 kg, 31 hinges, 62 muscles, contact at soles and body (`rummage/src/d3/world.rs`, Rust, 240 steps a second, on the processor) |
| What she can touch | flat ground, the walls of the bin, loose objects, the apple tree. No city, no other character |
| What she does | stands, takes steps to keep her balance, reaches and lifts, picks apples, dances. No walk to a goal in the app. Falling well and getting up: `wip/fall-well`; getting up has 0 % success |
| Where she can be | two places: studio and orchard (`src/worlds/ana-places.js`) |
| Senses | tilt, soles, touch, eyes of 8 x 6 and 16 x 12 pixels |
| The scenes | `src/engine/contact.js` has footprints of buildings, trunks and stalls for all other figures; `step-surface.js` has heights of steps. Ana uses neither |

So the scenes have data that she could use, but her physics does not read it.

## The ideas, easiest first
1. **Sit on the resting dragon, as a set pose.** Needs Ana and the dragon in one picture (step 1 of `one-world-20261224.md`) and a seat that moves with his back. No practice. She cannot fall off.
2. **Maze with a planned route.** The route is ordinary path search. It needs a walk to a goal, which she does not have, and walls in her physics. **Maze by her own eyes**: also practice, because she must remember where she was.
3. **Ride the moving dragon by balance.** Contact with a moving, curved back, and thighs that hold. Practice from short, slow flights to hard ones.
4. **Two Anas spar.** The solver holds one body; it needs two in contact. Practice against copies of herself. Rules as in a sport, with limits on force and joints.
5. **Triangle of three on shoulders.** Hardest: three bodies in balance through soft shoulders, and each error adds up. First one Ana on one, held still; then the third. With two below and one on top each lower one carries about half of 74 kg.

## Practice and compute
- One free GitHub machine does about 250,000 steps of practice in a minute (with the eyes, one body; `rummage-ana.md`). There is no GPU there.
- Practice from zero failed: 5 seeds, 39 to 83 million steps, no wins from standing. Lessons first, then practice, worked. So more compute alone is not the answer; good examples (motion of people) are as important.
- Published work uses GPU solvers with thousands of bodies at a time. ASE trained on more than ten years of simulated time (https://arxiv.org/abs/2205.01906). MuJoCo Playground reports policies in minutes on one GPU for robots without her muscles (https://arxiv.org/abs/2502.08844). Only the abstracts were read.
- My estimate, not measured: 1 and the planned maze need no GPU. 3 is possible on free machines but slow. 4 and 5 need a GPU in practice.

## What follows for the replacement of Rust
Her body must leave Rust anyway (owner, 2026-12-24). A solver in WGSL that runs one Ana in the page and many copies on a GPU for practice gives both. It must read walls, steps and other bodies from the start, not only flat ground. The learned networks depend on the old physics and will probably need new practice.
