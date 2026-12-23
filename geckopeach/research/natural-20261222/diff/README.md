# Differentiable copy of the engine, fitted with gradients (2026-12-22 and 12-23)

Record: https://github.com/danbri/glitchcan-minigam/blob/wip/geckopeach-diff/docs/geckopeach-diff-20261222.md . Order of work: `scripts/pipeline.sh`.

- `scripts/dump.mjs`: shapes, impulse responses and renders from the JavaScript engine. `tract.c`, `model.py`: tract with exact adjoint, source, noise. `synth.py`: the spaces and the loss. `fit.py`: one fit.
- Checks: `check_static.py`, `check_formants.py`, `check_grad.py` (against `model_xla.py`, automatic differentiation only).
- `targets.py`, `variants.py`: simplify a fit after the fact. `fit.py --targets`: fit one target per phone. `joint.py`: one table for all sentences (`joint/*.json`).
- `td_export.py`, `td_render.mjs`, `td_compare.py`: a fit through the live time-domain tract. `measure.py`, `score.py`, `near_others.py`, `final.py`: distances, judges, tables.
- `ear.json`: all values of ear.py (`base`, `nodt`, `Rd1`, `smA`, `noasp`, `noall`, `lp`, `ph`, `lab`, `ph-src` are simplified forms of `a-long`). The other `ear*.json` are the parts. `full-judge.md`: the log of the coordinator.
- `tracks-*.npz`: decoded controls, areas and pulses. `fits.json`: loss and time of each fit.
- JAX replaces PyTorch: the CPU build of torch comes only from download.pytorch.org, which the network of this session refuses.
