# The look of people: skin, hair and shape

2026-12-22. Owner, verbatim: "we want latest greatest new look and functionality. Skin should glow. People shoyld look like people. Lumps and wobbles and acne scars and asymmetries and hairy hair." About the orchard: "The hair is v bad."

## Who does what (proposal of the character session; the owner asked "Is it your job or codex")
| Part | Session |
|---|---|
| Skin, hair, face, hands, body shape, soft tissue: the model, the data and the shading functions | character session (Claude) |
| Scenes, lights, shadows, temporal samples, frame budget, fast SDF, WebGPU passes in the orchard and the city | renderer session (Codex) |

Rule between them: the character session supplies one module for each part, with plain WGSL and GLSL functions, buffers and a stated cost. A scene imports it and does not copy or change it. A wish or a fault goes into this file.

## Work
1. **Skin** (`docs/studies/faces/skin.js`): live since 2026-12-22. Record: [skin.md](skin.md)
2. **Hair** (`docs/studies/faces/hair.js`): single strands, live since 2026-12-22. Record: [hair.md](hair.md). For the orchard: `hair-gpu.js` (WGSL)
3. Later: body shape and soft tissue that moves (belly, cheeks, upper arm, thigh), driven by the present physics.

## Only Ana (owner, 2026-12-22)
"Suspend all characters except Ana as they are lower quality". The pages show only Ana (`SHOWN` in `docs/studies/rummage/people.js`; `EVERYONE` still has all twelve for the build scripts). No data, network or result is deleted. New practice, skin, hair and hands are for Ana only. The others return when they are as good as Ana.

## The rolled cuff at the elbow (2026-12-22)
The owner: "Limbs also look oddly attached especially her right forearm." Measured in the rest pose, the rolled cuff of the source mesh had a corner behind the elbow,
10.6 cm (right) and 9.3 cm (left) from the arm axis; the rest of the sleeve is 5 to 6 cm. When the elbow bent, the corner stood out as a point. `CUFF` in
`docs/studies/rummage/figure.js` now limits it to about 6.3 cm, from 13 cm below to 7 cm above the elbow. The solved arm did not change.
The hunch is a different fault, in the learned dance: pelvis 25 degrees and chest 11 degrees forward (medians), knees never straight.
