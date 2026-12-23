---
name: whatisdance-human
description: Work in whatisdance-human/, the kept area of human dance motion taken from old public archive films - 2D skeletons, 3D estimates, BVH files, camera and shot records, with tools that rebuild all of it from the archive.org address. Use it to add a film clip (rights check, inverse telecine, shots, pose, tracks, 3D fit, quality table), to read or draw the data, to open the BVH in Blender, or to answer "do we have motion of real dancers". Covers the rule that this data is for study only (no training, no reward, no import into the dance practice without the owner's explicit decision), the rules for real people (anonymous ids, no face points, no film pictures in the repository), the data schema, the real precision and limits of single-camera 3D, and the lessons (woven fields and not blends, 16 pictures a second, picture repair makes it worse, the MotionBERT lean, fixed tripods give no SfM depth).
---

# whatisdance-human

## What the area is for
A place to keep motion of real dancers from old films, with the evidence of where it comes from and how good it is.
Owner decision, 23 December 2026: collect and keep the data here; do not use it for learning without a separate decision.

**Rule: kept for study. No training, no reward, no import into the dance practice (`lucidleangoose/`) without the
owner's explicit decision.** An agent must not make that decision, and must not infer it from a general request.

## Rules for people and rights
- Persons have ids only (`p1`, `p2`) and only inside one shot. Do not try to identify anyone. Do not write names,
  or guesses about race, health or age. If someone looks like a child, leave out that person.
- Do not save the 68 face points. `tools/common.py` drops them before anything is written. Nose, eyes and ears stay,
  for the direction of the head.
- Do not commit the film, parts of it, film pictures, or median backgrounds. Commit the address, the sha256 and derived
  data. Pictures in the repository are skeletons on a plain background.
- Copy what the archive record says about rights. If it says nothing, write that. Do not write "public domain" as a fact.
- The data is for the study of movement, never for sexual content.
- The models have their own terms, and so has the data they were trained on. Say both in `source.json`.

## Files
`whatisdance-human/README.md` (clips and quality), `SCHEMA.md` (all fields), `data/<clip id>/`, `tools/`.

## Add a clip
Use a work folder outside the repository (`$W`); film, models and overlays stay there. `$D` is `data/<clip id>`.
1. **Rights.** Read the archive.org metadata (`https://archive.org/metadata/<item>`). Fill `source.json`.
2. `fetch.py` gets the film and the models and checks each sha256.
3. `pictures.py` finds the clean film pictures. **Look at the field pattern of a new film first**: the cadence in the tool
   (8 pictures in 15 frames, odd rows first) is that of this transfer. Print the difference of even rows and of odd rows
   between video frames for 30 frames, and write the new pattern in `E` and `O`.
4. **Shots.** Find cuts by picture difference, then look at each. Write `shots.json` with what is usable and why.
5. `cameras.py` registers each picture of a shot to one reference picture and makes the median background.
   `focal.py` gives the focal length if the camera turns. `twoview.py` looks for two positions of one place.
6. `pose2d.py --shot s01` (saves every 20 pictures, continues after a stop; `--fast` is about 2.5 times cheaper).
7. `track.py --shot s01 --list` prints the automatic tracks. Look at them on the film, then write `persons` in `fixes.json`.
8. `overlay.py` draws skeletons on the film. **Look at every range.** Write `inferred`, `guess`, `drop`, `mirror`.
   Run `track.py` again.
9. `lift3d.py`, `strip3d.py`, `bvh.py`, `check_bvh.py`, `ground_plan.py`. Check with `depth_check.py` where people touch, and with `leap.py` in a jump.
10. `verdicts.json` by hand, then `quality.py` for the table. Reject bad tracks: delete their files and say so in the table.

On a busy machine: `nice`, 2 threads, one job. `common.py` sets `OPENBLAS_NUM_THREADS=1`; without it the small 3D solves
spin and are about 100 times slower.

## Lessons
**Old film on video is often woven, not blended.** Double contours looked like blended frames. They were two fields of two
film pictures. Even and odd rows change at different frames; each field alone is clean. So the true rate was 16 pictures
a second and every picture could be rebuilt whole. Check this before any deblending.

**Picture repair made pose worse.** CLAHE, gamma and sharpening on the overexposed terrace shot all lowered the score and
the agreement of views (30 persons; numbers in the README). The model wants the picture as it is. Test with
`enhance_test.py` before you add a filter.

**Agreement is not accuracy.** `raw_spread` compares the model with itself (mirrored and shifted crops). The model can be
stable and wrong: a leg stretched behind a dancer was drawn beside the other leg with a good score. Only looking finds it.

**A good score under a skirt is still a guess.** First report said "98 % measured". With the levels seen, inferred and
guess it was 75 % seen. Report the levels.

**MotionBERT leans every body 12 to 16 degrees toward the camera**, almost constant in a shot (about 1 degree of variation).
`lift3d.py` measures it on the tall pictures and takes it out once. A loop that corrected the remaining lean again
in each round ran away to 27 degrees and bent all knees.

**Knees and toes need anatomy.** Without a rule that knees do not bend backward and toes point forward, half of the bent
knees were wrong. The picture alone does not show it.

**Two free checks of a single-camera fit.** Hands that hold each other must meet in 3D (`depth_check.py`). A jump must
fall with g, which gives the true speed of the film (`leap.py`).

**A tripod gives no depth.** In a turn, a homography explains near and far points alike. Then SfM has nothing to
triangulate. The turn does give the focal length, but the spread inside one shot (3 %) is smaller than the difference
between shots (9 %): report both. Do not make a point cloud from such a shot.

**Couples in a close hold do not work.** Partners hide each other and the tracks change person. Test 60 pictures with `--fast`,
look, and stop early.

## Limits
- The source is 640x480; a dancer is 300 to 400 pixels high; 1 pixel is about 0.5 cm; fast hands blur over many pixels.
- Metres come from an assumed body height (in `stats`), not from the film.
- Depth is an estimate. See the README for the measured errors. Do not use the 3D for joint torques or for balance studies.
- Twist of the limbs and fingers in 3D are not measured.
