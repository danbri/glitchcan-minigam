# A recorded walk for Heath

CMU **02_01** is a single straight walk sampled at **120 Hz**. The torso axis runs from the midpoint of **LeftUpLeg/RightUpLeg** to the midpoint of **LeftArm/RightArm**. These joints are the two thigh heads and the two shoulder centres in this BVH. Pitch is the signed angle from vertical in the sagittal plane. Positive pitch means the shoulder midpoint is ahead of the hip midpoint. The horizontal displacement of the hip midpoint over the clip gives one forward direction for all frames.

| Window and source frames | Mean pitch | Pitch range | Peak to peak | Mean speed, leg lengths/s |
| --- | ---: | ---: | ---: | ---: |
| Complete recording, 1–343 | −8.09° | −10.04° to −5.21° | 4.83° | 1.410 |
| Trimmed by 0.20 s at each end, 25–319 | −8.29° | −10.04° to −6.50° | 3.54° | 1.396 |
| Two strides between matching swing events, 38–303 | −8.33° | −10.04° to −6.50° | 3.54° | 1.410 |

The cadence estimate is **108.68 steps/min**. It uses four intervals between five alternating knee-bend peaks. Peak detection uses a ±0.10 s window and a 45° minimum. The bend is the unsigned 3D angle between thigh and shank. The swing event gives step timing. It does not measure heel strike, support time or force.

## Pelvis height and right knee flexion

Across all samples in frames 38–303, the hip midpoint ranged from **917.91 to 977.92 mm** above the estimated ground, with a mean of 945.97 mm. Right knee flexion ranged from **8.98° to 73.40°**, with a mean of 36.10°. Zero flexion means the thigh and shank are in line.

Each stride begins and ends at peak right knee flexion. The two intervals span frames 38–171 and 171–303. At each percentage, linearly interpolate the measured height and angle between adjacent frames in each stride, then average the two strides. This gives the following values.

| Stride | Hip midpoint height, mm | Right knee flexion |
| ---: | ---: | ---: |
| 0% | 943.37 | 71.97° |
| 10% | 942.81 | 55.34° |
| 20% | 942.99 | 25.05° |
| 30% | 930.76 | 30.32° |
| 40% | 935.49 | 37.04° |
| 50% | 950.74 | 32.14° |
| 60% | 951.43 | 27.02° |
| 70% | 952.64 | 12.38° |
| 80% | 944.55 | 14.43° |
| 90% | 955.94 | 52.40° |
| 100% | 969.20 | 72.24° |

The BVH has no calibrated ground plane. Use the lowest ankle centre on either side across frames 1–343, at frame 11, as one fixed reference. Scale the vertical difference from that point to the hip midpoint by 880 mm divided by the mean BVH thigh-plus-shank length. Add 82 mm for Heath’s standing ankle height. This estimate can exceed 962 mm because the lowest ankle comes from a different frame. The averaged endpoints differ by 25.84 mm. The 60.01 mm full range includes that change in baseline, so it overstates the rise and fall within either single stride.

## Rotation and upper-arm swing

Across frames 38–303 the hip line turned through **16.57°**. The shoulder line turned through **4.98°** and the left shoulder stayed ahead. Relative twist varied by **14.56°**. The right upper arm swung through almost twice the angle of the left in this recording.

| Angle | Observed range | Mean | Peak to peak | First harmonic amplitude | Phase of fitted peak |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hip yaw | −10.30° to +6.27° | −2.34° | 16.57° | 7.01° | 104.10° |
| Shoulder yaw | −7.83° to −2.86° | −5.32° | 4.98° | 0.50° | 117.36° |
| Shoulder yaw minus hip yaw | −10.22° to +4.33° | −2.97° | 14.56° | 6.53° | 283.10° |
| Left upper arm | −28.23° to −5.77° | −16.25° | 22.46° | 8.81° | 74.24° |
| Right upper arm | −29.64° to +12.33° | −9.63° | 41.96° | 18.50° | 276.52° |

For yaw, project the line from each left joint to its right counterpart onto the horizontal plane. Measure its angle from the transverse direction perpendicular to travel. Positive yaw means the right joint is ahead. Subtract hip yaw from shoulder yaw in each frame to obtain twist. This describes motion between the two joint lines. It cannot isolate rotation at individual vertebrae.

For arm swing, project each shoulder-to-elbow vector (`Arm` to `ForeArm`) and the downward torso axis onto the vertical plane of travel. Zero means the two projections are parallel. Positive swing means the elbow is ahead of the downward torso axis. Compare these projected angles with equivalent joint positions on Heath. The rig’s clockwise shoulder angle increases as a hanging arm swings back.

The first harmonic measures the component that repeats once per stride. Each stride starts at peak right knee bend and spans 360°. Fit one sine and cosine over frames 38–170 and again over 171–302, excluding each repeated endpoint. Average the two pairs of coefficients with equal weight. The fitted arm peaks are **157.72° apart** on the shorter arc. The shoulder yaw component has only 0.50° amplitude, so its fitted phase gives little information about the timing of the observed extremes. The range and mean columns include frame 303.

## Comparing walks

Distances use the BVH's length unit. The speed is the hip midpoint's forward displacement per second divided by mean leg length, the sum of thigh and shank lengths averaged over both legs. At a leg length of 0.88 m the trimmed speed scales to **1.23 m/s**. That conversion uses Heath’s leg length. The BVH does not give a calibrated speed in m/s.

Compare Heath at a similar speed in leg lengths per second. Set the sagittal reference from its direction of travel and measure between corresponding joint centres after the start transient. Compare cadence, peak-to-peak pitch and the pitch curve across complete strides aligned by the same swing event. The mean pitch includes the offsets of the joints in the fitted BVH skeleton. Compare mean pitch only with equivalent landmarks, and also compare the modulation after removing each body's mean. This clip supplies no ground reaction forces or running reference. For instrumented sources, see the [motion survey](motion-sources.md).

## Reproduce

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Bruce Hahne converted the data to BVH. The conversion notes quote CMU's permission for research and commercial projects. [Usage rights](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L167-L185)

Download the [pinned 02_01 BVH](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/002/02_01.bvh). From lucidleangoose, run the command below with the project’s Node dependencies installed. Frame 0 is the inserted T pose and is omitted. The measured ranges are in the [reference JSON](heath-walk-reference.json).

```sh
node scripts/heath-walk-reference.mjs /path/to/02_01.bvh | diff -u docs/people-body/heath-walk-reference.json -
```
