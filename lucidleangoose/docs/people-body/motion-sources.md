# Motion for muscle-driven bodies

Use recordings to define tasks, contact times, balance strategies and target measurements. A source skeleton can be posed offline to extract observations. Only the muscle controller acts on the [simulated body](heath.md). Search over excitation and feedback parameters against observations. Hold the controller fixed and change a load or surface to check that the outcome can change.

## Four tested BVHs

[CMU Graphics Lab](http://mocap.cs.cmu.edu/) via Bruce Hahne’s 2010 MotionBuilder conversion. [Mirror and usage notes](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L167-L183) and [clip index](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/cmu-mocap-index-text.txt). The university server returned HTTP 503 during this check. The conversion notes quote permission for research and commercial projects. Do not sell the source clips. We keep only measurements and a reader here.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

| BVH file at the measured revision | Source frames used | Peak left/right bend difference | Minimum RMS error with linked knees |
| --- | ---: | ---: | ---: |
| [Walk 02_01](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/002/02_01.bvh) | 343 | 43.67° | 12.43° |
| [Jump and balance 02_04](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/002/02_04.bvh) | 483 | 14.72° | 2.08° |
| [Basketball crossover and shot 06_14](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/006/06_14.bvh) | 479 | 50.82° | 8.38° |
| [Jacks, twists, bends and squats 13_29](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/013/13_29.bvh) | 4,592 | 102.64° | 15.59° |

Download each linked file unchanged to a local folder. Run `node scripts/heath-mocap.mjs /path/to/folder` from lucidleangoose. The script verifies the files, omits the first synthetic T pose, and measures the unsigned angle between world-space thigh and shank vectors at 120 Hz. This geometric angle includes out-of-plane motion. The best single bend for two knees in each sample is their mean, so the lower bound on per-knee RMS error is half the RMS left/right difference. This measures the cost of linking the legs, even before imposing dynamics. It does not measure the performance of a trained controller.

Use 02_04 first for its preparation and recovery. A jump needs take-off, flight and landing. A walk needs separate legs and alternating contacts. Use 06_14 for timing a hand target. BVH gives no measured ball force, floor reaction or unique set of muscle activations.

## Other sources

* [100STYLE retargeted BVH and FBX](https://github.com/orangeduck/100style-retarget) supplies walking styles, transitions and turns. Its motion is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the authors, link the licence and identify changes. Use our own body. The included character has separate terms.
* [Fukuchi, Fukuchi and Duarte](https://doi.org/10.6084/m9.figshare.5722711.v6) recorded 51 adults at multiple speeds using force plates and an instrumented treadmill. The Figshare API returned a blank licence field during this check. Confirm terms before republishing data. [AddBiomechanics](https://addbiomechanics.org/) is another source for movement and loads. Check the origin and licence of each trial.
* [Mixamo](https://www.mixamo.com/) is useful for staging and timing. Keep raw files out of a public source tree. [LaFAN1](https://github.com/ubisoft/ubisoft-laforge-animation-dataset/blob/master/license.txt) has noncommercial terms that restrict sharing adaptations.
