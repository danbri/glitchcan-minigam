# Data schema

All files are in `data/<clip id>/`. Numpy files open with `numpy.load(file)`; no pickled objects.

## Picture numbers and time
- `picture`: number of the film picture, from 0, over the whole clip. This is the index to use.
- `video_frame`: frame of the archive.org video that holds both fields of that picture.
- `video_time`: `video_frame / 29.97`, seconds. Pictures are 62.6 ms apart on average.

## `source.json`
Address, sha256, what the archive record says, rights, models with address and sha256.

## `shots.json`
`id`, `from`, `to` (picture numbers, both included), `what`, `extract`, `why`.

## `fixes.json` (hand-written)
For each shot:
- `persons`: person id -> list of `[automatic track, first picture, last picture]`
- `inferred`, `guess`: person -> list of `[first point, last point, first picture, last picture]`
- `drop`: the same form; the points are removed
- `mirror`: person -> `[legs | arms | body, first picture, last picture]`; left and right are exchanged
- `range3d`: person -> pictures for the 3D fit. If it exists, a person that is not in it gets no 3D
- `touch`: `[person, side, person, side, first picture, last picture]`; hands that hold each other
- `height`: person -> assumed body height in metres (default 1.62)

## `pose2d/<shot>_<person>.npz`
T pictures, 65 points: 17 body (COCO order), 6 feet, 21 left hand, 21 right hand. Names are in `names`.
The 68 face points of the model are never saved.

| array | shape | content |
|---|---|---|
| `raw_xy` | T,65,2 | pixels in the 640x480 picture, mean of the model views, no other change |
| `raw_score` | T,65 | score of the model (not a probability) |
| `raw_spread` | T,65 | pixels; how much the views (mirrored, shifted crops) disagree |
| `clean_xy` | T,65,2 | after identity, mirror and spike repair, short gap filling and light smoothing |
| `clean_flag` | T,65 | 0 no data, 1 measured by the model, 2 filled (gap of 4 pictures or less) |
| `level` | T,65 | 0 no point, 1 seen, 2 inferred under cloth, 3 guess |
| `box` | T,5 | person box and score |
| `leg_mirror_fixed` | T | legs exchanged by the automatic test |

`level` is a judgement by eye, by ranges, not a measurement for each picture:
- **seen**: skin or a tight outline shows the joint;
- **inferred**: cloth covers the joint, but the foot or the outline is seen and the model answer is stable;
- **guess**: nothing shows the joint. Do not use it as data.

## `pose3d/<shot>_<person>.npz` and `pose3d_touch/`
| array | shape | content |
|---|---|---|
| `xyz` | T,19,3 | metres; x right, y up, z toward the camera; ground at y = 0; camera above the origin |
| `supported` | T,19 | the 2D point exists and is not a guess |
| `level` | T,19 | as above |
| `contact` | T,2 | left and right foot on the ground (estimated) |
| `stats` | text | JSON: errors, bone lengths, assumed height |

`pose3d_touch/` has the same fit with one more condition: hands that hold each other have the same depth.
Metres depend on the assumed body height and focal length.

## `ground_<shot>.json`, `cameras.json`, `cameras/<shot>.npz`
Ground plane, camera height and tilt of each shot; focal length and how it was found; `H` (T,3,3), the homography from
the reference picture of the shot to each picture, with the number of `inliers`.
`H` is NaN where the picture has 60 inliers or fewer. `start` is the first picture; `centre` is the picture centre in the reference.
`cameras.json` also holds the two-view tests between shots.

## `bvh/<shot>_<person>.bvh`
Centimetres, y up, one BVH frame for each film picture (62.6 ms). Blender: File, Import, Motion Capture, scale 0.01.
Bone lengths are constant. Twist of a limb round its own axis is not measured. Hands are not in the BVH.

## `quality.json`, `verdicts.json`
`verdicts.json` is written by hand. For each person: pictures, share of points at each level, spread, 3D errors, verdict.
