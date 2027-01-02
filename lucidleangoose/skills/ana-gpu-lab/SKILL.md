---
name: ana-gpu-lab
description: Run Ana's WebGPU body simulation fast, without a browser, on a rented Hugging Face GPU (jobs or a sandbox) or on Mesa in the cloud container. Use for CMA-ES or later PPO searches on a GPU, trials per minute, a slow shader stage, Node with Dawn, Vulkan on an NVIDIA container, GPU-resident rollouts, costs, short-trial scoring, or when a GPU is only a few times faster than a CPU. Gives setup that works, measured causes of slowness, ideas that did NOT help, tool faults and the order of checks before a result goes live.
---

# Ana on a rented GPU

Read `ana-holosuite` first for the owner's rules on control and publishing. This skill is about speed and operation. All numbers: 2 January 2027, Nvidia L4, engine at 240 Hz.

## State of the speed
Unit: seconds of body movement per real second. A short trial is 2.4 s.

| Version, one L4 | Body-seconds per second | Short trials per minute |
|---|---|---|
| First version | 45 | 1,100 |
| Recorder with less memory, bodies reused | 66 | 1,650 |
| The same, 4 processes | 101 | 2,500 |
| Whole trial on the GPU, one process | 118 | 2,961 |
| The same, solver velocity in workgroup memory, 32 lanes | 163 | 4,077 |
| Cloud container, 4 cores, Mesa | 5 to 7 | about 170 |
| Before, Chromium with SwiftShader, 6 bodies | 0.72 | about 18 |

These numbers are **throughput**: all bodies added together. The speed of one body is a different number: divide by the number of bodies. On the L4, 48 bodies run at 0.36 of real time each, and 960 bodies at 0.17 each.
In Chromium 6 bodies ran at 0.12 each. So a GPU gives many more trials, but one trial is only 1.4 to 3 times faster. For a live page the speed of one body counts; for a search only throughput counts.

## What made it slow, in the order of effect
1. **JavaScript between blocks.** Each 0.1 s the lab uploaded and read back 160 KB for each body, and the GPU waited. Pushes, wind and requests are known before the trial, so `scripts/ana-rollout.mjs` puts
   all blocks in one queue, makes the checks and the selection in WGSL, and reads back once. Checked: 276,480 values bit-identical to the full recorder.
2. **`var<private>` arrays with a computed index.** NVIDIA puts them in slow memory. The contact solver reads and writes its velocity array about 65,000 times per body and tick, one after the other.
   `var<workgroup> velocity:array<f32,nd*lanes>` made the stage 1.75 times faster (`SHARED=1`). On Mesa the same change is slower, so it is a switch.
3. **One body per workgroup in serial stages.** A vector unit then works at 1/32. Use one body per lane (`lanes`, stages `factor`, `gather`, `integrate`).
4. **Building bodies.** 8 to 12 ms each. Model and start pose depend only on the condition, so they are kept. 256 fixed variants serve all generations. They differ from the first body in 28 KB of 1.8 MB.
5. **A network for each body, uploaded for each body.** 380 KB each. Upload once for each candidate and let the GPU copy it to the rows.

**How to see it:** `STAGES=1` prints the GPU time of each stage. Compare 32 bodies with 960. If the time is almost equal, the stage waits for a serial chain of memory accesses, not for arithmetic.
`nvidia-smi` says "100 %" in that case too, so look at the power: 47 W of 72 W meant waiting.

## Ideas that did not help (do not repeat)
- Packed solver rows read four at a time, to break the chain of addresses in storage buffers: no gain (4.1 s before, 4.5 s after). The private array was the limit.
- Dawn without bounds checks (`TOGGLES=disable_robustness`): no gain.
- 64 lanes in place of 32: no gain. With the workgroup array, 32 is a little faster.
- More than 4 processes: the sum does not grow.

## Next speed steps
`integrate` is still about half of the GPU time and `factor` about a fifth; both are serial in a body. Give one subgroup to each body: the 16 to 32 entries of a row in parallel, then `subgroupAdd`.
The sums change order, so it needs the paired check, not bit equality. Scoring in WGSL is small in comparison.

## Operation
**Variables:** `DAWN` path of `webgpu/index.js` (npm `webgpu@0.6.2`), `VK_ICD_FILENAMES`, `BATCH` bodies, `LANES` (32 on NVIDIA, 8 on Mesa), `SHARED=1` on NVIDIA, `LAMBDA`, `STAGES=1`.

