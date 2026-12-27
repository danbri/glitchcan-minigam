# Character physics on the GPU

Goal (owner, 2026-12-24): all physics of the characters runs in WebGPU shaders. The design must support several characters that act on each other, and the structures round them, all on the GPU. JavaScript stays as the reference for tests. No Rust, C or C++.

## Where it stands

| Part | Used by | State on 2026-12-24 |
|---|---|---|
| Swing of skin and clothes (`swing-gpu.js`) | Ana | shader, live |
| Tissue volume for muscles and organs (`tissue-gpu.js`) | Ana with muscles or organs shown | shader; several people and structures are built in; the shift of the nodes still comes back to the processor, because `tissue-bind.js` moves the points of the muscles there |
| `tissue/` and `flesh/` (Rust) | none | removed; `flesh` had no user, its data was never published |
| Joints, muscles, contact, balance (`rummage/src/d3`, Rust) | Ana: push, dance, bin, hands, pick | JavaScript reference for `push` done (`src/engine/characters/muscle-body/`), not yet in the app; **shader to do**; the app still uses the WebAssembly files |
| Networks and senses of the practised movements (same folder) | dance, bin, pick | **to do**: they work inside the solver loop, so they must be on the GPU too |
| Ears, beat, music (`ears.rs`, `pulse.rs`, `synth.rs`, `tune.rs`) | dance | no physics; to JavaScript |
| Hem of the clothes (`hem-swing.js`), breath | Ana | to check |
| `xpbd.js`, `whole-body.js`, `anatomy.js`, `system.js`, `wing.js` (JavaScript) | crowd, tetrapods, Crumble, Squibb, fox, loris, jellyfish | **to do** |
| `spar-physics.js`, `rooftop-stand-sim.js` (JavaScript) | sparring pair, rooftop | **to do** |
| `avbd-*.js`, `vbd-*.js`, `reflex-*.js` | Claudio, dragon studies | shaders; owner of the part: see `one-platform.md` |
| `tonguegym/` (Rust) | tongue study | to do, not in the app |

## Continue here (handover, 2026-12-24, 22:00 UTC)

Done and on `master`: the tissue volume in shaders (live), and the JavaScript reference of the body solver:
- `muscle-body/model.js`: the person (links, hinges, muscles, shapes, ranges, reach of the shoulder). `vec.js`: vectors and turns.
- `muscle-body/solve.js`: `createRoom({ people, things, shapes })`, `room.step()`. Balance, step reflex, fall, muscles, tissue at the limits, contacts and their impulses. It has rows between people, things and moving shapes.
- `node scripts/muscle-body-check.mjs 60 50 5` compares it with `docs/studies/ana-push/ana.wasm`. With pushes of 11, 30, 40, 46 and 78 N s, with steps and falls: at most 0.0001 mm difference after 1,440 steps. One step costs 1 to 2.5 ms in JavaScript.

Tested in `tests/muscle-body.test.js`: one person pushed into another, a loose ball, a solid box. Not tested: moving shapes, and steps of her own (`led`, `free`), which only the dance uses. `at` and `heading` of `createPerson` are stored but have no effect yet: people start at the same place.

Done on 2026-12-24, late: `muscle-body/solve-gpu.js`, the same steps in compute shaders, for many rooms with several people, loose things and solid shapes.
- `node scripts/muscle-body-gpu-check.mjs [stand push step fall two room]`: shader against `solve.js`, software WebGPU, one second each. Greatest difference of a joint: standing and a push 0.15 mm; two people in contact 0.36 mm; a box and a ball 1.2 mm; steps 2.7 mm; a fall 1.3 mm. Same phases of the step, same falls.
- The sine and the angle function of WebGPU are not exact enough (0.2 mm at a hand; `atan2(-0, 1)` was wrong in one driver), so the shader has its own (`turnOf`, `angle`).
- In the app: `#ana?do=push&solver=gpu`. `push.js` has both solvers behind one interface. The state comes back one or two pictures late. The words show the time of one step, measured at the start; more than 4.2 ms is slower than real time. `node scripts/muscle-body-app.mjs dist` tests both solvers in the built app.
- Not known: the speed on a phone. The rounds of a room run in one GPU thread. The WebAssembly solver stays the default until that is measured.

