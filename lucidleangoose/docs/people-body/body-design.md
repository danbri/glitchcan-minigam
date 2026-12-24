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

## Why nothing wobbles

The skin is not a soft material. Each point goes where the bones and the breath put it at that moment. It has no mass, no speed and no spring, so nothing can move on after the bones stop. A larger girth makes a larger form with the same rule.

A soft volume does exist (`tissue.js`, 22,913 cells, [record](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/body-sdf.md)). Four things keep it from the skin:

1. It moves muscles and organs only. The corners of the skin (`place` in `src/engine/ana/suit-body.js`) do not read it.
2. It was made from the first body of 72 kg. A design does not change its size or its weight.
3. Its swing is that of a calf in runners for all regions: 10.5 Hz, a tenth left after 83 ms, 12 mm at most. A larger, softer mass is slower and swings for longer.
4. The shirt and trousers are fitted to the first body. Only their free edges swing.

A repair in this order: the skin takes the shift of the soft volume; mass, stiffness and damping by region, from the thickness of the fat in the design; then the clothes follow.
