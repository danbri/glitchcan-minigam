# Push Ana: the 3D muscle body with her own mesh

22 December 2026. Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/ana-push/

This page shows the body of the 3D rummage work (`rummage/src/d3`, in progress) before the reach is learned. Nothing on the page is a
practised skill: a posture and balance reflex drives the muscles.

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
| Falls (pushes of 30 to 45 N s, muscles off) | she comes to rest on the ground; deepest overlap 13 mm |

`cargo run --release --bin check3`, and `cargo test --release --manifest-path ana-page/Cargo.toml -- --nocapture`. The fall row was measured before
the muscles relaxed automatically after a fall. The page was tested in headless Chromium with software WebGL, not on a phone.

## Limits

She cannot step, get up, or protect herself in a fall. Her parts can pass through each other. The fingers of the mesh do not move. She looks
down, because the head reflex is set for a bin in front of her. After a fall the muscles relax, because there is no reflex for lying down.

## Rebuild the page

```sh
cd lucidleangoose/rummage
RUSTFLAGS="" cargo build --release --manifest-path ana-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/ana_page.wasm ../docs/studies/ana-push/ana.wasm   # then raise ?v= in ana.js
```
