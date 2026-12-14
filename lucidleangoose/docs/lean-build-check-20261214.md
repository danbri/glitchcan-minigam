# Lean build check in the Claude Code VM (2026-12-14)

The claude.ai review (`lean-review-claude-chat-20261214.md`) could not compile the Lean. This VM could. Results:

## Build

- Toolchain: Lean 4.36.0 (`leanprover/lean4:v4.36.0`, commit 611c117b), the version that `lean/lean-toolchain`
  pins. Installed from the GitHub release tarball; `elan` could not fetch through the proxy.
- `cd lean && lake build`: 14 jobs, success, about 2 s. No warnings shown.
- `lake exe renderPlans --check` (= `npm run verify:lean`): all three generated files match byte for byte:
  `src/expedition/pyramid-plan.js`, `src/engine/field-plan.js`, `src/engine/bake-plan.js`.

## Axioms

`#print axioms` for all 25 theorems. None depends on `sorryAx` or `Lean.ofReduceBool` (the `native_decide`
axiom). The only axioms are the standard ones (`propext`, `Classical.choice`, `Quot.sound`). `Bake.wellFormed`,
`Bake.unique` and `Pyramid.valid_table` depend on no axioms.

So the claude.ai statement "no `sorry`, no axiom and no `native_decide`" is confirmed by the kernel, with the
correction that the standard axioms are used.

## Confirmed by inspection

- Finding 1 (Field's JavaScript is a hand-written string) is correct: `lean/Field.lean` lines 145-150 write
  `upper` and `blendBudget` as string literals. Only the per-axis calls are generated (`emitAxis`). The Lean
  definition of `upper` and the JavaScript `upper` are not linked by a proof or by generation.

## Other defect found

- `package.json` repeats `verify:lean` and `generate:lean` inside `"directories"`. This is harmless to npm but is
  wrong; they belong only in `"scripts"`.

## Not done

- The JavaScript test suite (`npm ci`, `node --test`) and the WebGPU tests were not run.
- Findings 2-4 of the review and the ten-step work order were not checked: `claude/lean-review.md` and
  `claude/checks/` are not in this repository.

## Reproduce

```sh
curl -sSfL -o lean.tar.zst https://github.com/leanprover/lean4/releases/download/v4.36.0/lean-4.36.0-linux.tar.zst
apt-get install -y zstd && tar --zstd -xf lean.tar.zst
export PATH=$PWD/lean-4.36.0-linux/bin:$PATH
cd lucidleangoose/lean && lake build && lake exe renderPlans --check
```
