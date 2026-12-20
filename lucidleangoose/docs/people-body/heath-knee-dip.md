# A shallow knee dip for Heath

Use frames **2364–2487** of CMU **14_20** as a reference for a dip from an already bent stance. The 124 samples span **1.025 s** at 120 Hz. The run starts at **37.8°** mean knee bend, reaches **43.7°** at **0.267 s**, and ends at **35.0°**. The hips reach their lowest point at **0.442 s**, **2.90% of mean leg length** below the start. The trunk axis stays within **18.8°** of vertical. The largest left-right knee difference is **3.32°**. A linked knee has a minimum per-knee RMS error of **1.26°** on these samples.

| Foot landmark | Maximum horizontal travel from start, % leg length | Vertical range, % leg length |
| --- | ---: | ---: |
| Left forefoot | 0.89 | 0.29 |
| Left heel proxy | 1.18 | 0.34 |
| Right forefoot | 1.28 | 0.56 |
| Right heel proxy | 0.99 | 0.78 |

Both feet stayed close to their starting positions. These are estimates of stationarity from motion data. The BVH has no calibrated floor, force plate readings, or muscle measurements. The forefoot is the BVH toe-base joint. The heel proxy is fixed to the foot at toe-base height in the rest frame, with its horizontal offset from the ankle reversed and scaled by 0.35. It approximates a rear-foot point. Knee bend is the unsigned 3D angle between the thigh and shank. Hip height is the mean height of the thigh-head joints, and leg length is the mean sum of thigh and shank lengths. The trunk axis runs from the BVH Hips to Neck.

## Use in the muscle controller

Use the peak-knee and lowest-hip times to score a short descent and recovery. Search excitation and postural feedback for the two events, including their **175 ms** separation. Judge depth and foot travel from the resulting simulation. The reference adds **5.9°** of bend from a pre-flexed stance. If the trial starts from Heath’s usual 8° stance, use the phase timing as a starting point and set the depth for that trial separately. Keep the simulation’s muscle drive and floor response active.

## Obtain and check the source

The four clips in the [first source survey](motion-sources.md) had more foot travel or knee asymmetry at comparable shallow crests. The CMU index lists 14_20 as “jumping jacks, side twists, reach up, bend over.” The extracted window follows the actor’s rise from a larger trunk bend. It isolates the next brief knee dip and recovery. There is no source pose track in the result. [CMU clip index](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/cmu-mocap-index-text.txt)

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Bruce Hahne converted the data to BVH. The conversion notes quote CMU’s permission for research and commercial projects and add no conversion-specific limits. [Usage rights](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L167-L185)

Download the [pinned BVH](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/014/14_20.bvh) as `14_20.bvh`. Run this check from the lucidleangoose directory with its Node dependencies installed. Frame numbers are zero-based in the source. Frame 0 is the inserted T pose. [Measurement JSON](heath-knee-dip.json)

```sh
node scripts/heath-knee-dip.mjs /path/to/14_20.bvh | diff -u docs/people-body/heath-knee-dip.json -
```
