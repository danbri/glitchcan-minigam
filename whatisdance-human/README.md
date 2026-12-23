# whatisdance-human

Motion of real dancers, taken from old public archive films: 2D skeletons, 3D estimates, BVH files, camera records.

**Rule: kept for study only. No training, no reward and no import into the dance practice without the owner's explicit
decision.** Persons have anonymous ids. Do not try to identify anyone. The data is never for sexual content.

- How to work here, how to add a clip, lessons: [skill](skills/whatisdance-human/SKILL.md)
- All fields: [SCHEMA.md](SCHEMA.md)

## Clip `gould-1028-lawn-dancing`
Source: https://archive.org/details/0804_Gould_can_1028_Lawn_Dancing_09_13_29_00

**Rights.** The archive.org record has the collection "prelinger" and the date 1920. It has no licence field and no rights
field. This file does not say what the rights are. The film and pictures from it are not in this repository: only the link, the
sha256 and derived data. The pose models are labelled Apache-2.0 on their pages; the data they were trained on can have
other terms ([source.json](data/gould-1028-lawn-dancing/source.json)).

![three dancers, shot s04](data/gould-1028-lawn-dancing/pictures/s04.gif)

Left: 2D. Right: the 3D estimate in a view that turns. Thin lines are inferred under cloth. More:
[s02](data/gould-1028-lawn-dancing/pictures/s02.gif), [s01](data/gould-1028-lawn-dancing/pictures/s01.gif).

### Pictures and time
The video is 640x480 and holds 2670 film pictures, woven as fields: 8 film pictures in 15 video frames. Thus 15.98 film
pictures for each second of video. The tools rebuild every film picture whole, without blends.

### Quality of each track
| track | pictures | body seen / inferred / guess / none % | feet seen % | hands seen % | spread px | size px | 3D pictures | 3D picture error px | verdict |
|---|---|---|---|---|---|---|---|---|---|
| s01_p1 | 88-178 | 86 / 12 / 2 / 1 | 76 | 98 | 0.99 | 390 | 88-178 | 2.2 | good 2D; 3D of the legs is not reliable in depth: the knees stay bent in the side view; feet are out of the picture for part of 94-146 |
| s02_p1 | 188-298 | 75 / 23 / 0 / 2 | 92 | 92 | 1.17 | 296 | 196-296 | 2.56 | usable; arms partly hidden by the veil |
| s02_p1b | 312-545 | 60 / 19 / 0 / 22 | 62 | 57 | 1.62 | 296 | 320-468 | 3.01 | usable to 468; weak after that (2D only, many gaps) |
| s02_p2 | 189-550 | 73 / 23 / 0 / 4 | 92 | 84 | 0.83 | 322 | 190-540 | 2.1 | good to 531; then the legs are out of the picture |
| s02_p3 | 189-527 | 68 / 21 / 1 / 10 | 84 | 68 | 1.19 | 282 | 190-527 | 2.4 | usable; veil hides the arms at times |
| s04_p1 | 562-771 | 75 / 22 / 3 / 0 | 87 | 100 | 1.16 | 330 | 562-767 | 1.15 | good |
| s04_p2 | 562-803 | 71 / 19 / 7 / 3 | 51 | 95 | 1.29 | 327 | 562-778 | 1.98 | good; legs before 612 and in 677-718 are a guess |
| s04_p3 | 562-792 | 59 / 18 / 0 / 23 | 74 | 73 | 1.6 | 306 | 562-709 | 1.71 | good to 709; no data 710-756; 2D only after 757 |
| s05_p1 | 808-862 | 83 / 12 / 0 / 6 | 45 | 94 | 0.67 | 202 | no |  | good 2D, short; sits and then stands up; 3D was not tried |

- "Seen, inferred, guess, none" is a judgement by eye for ranges of pictures, not a measurement of each point.
- "Spread" is how much mirrored and shifted views of the same picture disagree. It is agreement of the model with itself,
  not accuracy. There is no ground truth for this film.
- "3D picture error" is the median distance between the 3D joints, drawn back into the picture, and the 2D points. The 90th
  percentile is 4 to 12 px.

**Rejected:** the woman in the flounced dress in s05 (often not detected, legs hidden). The couples in s08: partners hide
each other and tracks change person (pictures 1428 to 1487 tested). Pose was not run on the couples in s07, s09, s10 and
s11: same place and same occlusion. The wedding (s06) has no dance. All shots:
[shots.json](data/gould-1028-lawn-dancing/shots.json).

