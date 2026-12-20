# Running lioness

[Open the study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lion.html)
or [inspect the gallop from the side at quarter speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lion.html?yaw=0&speed=0.25).

Drag to turn and pinch or scroll to zoom. Space pauses playback. Comma and full stop move
one forty-eighth of a stride at a time. The study requires WebGPU.

## Motion and limits

An adult lioness runs a rotary gallop. The right forepaw lands first, then the left forepaw.
In the first flight the back rounds and the hind feet come forward outside the forefeet.
The left hind paw lands, then the right. The back lengthens in the second flight.

This is a procedural movement study. The stride length of 4.18 m, period of 0.492 s,
contact duration of 21.2% of a cycle per paw and forelimb share of 54% are design choices.
They imply 8.50 m/s at full speed. They are not measurements from a live lion.
No animation clip is used.

* Each paw contributes a prescribed half-sine force pulse. Over a cycle their total impulse
  balances gravity. Integrating the pulses and gravity twice gives a periodic vertical movement.
  Load also compresses the pads by up to about 8 mm.
* The CPU applies spine flexion, scapular glide and a small lateral shift. The paw goals
  follow the floor during stance. Smooth curves define clearance during swing. A three-link
  inverse kinematics solution uses the lengths of the model's own bones in the sagittal plane.
  Outward motion is added separately as the paws pass. The model does not solve for muscle
  forces, collision between limbs, traction or balance after an impact.
* WebGPU applies up to four bone weights per vertex. The same pose casts the shadow.
  The metre grid moves under the tracking camera. On a slow device individual time
  steps are capped at 50 ms, so playback slows down below 20 frames per second.

## Model and licence

[Free strong lioness - 4k](https://sketchfab.com/3d-models/free-strong-lioness-4k-84d56e6cfcf247cb8fe468312f371677)
by [Pebegou](https://sketchfab.com/Pebegou) is licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
The adapted model in `lion.bin` carries the same licence. The GLB obtained through
[Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-015/84d56e6cfcf247cb8fe468312f371677.glb)
includes the credit and licence in `asset.extras`. Its three texture maps are 1024 × 1024.
The adaptation converts coordinates to metres, removes transparent eye shells,
adjusts the tail tuft and pad weights, and packs 75,414 vertices and 128,728 triangles
with the artist's texture maps. The gait and rendering code were written for this study.

## Reproduction and checks

From `lucidleangoose`, use Python 3 with NumPy for the optional asset rebuild.

```sh
python3 scripts/build-lion.py /path/to/84d56e6cfcf247cb8fe468312f371677.glb
node --test --test-isolation=none tests/lion-gait.test.js
CHROMIUM=/usr/bin/chromium LION_SHOTS=/tmp/lion node scripts/lion-browser.mjs
```

At 500 samples per stride, each paw enters the 1 mm ground band once. The greatest
difference between the lowest pad vertex and the floor during stance is 0.097 mm.
The largest horizontal change of a tracked sole vertex relative to the grid is under
0.001 mm. These checks reconstruct skinned coordinates from the packed model on the CPU.
They measure the imposed contact constraint. They do not establish biological accuracy.

The Chromium check uses Dawn with software WebGPU. It exercises playback, camera rotation,
mobile sizing and the credits dialog. With a capture directory it records twelve phases
from the side as well as the front, back, oblique and elevated views.