**Job** (best for searches): tool `hf_jobs`, `image: node:24-bookworm`, `flavor: l4x1`, `detach: true`, always a `timeout`. Command: clone with `--depth 1 --filter=blob:none --sparse`,
`git sparse-checkout set lucidleangoose`, `npm ci --ignore-scripts`, then `bash scripts/hf-gpu.sh bash scripts/hf-search.sh <minutes> <lambda> "<seed> <start.json> <practice> <sigma>" ...`. The repository is public, so no secret is needed.
A job cannot push. Every generation prints its centre, so the log is the result: copy it into `docs/people-body/proprioception/cma/` at once.

**Sandbox** (best for experiments): tools `hf_sandbox` and `hf_sandbox_exec`. Same price, no new setup between tests.
- The user is not root and `$HOME` is `/sbx/home`. `hf-gpu.sh` needs root, so install into `$HOME`.
- From the NVIDIA `.run` of the same driver version take all `*.so.<version>` and also `libGLdispatch.so.0`, `libGLX.so.0`, `libOpenGL.so.0`. Without those three: `VK_ERROR_INCOMPATIBLE_DRIVER`. Run `/sbin/ldconfig -n` on the folder.
- Take `libvulkan1` from the Debian pool with `dpkg-deb -x`. Set `LD_LIBRARY_PATH` and an ICD file with the full path of `libGLX_nvidia.so.0` (or `libEGL_nvidia.so.0`; both work).
- A call lasts at most 55 s. Start long work with `--detach`, write to a log file, and read it later. A quick series of calls gives "Too Many Requests": wait 45 s.
- `touch dir/*/STOP` does nothing when no such file exists. A search ran 10 minutes too long because of this.
- `pkill -f name` also stops its own shell. Put the work in a script file.
- `--timeout 1h` did not appear in the job record (it shows 24 h). **Terminate the sandbox yourself.** An idle one costs the same as a busy one.

**Faults already met:** the variable `NVIDIA_DRIVER_CAPABILITIES` makes the service refuse a job (400). The container has the kernel driver but no Vulkan library. Dawn stops when its instance is collected, so keep a reference.
Dawn gives 16 KB of workgroup memory unless `maxComputeWorkgroupStorageSize` is requested. Lines "Warning: maxDynamic" and "XDG_RUNTIME_DIR" and one 404 from the driver download are harmless.

**Cost:** list prices L4 0.80 USD/h, T4 small 0.40 USD/h. Record every job in `docs/people-body/proprioception/hf-gpu.md`. The owner's limit for this phase is 20 USD in total.

## Searches: what the short trials teach, and what they do not
Owner, 2 January 2027: reward "immediate speedy correctives", not long standing. Tool: `scripts/ana-quick.mjs`, method: `docs/people-body/proprioception/quick.md`.
- **The network itself was slow.** Shorter time constants of the sensory cells (`pace`) and of the leg and trunk motor cells (`motorPace`) cut the half time after a push from 1.15 to 0.70 s with no other change.
  Long scores had not shown this in days of search.
- **A short score alone is not enough.** Two searches reached 8.2 of 10 in 2.4 s trials, and in the long test they lost to their own start (74.9 and 64.8 against 87.3 points). They correct fast and then do not settle.
  So a short score needs a term for calm at its end, and every winner needs the long test (`scripts/ana-skill-score.mjs`) before it goes live.
- Centres level off after about 20 generations of 40 candidates. More generations of the same score did not help; a better score or more freedom does.
- The long test of 5 recipes takes about 4 minutes on one L4.

## Before you trust or publish a result
1. Engine change: paired check of the same trials on the old and new engine, then a new entry in `scripts/ana-feedback-evaluate.mjs`. The fingerprint check must fail first; never remove it.
2. A faster path: bit equality with the full recorder where the order of sums is the same.
3. The same score on Mesa and on the GPU (6.928 on both for centre 322, seed 983001).
4. `dev` set to choose, `heldout` once, then the page picture. Rule: `docs/people-body/proprioception/skill-score.md`.

## Related
- Experiments by an agent, 1 to 24 bodies: MCP server `ana`, `docs/people-body/ana-mcp.md`.
- Obstacles and other people on the GPU, design only: `docs/people-body/surroundings-gpu.md`.
- First result of this work: Stand 7 went live on 2 January 2027 (13 falls in 120 held-out trials, Stand 6 had 31).
