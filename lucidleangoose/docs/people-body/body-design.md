# Design of a body in words and tape measures

Made on 24 December 2026. The owner asked for a panel for character designers, casting directors and art directors. It shows what an observer sees, and it calculates the numbers inside the model itself.

- Live: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=push&view=whole&panel=design
- By hand: Layers, then "Design the body".

## What a person can change

| Group | Control | Unit |
|---|---|---|
| Overall | Muscle, Waist (straight to curved), Weight carried (upper body to legs) | -200 to 200, 0 is the present body |
| Overall | Body fat, Frame | -100 to 300 |
| Parts | Bust, Waist, Belly, Hips, Thighs, Calves, Upper arms | cm on a tape |
| Parts | Buttocks (flat to round) | -200 to 200, at the same hip size |

The ranges were doubled on 24 December 2026, on the owner's direction. Body fat, frame and the tape controls grew only at the heavy end, because the light end is already near the least adult girths. The bust goes from 85 to 133 cm (1.8 times the first range): above that the solver was not stable. The panel shows each side as a share of its own end; the link keeps the numbers.

The outer clothes go away when the panel or "Edit body", "Edit SDF" or "Edit toes" opens, and come back as they were when it closes (`keepWorn`, `wearAgain` in `src/person-panel.js`).

There are six body types to start from, undo, a comparison with the first body, and a link (`shape=soft.40_waist.-30`; parts are mm added to what the overall controls ask for).
The row of figures shows weight, body fat, waist to hips, bust, waist and hips, each with its change.

## How it works

1. **Wanted girths.** Each overall control adds millimetres to nine girths (`WAY` in `src/engine/characters/body-design.js`). These amounts are designed by hand; no survey gives them. A part control adds its own millimetres.
2. **Solver.** `solve()` changes the numbers of `skinShapes()` until a tape round the shapes reads the wanted girths, to about 1.5 mm. One part changes alone: the others move less than 4 mm.
3. **Tape.** `body-tape.js` cuts the distance functions in JavaScript. It agrees to 4 mm with the stored measurement of the finished skin (`ana-measures.json`).
4. **Picture.** `reshape()` gives the shapes to the GPU; the corners of the cage go to the new surface. With another body than the first one, all corners move (bit 32 of the parts, `suit-body.js`). Before that, corners of arms, legs and chest that "the bones place well" stayed where they were, so limbs did not change and the chest got a corner.

Another figure gets the same panel when its world has `openDesign()` and `bodyDesign` in the form of `src/engine/ana/design.js`. `src/design-panel.js` names no part of a body.

## Limits

- Every end of every control stays an adult body: not more than 2 sd below the means of [adult-measurements.md](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/adult-measurements.md) (`tests/body-design.test.js`).
- Head, hands, feet, height and bones stay. Neck, wrists and ankles keep their size, because the parts join there.
- Clothes, the fat layer and the muscle layer keep their first size. So a dressed figure looks the same with every design.
- At the far end of body fat the forearm goes into the hip and leaves a dent, because the arms do not make room for a wider body.
- Muscle changes size, not how sharply a muscle shows: the fine surface is stored in blocks of the first body. A sharp result needs a new bake (`node scripts/sdf-body/cage.mjs 34 skin`).
- Weight is the first body (71.3 l, taken as 71.3 kg) plus the change of volume. Body fat is the tape formula of Hodgdon and Beckett (1984) for women. The formula does not see muscle.
- A change of the design replaces changes of single shapes that were made in "Edit body".

## Checks

- `node --test tests/body-design.test.js`
- `node scripts/body-design-browser.mjs app`: the panel by touch on a phone and on a wide screen.
- `SHOTS=Slim,Full node scripts/body-design-browser.mjs app <folder>`: pictures of body types, underwear on.

One step of a slider takes 7 to 10 ms on the computer of this session, without the picture. It is not measured on a phone.
No independent reviewer has judged the body types yet.

## The body is soft (2026-12-24)

Until 2026-12-24 nothing could swing: each point of the skin went where the bones put it. Now the volume of tetrahedra under the skin moves skin, underwear and clothes behind the bones, and a design changes it: deeper tissue swings further and slower. Rule, values and limits: [The swing of the soft body](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/body-sdf.md).

The clothes follow a design since the same day: `garments.md`, "Clothes on another body".

## The body of the start (2026-12-24)
On the owner's direction Ana starts with a design, not with the body before any design: `soft.35_muscle.200_build.25_curves.-160_balance.-200_bust.32_waist.-71_belly.-122_hip.22_seat.-85_thigh.53_calf.105_upper.-2`. It is in `src/engine/ana/start-body.json` with its solved numbers, so the page does not solve at the start. For another start body: `node scripts/start-body.mjs <design>`, then `node scripts/garments/start-file.mjs`.

| | Before | Start now |
|---|---:|---:|
| Bust, waist, hips, cm | 93, 78, 106 | 108, 84, 102 |
| Thigh, calf, upper arm, cm | 64, 38, 30 | 70, 52, 41 |
| Weight, estimate from the volume | 71 kg | 84 kg |

- Zero of each control is still the body before any design, so links with `shape=` keep their meaning. `shape=soft.0` gives that body.
- "As at the start" and "Compare" use the start body. Muscle and "Weight carried" stand at the end of their ranges.
- The hips read 1021 mm where the design asks for 1005: the control of the hips is at its lower limit.
- Her physics still has 74 kg and the first limbs. The layers of fat and muscles keep their first size.