Next, in this order:
1. The owner opens the address above on a phone and reports the number. Below about 1 ms: make it the default and remove the WebAssembly from `push`. Above: share the work of a room between threads (find contacts and make rows in parallel for each contact, rounds by colours of the contacts), then measure again.
2. The skin, bones and clothes read the buffer of the bones, so nothing has to come back for the picture.
3. Measure many rooms at the same time (`rooms` in `createRoomsGpu`) on a real GPU: steps in a second. Then give the owner the type, hours and cost of a GPU for practice.
4. In the app: a second person, and solid shapes from a place.
5. Tests that are missing: moving shapes, and steps of her own (`led`, `free`), which only the dance uses. `at` and `heading` of `createPerson` have no effect yet.
6. People of other sizes: the Rust solver works in units of the body. In a room with several sizes, multiply the rows of a person by 1/sqrt(mass share), the speed by sqrt(mass share x size), and give each person an own time step 1/240/sqrt(size).
7. Networks and senses (dance, bin, pick, hands), then the other characters.

## Design

1. **One set of buffers for all people.** Each buffer has a part for each person; a dispatch works on all of them. The number of people is a number, not another program. The same shader runs one Ana in the page and many copies for practice on a large GPU.
2. **One list of solid things for every solver** (`surroundings.js`): ground, box, ball, capsule, each with a place, a turn, a speed, a spin and a friction value. A room, stairs, a maze or a seat is a list of them. A moving thing, such as the back of a dragon, writes its new places in the same buffer. Later in the same list: height field, and the distance field of a scene. Distance and normal come from one function, `outOf`, which a new kind extends.
3. **Contact between people** is searched between all people whose bounds touch. Each side gets its own answer from the same pair, so no person is solved before another one.
4. **No data comes back in the loop.** The solver of the joints writes the matrices of the bones; the tissue, the swing, the skin and the clothes read that buffer. Only a small state for words and sounds comes back, late.
5. **Passes that may have no work use indirect dispatch**, so a quiet body costs little.

### Joints and muscles: the next solver
- The practised movements depend on the present equations: joint coordinates, the mass matrix with implicit damping, muscle pairs with activation, force by length and speed, 240 steps a second and contact rows with friction. The shader keeps these equations, so the movements can stay. Another method (points or free bodies with constraints) would need new practice for all of them.
- One workgroup for each person: the matrix of a person fits in the memory of a workgroup, its threads share the rows of the contacts.
- Contact between two people and with loose things: the rows between bodies are solved between the rounds of each person, with the mass of each body divided by the number of its shared contacts.
- Numbers of 32 bits: the Rust solver has 64. **To be measured first**, with the JavaScript reference in both forms.

### Order
1. Tissue (done). 2. Joints and muscles, first the task `push`: standing, steps, fall. 3. Networks and senses: dance, bin, pick, hands. 4. Two people in one solver, then a seat and walls. 5. The other characters.

## Tissue: measured
`node scripts/tissue-gpu-check.mjs`, software WebGPU:
- Trunk bend, and deep knee bend without contact, two people: at most 0.02 mm between shader and reference.
- Deep knee bend with contact of the skin: mean 0.45 and 0.51 mm, most 12.4 mm at single nodes in the fold. There the nearest face changes with the rounding of the numbers. Volume and smallest cell are the same (0.970, 0.020).
- Two people pressed together by 12 mm: 7 skin nodes of each in contact, no cell turned. A box pressed 20 mm into the side: 57 nodes on it, at most 1.3 mm inside.
- The reference gives the values of the Rust solver in all seven test poses (volume, smallest cell, held nodes).
- In the app, after a push of 30 N·s: volume 1.007, no cell turned (`node scripts/tissue-app-browser.mjs dist <folder>`).
- **Not measured:** the time on a phone. The number of passes of the first guess is 1 in most steps, and at most 16 in the test poses.
- **Limits:** a person can sink at most 4 cm into another one before the contact is lost. People in one solver have the same volume and the same muscle work (`work`); their size can be different.
