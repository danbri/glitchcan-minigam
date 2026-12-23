# Body layers of Ana

Ana is a figure, not a real person. This record holds the sources, the results and the faults of her layers. The distance field has its own
record: [body-sdf.md](body-sdf.md).

## Outside sources: what came from where

Rule from the coordinator, 2026-12-23: work here must not fetch from a GitHub repository other than danbri/glitchcan-minigam, by any route. The
sources below marked "outside the limit" came in before that rule was clear to this work. Nothing new uses them. Their files stay on the branch
`wip/body-layers`, do not go to `master`, and wait for the owner's decision. All times are UTC.

| Source and address | When | What depends on it, on the branch | Licence as recorded | State |
|---|---|---|---|---|
| BodyParts3D release 3.0, STL files. `codeload.github.com/Kevin-Mattheus-Moerman/BodyParts3D` (archive of `main`, 503 MB, two requests); its README from `raw.githubusercontent.com` | 2026-12-22, 21:19 and 21:20 | `public/characters/ana-layers.bin` (bones, discs, tendons, muscles), `ana-flesh.bin`, the bone part of `ana-head-sdf.bin`; the pictures made from them; `scripts/layers/{parts,atlas,build,fit,pack,tissue}.py` are written for it | CC BY-SA 2.1 Japan (the database); MIT (the code there) | Outside the limit. Not on `master` |
| MakeHuman base mesh and targets. `codeload.github.com/makehumancommunity/makehuman` (archive of `master`, 44 MB, two requests); first 1,000 bytes of its README | 2026-12-22, 21:18 and 21:19 | The skin of the body and the underwear in `ana-layers.bin`; the outer shape of `ana-flesh.bin`; `scripts/layers/skin.py` is written for it | CC0 1.0 for the data used | Outside the limit. Not on `master` |
| `github.com/ashemag/human-atlas`: one clone, and one read of `ATTRIBUTION.md` | 2026-12-22, 23:56 to 23:58 | Nothing. Two comparison scripts ran; clone and scripts were removed on 2026-12-23. Nothing was committed | MIT (code), CC BY 4.0 (data), as its files say | Outside the limit. Removed |
| `raw.githubusercontent.com/opensim-org/opensim-models`: 386 bytes of the README, to see if the host answers | 2026-12-22, 21:18 | Nothing | Not read | Outside the limit. Nothing kept |
| `github.com/Z-Anatomy/Models-of-human-anatomy`, `api.github.com/repos/naver/anny` | 2026-12-22, 21:18 | Nothing. Both answered 403 | Not read | Nothing received |
| `huggingface.co/api/models`: one search for "anny" | 2026-12-22, 21:18 | Nothing | Not read | A list of names only |
| Python package `anny` 0.6.2 from PyPI | 2026-12-22, 21:18 | Nothing. The file was downloaded, not used | Not recorded | Not used |
| Tools: `fast-simplification`, `trimesh`, `tetgen`, `pytetwild`, `scikit-image`, `pyvista`, `pillow`, `pymeshlab` from PyPI; `libopengl0`, `libglu1-mesa` from apt | 2026-12-22, 21:24 to 22:01 | They run in the build scripts only. No part of them is in a file that we publish | Not recorded here | In use |

These hosts were blocked and gave nothing: lifesciencedb.jp, dbarchive.biosciencedbc.jp, z-anatomy.com, zenodo.org, upload.wikimedia.org.

From this repository:

| File | Use | Licence as recorded |
|---|---|---|
| `docs/studies/faces/face.bin`, `ana.bin` | Skin of the head and neck: `public/characters/ana-head-skin.bin` | See the record of the faces |
| `docs/studies/picture-house/heath-body.bin` | The new source of bones, sinew and muscles: BodyParts3D release 4.0 | CC BY 4.0, from [heath.md](heath.md). The publisher's page was not read again for this work: the host is blocked |
