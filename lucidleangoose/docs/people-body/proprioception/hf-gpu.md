# The fast lab on a rented GPU (Hugging Face Jobs)

Owner approval, 2 January 2027: GPU tests, then "Spend up to 20 usd" in total. The jobs clone the public repository and need no secrets.
Setup: `scripts/hf-gpu.sh`. Speed: `scripts/ana-lab-speed.mjs`.

## Cost record
| Job | Hardware | Limit | Purpose |
|---|---|---|---|
| 1 | t4-small | 15 min, used about 7 | Vulkan works on the T4; my script then used a wrong folder, no speed result |
| 2 | t4-small | 15 min, used about 9 | Speed test, below |
| 3 | t4-small | 15 min | Speed after the recorder change |
| 4 | l4x1 | 15 min | The same on a newer GPU |
| 5 | l4x1 | about 5 min | Time of each stage |
| 6 | l4x1 | 20 min | Bodies and processes that fill the GPU |
| 7 | l4x1 | 60 min | Searches 321, 322, 331, 332 |
| 8 | l4x1 | about 10 min, stopped | Packed solver rows: no gain |
| sandbox | l4x1 | from 16:28 UTC | Shader experiments and long tests |

Calculated from list prices, jobs 1 to 8 cost about 1.60 USD. The sandbox had used about 1.80 USD at 18:45 UTC. What was learned: `skills/ana-gpu-lab/SKILL.md`.

## Job 2: Tesla T4, Vulkan driver 620.73.04
Stand 6, 2 s of quiet standing. Hip height 0.961 m and foot load as on Mesa.

| Bodies | Lanes | Body-seconds per second | Of this, GPU time |
|---|---|---|---|
| 48 | 8 | 8.2 | 77 % |
| 48 | 32 | 6.2 | 82 % |
| 240 | 32 | 15.6 | 50 % |
| 480 | 32 | 15.9 | 35 % |
| 960 and more | 32, 64 | no result in 100 s | |

JavaScript was the limit: for each body and tick the recorder kept about 1,700 numbers, and the score needs fewer than half. Correction: `decode` in `scripts/ana-fast-lab.mjs`
checks each block when it arrives and keeps only the needed fields. 48 trials on Mesa give the same results as before. Two faults in the setup, both corrected: the
variable `NVIDIA_DRIVER_CAPABILITIES` makes the service refuse the job, and `hf-gpu.sh` returned to a wrong folder.

## Jobs 3 and 4, after the recorder change
Same test. The total includes about 13 s (L4) to set up 960 bodies once, so a real search with 8 s trials is faster than the total column. "GPU" is the
simulation with its command encoding alone.

| GPU | Bodies | Lanes | Body-seconds per second, total | GPU alone |
|---|---|---|---|---|
| T4 | 240 | 32 | 19.0 | 31 |
| T4 | 480 | 32 | 23.6 | 47 |
| T4 | 960 | 32 | 23.7 | 55 |
| L4 | 240 | 32 | 33.5 | 55 |
| L4 | 480 | 32 | 39.5 | 72 |
| L4 | 960 | 32 | 45.0 | 97 |
| L4 | 4 processes of 480 | 32 | 64 to 66 together | |

- 64 lanes are not faster than 32. 1920 bodies, and 8 processes of 480, gave no result in 90 s.
- The container with 4 processor cores gives 5 to 6, so one L4 is about 11 times faster. That is about 430 trials of 9 s per minute.
- 2 s of quiet standing agree with Mesa. No falls, pushes or requests were compared on the GPU yet.
