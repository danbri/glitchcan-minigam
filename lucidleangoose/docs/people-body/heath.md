# Hampstead Heath, Earth −1

The [live balance rig](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html) asks what a body can do when the controller can only excite muscles. Each test starts at rest. All lengths, forces, accelerations and impulses use SI units.

## Anatomy data and permissions

BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). See the [publisher's licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [4.0 is_a OBJ download](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip).

The adapted file [heath-body.bin](../studies/picture-house/heath-body.bin) contains a musculoskeletal subset of that adult reference. We selected 576 anatomical elements, changed axes, fitted the scale to the rig, simplified individual surfaces, recalculated normals, baked local shading and added binding and material identifiers. We used no external skin. The 216,790 vertices and 214,217 triangles belong to the close view only. This reference represents one anatomy. It supplies neither a population distribution nor measured muscle mechanics. The attachments, strengths, pressure response and controller are Lucid Goose approximations.

Regenerate with NumPy, SciPy and fast-simplification 0.2.0 from the lucidleangoose directory.

```sh
python3 scripts/build-heath-body.py isa_BP3D_4.0_obj_99.zip
```

SHA-256 of the concatenated uncompressed source OBJs used, in archive order, is `6e8718d08ea37383a81a2e346c4293bcb03eac8a3a13b41c5254749d49589787`. The resulting asset is `1a3a1d753281ffe74a53af95e80f581859e140c2c40f7e5c50f4ff45f162cf0f`. The publisher's LATEST URL can change. Check the source digest when rebuilding.
