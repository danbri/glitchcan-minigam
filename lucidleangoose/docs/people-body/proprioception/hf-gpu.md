# The fast lab on a rented GPU (Hugging Face Jobs)

Owner approval, 2 January 2027: GPU tests, then "Spend up to 20 usd" in total. The jobs clone the public repository and need no secrets.
Setup: `scripts/hf-gpu.sh`. Speed: `scripts/ana-lab-speed.mjs`.

## Cost record
| Job | Hardware | Limit | Purpose |
|---|---|---|---|
| 1 | t4-small | 15 min, used about 7 | Vulkan works on the T4; my script then used a wrong folder, no speed result |
| 2 | t4-small | 15 min | Speed test |
