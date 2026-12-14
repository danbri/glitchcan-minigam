# Gaussian avatars

The [Magpie splatweb project](https://github.com/danbri/glitchcan-minigam/tree/354757ca575aaa60f0d3990f6c7de77b1c7f7d1f/magpie/splatweb)
supplied the Gaussian renderer, skinned splat compute pipeline, speech poses,
LAM loader, shared skin and seven synthetic faces.

The shared `lam-sample/skin.glb` comes from `asset/arkit/p2-1.zip` in
[aigc3d/LAM_WebRender](https://github.com/aigc3d/LAM_WebRender). The
**LAM Large Avatar Model** by aigc3d (SIGGRAPH 2025) and the supplied skin
are under the [Apache 2.0 license](Apache-2.0.txt).

Magpie generated the seven heads with the LAM model from synthetic StyleGAN2
source images. The image collection came from
[javi22/this-person-does-not-exist-10k](https://huggingface.co/datasets/javi22/this-person-does-not-exist-10k).
Magpie identifies the original generated images as public domain
(PD-algorithm) and the dataset compilation as MIT licensed. Only the
derived Gaussian parameters are shipped here.

| Magpie identifier | Character |
| --- | --- |
| tpdne-04 | Elder Harriet |
| tpdne-20 | Clerk Pell |
| tpdne-21 | Dex |
| tpdne-24 | Nuala Fenn |
| tpdne-28 | Oskar |
| tpdne-35 | Ruth |
| tpdne-40 | Mags |

Lucid Goose converts each offset PLY to a LAM1 file. It keeps 20,018
vertices in the skin's original order and maps each of the 14 Gaussian
fields into its own 16-bit range. The loader reuses the shared rig across
characters and reconstructs opacity, scale and normalized quaternions for
the GPU. The renderer uses WebGPU and local uncompressed glTF accessors.
