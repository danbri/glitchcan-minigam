# Steps, furniture and other people on the GPU: what exists and a design

Question of the owner, 2 January 2027. State of the source on that date. The design is not built.

## What is on the GPU now
| Part | State |
|---|---|
| Ground | A height profile of 100 samples, 16 cm apart, along the walking direction (16 m); equal across. One for each body. A step becomes a ramp 16 cm long |
| Contact | Body against ground and against itself, friction .8 and .6, at most 192 contacts for each body |
| Wind | A force on the chest. No shelter behind objects |
| Objects | Up to 8 in the scene buffer, but only for vision and hearing. They give no contact force |
| Other people | None. Bodies in a batch do not see or touch each other |
| Meshes | None in the physics |

## Design, in order of use
1. **Steps and boxes.** In the contact stage, test each collider of the body (spheres and capsules) against a short list of boxes. Each hit becomes an ordinary world contact, so the solver does not change.
   Cost grows with colliders x objects; about 16 near objects for each body is a sensible first limit.
2. **Sofa.** Bake the mesh once to a signed distance field. For 2 m at 3 cm that is about 64 x 32 x 32 values, 262 KB in f32, shared by all bodies. One lookup gives the distance, and the slope gives the direction.
   Cushions: give the contact the compliance that the solver already has. Real cloth or foam deformation is a separate task.
3. **Other people, physics.** Use the same body model. Bones are about 25 capsules, and their positions are already on the GPU when that person is in the same batch. First one-way (the other person is a moving obstacle), then two-way,
   where both bodies get the same impulse with opposite sign. Two-way needs both bodies in one solve or a repeat of the contact step.
4. **Other people, pictures.** One model and its muscles can be drawn many times with different poses and builds. Full tissue for the near ones, skin on bones for the others. A person that is only an obstacle needs no network or muscles.

## How much of a place
Keep the whole room as shared fields, and for each body a list of the near objects, made on the GPU from a grid. Rooms of 10 to 20 m fit without streaming. A larger place needs tiles that follow the player.

## For training
Obstacles must also reach her senses: distance and direction of the nearest surface for feet and hands. Without that she can only react after contact. This comes after stepping.
