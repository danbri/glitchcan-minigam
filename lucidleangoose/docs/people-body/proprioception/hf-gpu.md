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
