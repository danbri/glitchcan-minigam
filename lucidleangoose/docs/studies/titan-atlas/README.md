# Titan Atlas

[Rotate Titan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=aster&view=orbit) with a drag, then tap the globe to descend. The address bar keeps the selected landing coordinates. Open the name at top left to enter latitude and east longitude. The question mark shows the forward range. Drag to look, steer with the touch pad or WASD and change height with the arrows or Q and E. Tap during a descent to take control.

| Try | Look for |
| --- | --- |
| [Aster Vale](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=aster&tour=1) | Approach the ice arch, pass through the gallery and descend to the stones. |
| [Assembly Hall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=drift&view=ground) | Compare 114 simplified buildings with [Lucid Goose’s Drift City](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity). |
| [Lantern Grove](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=grove) | Fly among the glowing caps and stems. |
| [Kraken Mare](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=kraken) | Follow a fictional shoreline. The water surface counts as ground. |
| [Near the date line](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?lat=-7&lon=179.99&view=ground) | Inspect an arbitrary position with no named feature. |

Requires WebGPU. [The first valley](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/) runs on WebGL2.

## What is shared

The study reuses Drift’s geographic frame, named destinations, city plan and the Lucid Goose flight controller. GPU compute builds ground samples and a compacted ice surface. Rasterization draws overlapping opaque discs with reversed depth. Pebbles, architecture and vegetation use bounded analytic shapes. The GPU probe reads the same height function, ice field and body buffer. JavaScript handles controls, flight, cache scheduling and the response to a 96-byte readback. This is a standalone study. The main game still runs its existing renderer.

The orbit view approximates the globe with a sphere, climate and haze. A local height cache takes over near the surface. Caves and structures belong to selected destinations. They are invented, as are the stones. A change of local origin can change the small-scale layout. Projected ice samples have finite thickness error, and segment tests can miss thin obstacles. Current shading approximates stone shadows. There is no complete planet-wide volumetric hierarchy or hardware benchmark against Mote.

## Reproduce

Run from lucidleangoose with project dependencies, Playwright Chromium and the pinned Lean toolchain. Set CHROMIUM to a system executable if needed.

```bash
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node docs/studies/titan-atlas/build.mjs --check
node --test --test-isolation=none tests/{drift-splat-sites,flight,titan-atlas}.test.js
node docs/studies/titan-atlas/browser.mjs --routes
```

After an edit, rebuild by omitting `--check`. See [the skill](../../../skills/planet-splats/SKILL.md) and [proof scope](../../../lean/Planet.md). Next, anchor stone cells across neighbouring charts, measure visual depth against probe depth at silhouettes and time the moving passes on hardware before making performance comparisons.
