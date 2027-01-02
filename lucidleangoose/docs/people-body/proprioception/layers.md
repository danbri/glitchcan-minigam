# Her network in layers

Owner, 2 January 2027: "Build a network within the ctrnn gradually by freezing or making unit or zero the unused capacity. Use cma-es incrementally, making initially simple sensor muscle pathways and gradually adding layers like early Brooks architecture".

## Layer 0: Stand 8 needs 24 of 120 cells
`empty` in `scripts/ana-feedback-lateral.mjs` takes out each cell that no named part of the recipe uses. Its mean output in quiet standing becomes a fixed offset of the muscles.
Trials of seed 77003, 24 bodies each:

| Network | Weights that are not zero | `edges` score, falls | `reactions` score, falls |
|---|---|---|---|
| Stand 8 | 74,446 | 4.58, 3 | 7.95, 0 |
| Emptied | 1,390 | 4.53, 4 | 7.82, 0 |
| Emptied, without the local muscle feedback | 790 | 4.58, 5 | 7.77, 0 |

So the 73,000 other weights did almost nothing for her balance, and 96 cells are free. The local muscle feedback (600 weights) stays in layer 0, because it is the fastest path.

## The layers
Each layer is a search with CMA-ES over its own weights only. All layers below it are frozen. A layer starts at zero output, so the first body is the layer below. It stays only if it wins against the layer below on new trials.

| Layer | Input | Output | Acts | Weights |
|---|---|---|---|---|
| 1 `quickReflex` | For each leg its own ankle angle and rate, hip flexion angle and rate, hip abduction angle and rate, ankle inversion, foot load. One cell for each sensor with a fixed unit gain | The 17 muscles of the same leg, same weights in both legs | always, zero at rest | 136 |
| 2 `quickCatch` | Forward position and speed of the mass centre | Hip, knee, ankle, trunk and shoulder muscles; separate weights for the right leg, so a step is possible | only when the mass centre, moved ahead by its speed, leaves the middle | 154 |
| 3 steps | the one leg and step cells | | with a request, or from layer 2 | later |

Stand 8 uses no angle or rate of the hip or ankle for balance, only the knees. Layer 1 closes this gap.
Searches on the L4, from 19:25 UTC: 411 (layer 1) and 412 (layer 2), each on layer 0. Then the better one is frozen and the other is searched again on top of it.

`scripts/ana-es.mjs`, an evolution strategy over 23,000 or 82,000 weights, works but one generation takes 195 s with two searches on one GPU. It was stopped after one generation for the layers. It is useful later, when layers must be tuned together.
