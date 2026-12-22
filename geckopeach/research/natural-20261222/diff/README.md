# Differentiable copy of the engine, fitted with gradients (2026-12-22)

Question: is the machine sound in the CONTROL or in the PHYSICS? Work in progress. The record will be docs/geckopeach-diff-20261222.md.

- `scripts/dump.mjs`: static shapes, impulse responses and text-to-speech renders from the JavaScript engine.
- `scripts/tract.c`: the tract in closed form for each 5 ms frame, with its exact adjoint. `scripts/model.py`: tract, source and noise in JAX.
- `scripts/model_xla.py`: the same tract with automatic differentiation only (slow; the reference for the check of the adjoint).
- `scripts/check_static.py`: 28 static shapes against the impulse response of `src/tract-core.js`. `scripts/check_grad.py`: adjoint against autodiff.

The task asked for PyTorch. The CPU build of torch comes only from download.pytorch.org, and the network settings of this session refuse that host
(PyPI has only the CUDA build for Linux x86-64). JAX 0.12.2 (CPU, PyPI) replaces it: it also gives exact reverse-mode gradients.
