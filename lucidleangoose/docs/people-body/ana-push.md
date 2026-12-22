# Push Ana: the 3D muscle body with her own mesh

22 December 2026. Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/ana-push/

This page shows the body of the 3D rummage work (`rummage/src/d3`, in progress) before the reach is learned. Nothing on the page is a
practised skill: a posture and balance reflex and a step reflex drive the muscles. Their form is designed; the numbers of the step reflex are tuned.

- **Physics:** 17 links, 31 joints, 62 muscles in opposing pairs, 74 kg, free pelvis, 240 steps each second, as WebAssembly
  (`rummage/ana-page`). The page can push, weaken or relax her. It cannot set a pose.
- **Picture:** her existing dressed mesh (`picture-house/heath-human-F.bin`) with her proportions from `scripts/heath-presets.mjs`. The solved
  links move the mesh (linear blend). WebGL, three.js r169 from `trees/vendor`. The tissue layers of the running study are not used.
- **Ground contact of the whole body** is an option of the solver (`Sim::floor`), on for this page. In practice a fall ends the trial, so it is off.

## Checks (native build)

| Check | Result |
|---|---|
| Quiet standing, 20 s | no fall; mean ground force 725.9 N, weight 725.9 N |
| Push of 11 N s, eight directions | no fall |
| Push of 14 / 18 / 22 N s | falls in 1 / 3 / 5 of 8 directions |
| Falls (pushes of 30 to 45 N s, muscles off) | she comes to rest on the ground; deepest overlap 31 mm, for a moment |

`cargo run --release --bin check3`, and `cargo test --release --manifest-path ana-page/Cargo.toml -- --nocapture`. The page was tested in headless Chromium with software WebGL, not on a phone.

The table above is with the feet fixed (step reflex off).

## Step reflex

Code: `rummage/src/d3/step.rs`. When the point where she can stop (the capture point: mass centre plus speed times a time constant) leaves the
area of her feet, she lifts the foot that gives the better landing, puts it at that point, and later brings her feet together. All of it is
torque requests to the 62 muscles. 22 numbers, tuned on GitHub CI (`ci-practice.md`).

New pushes in random directions, muscle strength 80 to 120 %, 60 trials for each size, 7 s each (`step3 rate`). "Quiet" means that she also
stands with her feet together again at the end.

| Push (N s) | Hand-set values: upright | Tuned: upright | Tuned: quiet |
|---|---:|---:|---:|
| 12 | 60 | 60 | 60 |
| 20 | 60 | 60 | 59 |
| 30 | 53 | 59 | 48 |
| 40 | 38 | 60 | 50 |
| 50 | 3 | 52 | 30 |
| 60 | 1 | 5 | 1 |
| 70 | 0 | 0 | 0 |

The tuning used pushes up to 50 N s. The set was chosen from four on these same trials, so its lead over the other three (283 to 288 of 300) proves nothing.

Faults found on the way: a step at rest from rounding (now a 2 mm margin); a sideways landing exactly at the capture point, which never stops
her (now a separate margin); a contact between two fingers with almost no free motion gave false forces up to 76 kN (now the row is soft).

## Senses panel

`ana_sense` in `rummage/ana-page/src/lib.rs` gives the senses of the bin practice (`src/d3/task.rs`, `eye.rs`) in plain units: two pictures of
12 by 9 pixels (brightness and redness, noise, one picture late), force at 8 sole points, touch in 11 zones, lean and turning of the trunk, and
length, speed and load of each muscle. The panel does not draw muscle speed or turning speed. The red ball is a body in the same physics.

**The reflexes do not use these senses.** They read joint angles, speeds and the mass centre from the simulation without noise or delay.
A next step is to give the reflexes only what she can sense. Hearing, words, breath, heartbeat, tiredness, pain and smell are not built.

## Limits

She cannot get up, or protect herself in a fall. Her parts can pass through each other. The fingers of the mesh do not move. She looks
down, because the head reflex is set for a bin in front of her. After a fall the muscles relax, because there is no reflex for lying down.

## Rebuild the page

```sh
cd lucidleangoose/rummage
RUSTFLAGS="" cargo build --release --manifest-path ana-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/ana_page.wasm ../docs/studies/ana-push/ana.wasm   # then raise ?v= in ana.js
```
