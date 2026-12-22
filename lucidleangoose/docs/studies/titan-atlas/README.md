# Titan Atlas

[![A lamp moth between Squibb and Parkie in the night market](orchid-walk.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market)

**[Orchid Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market)** · [Over the awnings](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=lanterns) · [Close](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=gate) · [Onlookers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=people) · [Side](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=ground)

[Ana up close](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=ana) · [Flight suit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=flight) · [Portrait still](ana.jpg) · [Full figure still](ana-flight.jpg) · [Square still](orchid-walk.jpg) · [Close still](orchid-close.jpg)

The capture above is the [WebGPU frame at 1.1 seconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&time=1.1) at 1184 × 756 with the controls hidden. Play resumes the clock. You can pause and fly around the same pose. The question mark shows the range along the centre ray and links back to orbit.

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

## Ana follows the lamp moth · 22 December 2026

[![Ana in the lantern light](ana.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=ana)

Watch [the portrait](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=ana) for the head turn, blink and reflections on her goggles. In [the group](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=gate) watch the glove rise as the moth descends. [Full figure](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=flight) shows the stance. Append `&time=1.1` to hold the frame used for each still.

* [Ana](ana.js) wears the [Heath flight suit](../../../scripts/heath-ana.mjs) over a fitted adaptation of [Free 018 Kana Walk](https://sketchfab.com/3d-models/free-018-kana-walk-f465652729944a66aed790cd88fa0b0f) by [ddd](https://sketchfab.com/endonoriko), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Source and changes](../../people-body/heath-human.md). The market loads the existing scan, alters the face, hair, clothes and pose, and keeps the source UVs and limb weights. The costume is built on the CPU once. GPU compute poses 25,017 vertices. The key shadow, camera, reflection and contact probe use the same 41,320 triangles alongside nine SDF actors. The goggles reflect stylised lights. The soles stay planted. This is a directed response to the moth position, with no AVBD, autonomous perception or walking.
* In [browser.mjs](browser.mjs) a ray from (−0.50, 1.18, 4.00) along −Z reaches Squibb at 6.064 m at 0.1 s and Ana at 1.023 m at 2.4 s. The torso test at x = −0.89 and 2 s gives 1.011 m. All three approaches block, then allow a retreat. [Lean](../../../lean/Planet.md) covers the exact two-sided intersection calculation. The GPU uses f32 and skips near-parallel hits. Distance to clothing is unsigned because the mesh is open. Eight samples can miss a thin surface on a long move. A triangle dispatch per probe suits a single featured actor. Measure on hardware before trying a crowd.
* Early builds collided with terrain WGSL names. Frame and projection code are now shared separately. Existing Heath and terrain shaders matched byte for byte. The first render showed orange through the cowl, flat goggles and controls over the boots. Easing the wool, adding a 1024² self-shadow, changing the glass highlights and pulling back the camera improved the result. At 390 × 720 the old Close view cut Ana off. The wider one keeps all three actors in view. Checked with Chromium and SwiftShader, including a touch viewport.

## A visitor at the night market · 22 December 2026

Can the new planet camera carry the original Lucid fields and the mood of the [old Drift night market](../../img/look-market_1_stalls-vs-drift-lite-night-20261215d.jpg)? The eye should go from the enormous animal to a very small light and then to the parking robot lifting a paddle. Shift to the side and the passengers, stall lamps and train should still frame that encounter.

* [company.js](company.js) compiles the original [Squibb](../../../public/dragon/squibb.json) and [Parkie](../../../public/characters/parkie.json) fields. [settlers.js](settlers.js) dresses five people and two androids from the shared person field. All nine use Lucid's portable WGSL region tracer for the camera and its reflection. Poses are authored on the CPU. The onlookers have small gestures and fixed feet. There is no behaviour simulation here.
* [orchid.js](orchid.js) builds a new square around the Market 1 location using [the market parts](../../../src/worlds/titan-market.js). Buildings, train, light strings, stalls and moth are triangles. [lamplight.js](lamplight.js) shades the paving with a second view at 37.5% of each dimension. Contact darkening is approximate. In an early render the heart and windows broke into coloured noise. Flat material IDs fixed that. An early right-hand view hid Squibb's face behind Parkie.
* [market.js](market.js) shares the Atlas device, depth convention and probe record. The local scene switches at 125 m from the origin. You can see the switch if you fly out. There is no continuous city LOD yet. Building, lamp and counter probes use 76 boxes. Small decorations, the train and moth have no colliders. The actors share 644 live regions containing 1,627 primitives between drawing and sensing. See [proof scope](../../../lean/Planet.md). The eight-sample contact test can miss thin detail.
* Chromium with SwiftShader, held at two seconds, read 1.937–1.939 m to Parkie across two viewport sizes, 2.198 m to the teal coat, 2.474 m to an android, 1.010 m to a lamp table and 7.161 m to Squibb on separate rays. The square's centre ray moved from 8.841 m to 8.493 m between two and five seconds. The approach tests ended 12 mm past the measured surfaces. Parkie initially trapped the camera on retreat. Comparing minimum gaps across the cast fixed all six retreat tests.
* The local bundle passed 27 Node checks, six existing Atlas flight routes and the new held-frame and camera-change checks. Lean 4.36 built the 27 Planet theorems and all seven generated files matched. The theorem set covers conditional bounds, coordinate arithmetic, depth order and the integer contact decision. Shader execution and visual results still need separate tests.
* The artwork is still stylised. The people need another pass on hands, faces, cloth folds and stance. A full-resolution field view is expensive on a software adapter. The base terrain byte counter excludes the market's attachments and fields. Profile on hardware before extending this beyond the square.

## Reproduce

Run from lucidleangoose with project dependencies, Playwright Chromium and the pinned Lean toolchain. Set CHROMIUM to a system executable if needed.

```bash
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node docs/studies/titan-atlas/build.mjs --check
node --test --test-isolation=none tests/{drift-splat-sites,flight,titan-atlas,titan-market}.test.js docs/studies/titan-atlas/{settlers,ana}.test.mjs
node docs/studies/titan-atlas/browser.mjs --routes
```

After an edit, rebuild by omitting `--check`. See [the skill](../../../skills/planet-splats/SKILL.md) and [proof scope](../../../lean/Planet.md). Next, anchor stone cells across neighbouring charts, measure visual depth against probe depth at silhouettes and time the moving passes on hardware before making performance comparisons.
