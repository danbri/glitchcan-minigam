# Lean review from a claude.ai chat (2026-12-14), as pasted

Source: a claude.ai chat session that reviewed `Lucid-Goose.zip` (the Codex build) with no build tools.
The owner pasted its closing report into Claude Code on 2026-12-14. The text below is that report, unchanged
except for list markup. The full review (`claude/lean-review.md`) and the two check scripts (`claude/checks/`)
are in that claude.ai project and are not in this repository yet.

Related share link: https://claude.ai/share/22a1af4d-4750-4073-97c9-ce8da5d95c86

---

Unpacking the zip to read the Lean sources and check them against the notes.

The Lean reads clean and the generated plans match it. I could not compile it here either, so that rests on
inspection plus independent checks, not on a build.

What I checked:

- Source: all four Lean files (310 lines) and the JavaScript and shader code that consumes them. There is no
  `sorry`, no axiom and no `native_decide`.
- Plans: I regenerated the three plan files from the Lean definitions with my own script. All are byte-identical
  to the checked-in copies.
- Statements: every finite fact holds by brute force, and 40,000 exact-rational trials of each Field statement
  produced no failure.

The three open questions:

1. Projection fact. It is a hypothesis of the theorems, not a lemma. A squared-norm lemma over rationals would
   close it.
2. Smooth maximum. The theorem is the strong form: beyond the blend width the result is exactly unchanged, which
   licenses skipping. The note undersold it.
3. Silhouettes. The shader's hit tolerance scales with where the ray enters the box, so tighter boxes change the
   tolerance. I withdraw the one-sided test until those are decoupled.

Findings that matter most:

1. Field's JavaScript is a hand-written string inside the Lean file. The Bake and Pyramid tables are computed from
   proved definitions; Field's functions are not.
2. The bound that protects geometry is unproved. The surface inflation of a smooth union sizes every group box and
   the bake region, and exists as three hand-written copies. Lean proves a looser bound that only the CPU guard
   uses. The recurrence held by hand and on 200,000 random chains. Proving it would also tighten the guard: at 8
   strokes, 0.67k against 1.75k.
3. Guards preserve computed values, not true distances. The "exhaustive evaluation" test compares pruned queries
   with unpruned ones.
4. Exactness differs by primitive and is recorded nowhere.
   - Taper, box, torus and membrane are exact.
   - The ellipsoid uses the gradient-normalised formula from the page. On the dragon's radii it is never too large
     outside and too large at 82% of inside samples.
   - The sweep is within 0.14% of stroke size on the dragon's 31 literal strokes. On strongly bent strokes it is
     too large at 12% of samples, by up to 22%.
   - The GPU march steps 0.96 of the value with no bisection, and nothing enforces gentle bends.

The full review, with a ten-step work order for Claude Code, is in the project as `claude/lean-review.md`. Both
check scripts are under `claude/checks/`.
