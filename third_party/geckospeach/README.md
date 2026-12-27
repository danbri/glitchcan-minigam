# Geckospeach credits

The [compact voice](../../geckopeach/) and the [package](../../packages/geckospeach/) share sources. The [full notices](NOTICE) and [package licence](LICENSE) are preserved verbatim from the package. Their dist paths refer to that package. Use this map for the compact voice and keep the notices with copies, including standalone Ana previews.

| Compact file | Source and use |
| --- | --- |
| [words.txt](../../geckopeach/data/words.txt) | Reduced Carnegie Mellon Pronouncing Dictionary via cmu-pronouncing-dictionary |
| [geckospeach-core.js](../../geckopeach/geckospeach-core.js) | The LF pulse follows Neil Thapen’s [Pink Trombone](https://dood.al/pinktrombone/) via `lfShape` in [tract-core.js](../../geckopeach/src/tract-core.js). MIT notice in section 2. |
| [Man 3 data](../../geckopeach/data/) | CMU ARCTIC training and prosody, LibriTTS question pitch, vowel fits from Hillenbrand et al. via phonTools. See sections 3–5 and the [data builder](../../geckopeach/tools/make-compact-data.mjs). |

The [experimental maxillary branch](../../lucidleangoose/src/engine/ana/sinuses.js) uses original analytic shapes and a midpoint discretisation of acoustic mass, resistance and compliance. The numerical seed is an estimate. Its variables are distinct from the voice training data.

## Design reference

[Glassvoice](https://glassvoice.pages.dev/) by Nicholas LoCascio builds on Jameson Hodge’s Chimera. We inspected the [moving tract equations](https://github.com/nicholaslocascio/glassvoice/blob/329b6b18099d688f94c659a48200c6c0b731bd3c/crates/biomechanics/src/moving3d.rs) for how geometry, pressure and airflow interact. No Glassvoice or Chimera source, weights, MRI data or audio were imported for this change. If incorporating their code, retain [both MIT credits](https://github.com/nicholaslocascio/glassvoice/blob/329b6b18099d688f94c659a48200c6c0b731bd3c/LICENSE) and check each data licence separately.
