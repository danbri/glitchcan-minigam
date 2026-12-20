# The two clothed human models on Hampstead Heath, Earth −1

[Walk in a blouse and trousers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=human) · [Run in a sports kit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=human)

## Models and rights

Both source models and the adapted meshes with textures are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

* **F** uses [Free 018 Kana Walk](https://sketchfab.com/3d-models/free-018-kana-walk-f465652729944a66aed790cd88fa0b0f) by [ddd](https://sketchfab.com/endonoriko). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-070/f465652729944a66aed790cd88fa0b0f.glb). 10,753 vertices and 19,422 triangles.
* **M** uses [MALE CHARACTER V10](https://sketchfab.com/3d-models/male-character-v10-6da835cb255146fb9efdf0bc8ae1cf09) by [prajivtv](https://sketchfab.com/prajivtv). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-001/6da835cb255146fb9efdf0bc8ae1cf09.glb). 25,586 vertices and 42,712 triangles.

Lucid Goose changes the reference posture, scale, limb alignment, shoe fit, joint weights, materials and lighting. The [asset builder](../../scripts/build-heath-human.py) reads the original geometry, normals, texture coordinates, joint weights and inverse bind matrices. It omits the animation tracks. The textures stay in their source formats. Both bodies share the [live simulation](heath-gait.md) and its limits.

Download both GLBs into one folder using the names in the links. With Python, NumPy and SciPy, run the following commands from lucidleangoose. The first command checks both SHA-256 digests and the embedded licences.

```sh
python3 scripts/build-heath-human.py /path/to/glbs
node scripts/build-heath-screen.mjs
```