### Precision
- A dancer is about 280 to 390 pixels high. One pixel is about 0.5 cm for an assumed height of 1.62 m (s01: 1.72 m).
- Across and up, visible joints agree to about 1 to 2 px (0.5 to 1 cm) with themselves. The true error is not known.
- **Depth is much worse.** In s04 dancers hold hands. In the free 3D fit those wrists are 14 to 23 cm apart in depth.
  `pose3d_touch/` makes them meet (2 cm left). For this, shoulders move 3 to 5.5 cm and elbows 3 to 9 cm.
- The feet slide 3 to 7 mm in each picture while they are on the ground.
- The legs of s01 are not reliable in depth: the knees stay bent in the side view.
- In the BVH, wrists are 2 to 3.5 cm from the 3D points, because bone lengths are constant. Knees and ankles are within 0.3 cm.
- Metres come from the assumed heights and the focal length. A focal length of 1250 instead of 1354 px moves all dancers of
  s04 0.55 m nearer or farther, but the body joints only 0.2 cm. A tilt of 0 or 3 degrees instead of 1.5 moves the joints 0.5 to 0.7 cm.

### Example: a leap, and the speed of the film
In s04, `p2` leaps at pictures 734 to 740. A body in the air falls with 9.81 m/s². The fall in the 3D data thus gives the
true speed of the camera, for an assumed height of 1.62 m:

| pictures | from the hips | from hips and shoulders |
|---|---|---|
| 735-739 | 17.7 /s | 16.2 /s |
| 734-740 | 14.5 /s | 15.1 /s |
| 733-741 | 15.2 /s | 15.4 /s |

Six fits give 14.5 to 17.7 pictures a second. The video plays 15.98, so video time is near real time. This is an estimate: 5 %
error in the height is 2.5 % in the speed. A second leap (`p1`, 747 to 751) gives 15.4 and 16.2; wider ranges of
that leap fit badly (rest 2 to 3.5 cm, 17.6 to 22.7 a second) and very short ones have no check.

### Structure from motion: no depth in this film
- **Inside each shot** the camera stands still or turns on a fixed support. One homography explains near and far points.
  There is no parallax, so SfM can give no depth.
- **Between shots**, s01 and s05 show one place, and s07 to s11 show another. Eight pairs were tested. The camera did not
  move enough between them: where a two-view solution was possible, the median angle between the rays is 0.04 to 0.1 degree
  and few points lie in front of both cameras. **No point cloud was made.**
- The turn does give the **focal length**: 1238 px (s05), 1267 (s10), 1344 (s02), 1354 (s04). The spread inside a shot is about
  2 to 3 %, but the shots differ by 9 %. Either the error is larger than the spread, or the lens was not the same.
- The tilt, 1.5 degrees, is an estimate with an error of about 2 degrees. The camera is then 1.1 to 1.4 m above the ground.
- What can be justified is one ground plane with the paths of the dancers:

![plan of the ground](data/gould-1028-lawn-dancing/pictures/ground_plan.png)

### Picture repair was tested and not used
Shot s02, 30 persons. More score and less spread is better.

| picture | score | spread, % of height | good points | hand score |
|---|---|---|---|---|
| **as it is** | **0.620** | **0.58** | **0.882** | **0.466** |
| CLAHE | 0.593 | 1.14 | 0.827 | 0.444 |
| gamma 2.2 | 0.614 | 0.60 | 0.859 | 0.460 |
| gamma and CLAHE | 0.596 | 1.09 | 0.818 | 0.448 |
| unsharp mask | 0.595 | 0.86 | 0.849 | 0.442 |
| woven video frame | 0.565 | 1.44 | 0.780 | 0.369 |

### Not checked
- No ground truth: nobody marked joints by hand to measure the model.
- The overlays were looked at on samples, about every 7th picture in s02, not on every picture.
- The BVH was read by a separate small parser, not in Blender.
- `pycolmap` was not run: the homography tests already show that there is no parallax.
- The full rebuild from the address was not run again from an empty folder in one go.

## Rebuild
Work outside the repository; the film and the models stay there. The order of the tools is in the skill.

    cd <work folder>
    python3 <repo>/whatisdance-human/tools/fetch.py --work . --clip <repo>/whatisdance-human/data/gould-1028-lawn-dancing
