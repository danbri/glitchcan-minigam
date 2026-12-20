# A recorded walk for Heath

CMU **02_01** is a single straight walk sampled at **120 Hz**. The torso axis runs from the midpoint of **LeftUpLeg/RightUpLeg** to the midpoint of **LeftArm/RightArm**. These joints are the two thigh heads and the two shoulder centres in this BVH. Pitch is the signed angle from vertical in the sagittal plane. Positive pitch means the shoulder midpoint is ahead of the hip midpoint. The horizontal displacement of the hip midpoint over the clip gives one forward direction for all frames.

| Window and source frames | Mean pitch | Pitch range | Peak to peak | Mean speed, leg lengths/s |
| --- | ---: | ---: | ---: | ---: |
| Complete recording, 1–343 | −8.09° | −10.04° to −5.21° | 4.83° | 1.410 |
| Trimmed by 0.20 s at each end, 25–319 | −8.29° | −10.04° to −6.50° | 3.54° | 1.396 |
| Two strides between matching swing events, 38–303 | −8.33° | −10.04° to −6.50° | 3.54° | 1.410 |

The cadence estimate is **108.68 steps/min**. It uses four intervals between five alternating knee-bend peaks. Peak detection uses a ±0.10 s window and a 45° minimum. The bend is the unsigned 3D angle between thigh and shank. The swing event gives step timing. It does not measure heel strike, support time or force.

Distances use the BVH's length unit. The speed is the hip midpoint's forward displacement per second divided by mean leg length, the sum of thigh and shank lengths averaged over both legs. At a leg length of 0.88 m the trimmed speed scales to **1.23 m/s**. That conversion uses Heath’s leg length. The BVH does not give a calibrated speed in m/s.

Compare Heath at a similar speed in leg lengths per second. Set the sagittal reference from its direction of travel and measure between corresponding joint centres after the start transient. Compare cadence, peak-to-peak pitch and the pitch curve across complete strides aligned by the same swing event. The mean pitch includes the offsets of the joints in the fitted BVH skeleton. Compare mean pitch only with equivalent landmarks, and also compare the modulation after removing each body's mean. This clip supplies no ground reaction forces or running reference. For instrumented sources, see the [motion survey](motion-sources.md).

## Reproduce

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Bruce Hahne converted the data to BVH. The conversion notes quote CMU's permission for research and commercial projects. [Usage rights](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L167-L185)

Download the [pinned 02_01 BVH](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/002/02_01.bvh). From lucidleangoose, run the command below with the project’s Node dependencies installed. Frame 0 is the inserted T pose and is omitted. The measured ranges are in the [reference JSON](heath-walk-reference.json).

```sh
node scripts/heath-walk-reference.mjs /path/to/02_01.bvh | diff -u docs/people-body/heath-walk-reference.json -
```
