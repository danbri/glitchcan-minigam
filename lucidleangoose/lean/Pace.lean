import Std

/-!
The controller of the picture size (src/engine/resolution.js, the generated part is
src/engine/pace-plan.js). A picture has 13 levels: 0 is the full size, 12 the smallest.
Once in each time window the page says if the rate was held (`jump = 0`) or how many
levels it wants to go down (`jump > 0`).

Why this file exists: on 2026-12-23 an open sheet divided the size by the square root
of the free part of the screen, with a limit of 1. `old_rule_inert` shows the fault:
over that limit a smaller level gives the same picture, so the controller works and
nothing becomes faster. The rule before that also had a fault: it tried a larger
picture every two windows for ever, and each failed try is a visible stop.

The device in the theorems: an unknown level `K` exists, levels from `K` on hold the rate
and levels under `K` do not. That is true while the cost of a picture rises with its size
and the scene does not change. Proved for each such device:
- `sizes_fall`: each level has fewer points than the level before it, at most 82 %.
- `settles`: at most `K - k` slow windows until the rate is held.
- `no_two_slow`: after that, no two slow windows follow each other.
- `rare`: after that, the slow windows `f` of `n` windows obey 64 f ≤ n + 260. A window is
  0.6 s, so in the long run at most one slow window comes in 38 s.
Not proved: that a real device behaves like this, floating point, or a frame rate.
-/
namespace Pace

def last : Nat := 12
/-- From this level on the page also uses its cheaper effects (Lite). -/
def lite : Nat := 7
/-- Width and height of each level, in thousandths of the full size. -/
def sizes : List Nat := [1000, 900, 810, 729, 656, 590, 531, 478, 430, 387, 348, 313, 278]

/-- Each level has at most 82 % of the points of the level before it. -/
theorem sizes_fall : (sizes.zip sizes.tail).all (fun (a, b) => 100 * (b * b) ≤ 82 * (a * a)) = true
    ∧ sizes.length = last + 1 := by decide

/-- The rule of 2026-12-23, in thousandths: points = size² / seen, at most all. -/
def oldPoints (size seen : Nat) : Nat := min 1000000 (size * size * 1000 / seen)

/-- Over the limit the size has no effect: all these levels draw the full picture. -/
theorem old_rule_inert (size seen : Nat) (h0 : 0 < seen) (h : 1000 * seen ≤ size * size) :
    oldPoints size seen = 1000000 := by
  unfold oldPoints
  have : 1000000 ≤ size * size * 1000 / seen := by
    rw [Nat.le_div_iff_mul_le h0]; omega
  omega

/-- The sheet of the layers on a phone leaves 43 %: at 66 % of the size, the picture was still full. -/
example : oldPoints 656 430 = 1000000 ∧ oldPoints 1000 430 = 1000000 := by decide

/-- k: level. good: the level before the last try. trial: windows for which a slow window counts
    against that try. wait: windows until the next try. tries: failed tries. bad: the level that failed. -/
structure S where
  k : Nat
  good : Nat
  trial : Nat
  wait : Nat
  tries : Nat
  bad : Nat
  deriving DecidableEq, Repr

/-- Windows to wait after a failed try: 4, 8, 16, 32, then always 64. -/
def gap (t : Nat) : Nat := 4 * 2 ^ min t 4

/-- One window. jump = 0: the rate was held. -/
def step (s : S) (jump : Nat) : S :=
  if 0 < jump then
    if 0 < s.trial then ⟨s.good, s.good, 0, gap s.tries, s.tries + 1, s.k⟩
    else ⟨min last (s.k + jump), s.good, 0, 3, s.tries, s.bad⟩
  else if 0 < s.wait then ⟨s.k, s.good, s.trial - 1, s.wait - 1, s.tries, s.bad⟩
  else if 0 < s.k then
    ⟨s.k - (if 0 < s.tries then 1 else 2), s.k, 8, 1, if s.bad < s.k then s.tries else 0, s.bad⟩
  else ⟨0, s.good, s.trial - 1, 0, s.tries, s.bad⟩

/-! ### The JavaScript: printed terms, equal to `step` -/

inductive T where
  | lit (n : Nat) | var (name : String)
  | add (a b : T) | sub (a b : T) | mul (a b : T) | min (a b : T) | pow (a b : T)
  | ite (lo hi yes no : T) -- lo < hi ? yes : no

def T.eval (r : String → Nat) : T → Nat
  | lit n => n
  | var s => r s
  | add a b => a.eval r + b.eval r
  | sub a b => a.eval r - b.eval r
  | mul a b => a.eval r * b.eval r
  | min a b => Min.min (a.eval r) (b.eval r)
  | pow a b => a.eval r ^ b.eval r
  | ite a b y z => if a.eval r < b.eval r then y.eval r else z.eval r

def T.js : T → String
  | lit n => toString n
  | var s => s
  | add a b => "(" ++ a.js ++ " + " ++ b.js ++ ")"
  | sub a b => "Math.max(0, " ++ a.js ++ " - " ++ b.js ++ ")"
  | mul a b => "(" ++ a.js ++ " * " ++ b.js ++ ")"
  | min a b => "Math.min(" ++ a.js ++ ", " ++ b.js ++ ")"
  | pow a b => "(" ++ a.js ++ " ** " ++ b.js ++ ")"
  | ite a b y z => "(" ++ a.js ++ " < " ++ b.js ++ " ? " ++ y.js ++ " : " ++ z.js ++ ")"

open T in
def cases4 (failed slow hold up rest : T) : T :=
  ite (lit 0) (var "jump") (ite (lit 0) (var "trial") failed slow)
    (ite (lit 0) (var "wait") hold (ite (lit 0) (var "k") up rest))

open T in
def terms : List (String × T) := [
  ("k", cases4 (var "good") (min (lit last) (add (var "k") (var "jump"))) (var "k")
    (sub (var "k") (ite (lit 0) (var "tries") (lit 1) (lit 2))) (lit 0)),
  ("good", cases4 (var "good") (var "good") (var "good") (var "k") (var "good")),
  ("trial", cases4 (lit 0) (lit 0) (sub (var "trial") (lit 1)) (lit 8) (sub (var "trial") (lit 1))),
  ("wait", cases4 (mul (lit 4) (pow (lit 2) (min (var "tries") (lit 4)))) (lit 3) (sub (var "wait") (lit 1)) (lit 1) (lit 0)),
  ("tries", cases4 (add (var "tries") (lit 1)) (var "tries") (var "tries")
    (ite (var "bad") (var "k") (var "tries") (lit 0)) (var "tries")),
  ("bad", cases4 (var "k") (var "bad") (var "bad") (var "bad") (var "bad"))]

def env (s : S) (jump : Nat) : String → Nat
  | "k" => s.k | "good" => s.good | "trial" => s.trial | "wait" => s.wait
  | "tries" => s.tries | "bad" => s.bad | "jump" => jump | _ => 0

/-- What is printed means `step`. -/
theorem printed (s : S) (jump : Nat) :
    terms.map (fun (_, t) => t.eval (env s jump)) =
      let r := step s jump; [r.k, r.good, r.trial, r.wait, r.tries, r.bad] := by
  simp only [terms, cases4, List.map, T.eval, env, step, gap]
  repeat' split
  all_goals simp_all

/-! ### The device -/

/-- One window on a device that holds the rate from level K on. j: how far the page wants to go down. -/
def next (K j : Nat) (s : S) : S := step s (if s.k < K then j + 1 else 0)

/-- The rate is held, or the slow level is a try and the level before it holds the rate. -/
def Held (K : Nat) (s : S) : Prop :=
  (K ≤ s.k ∨ (0 < s.trial ∧ K ≤ s.good ∧ s.wait ≤ 1)) ∧ (0 < s.tries → s.bad < K)

theorem held_next (K j : Nat) (s : S) (h : Held K s) : Held K (next K j s) := by
  obtain ⟨h1, h2⟩ := h
  unfold Held next step
  by_cases hk : s.k < K
  · have ht : 0 < s.trial ∧ K ≤ s.good ∧ s.wait ≤ 1 := by omega
    simp only [hk, ite_true, Nat.succ_pos, ht.1]
    exact ⟨Or.inl ht.2.1, by simp⟩
  · simp only [hk, ite_false, Nat.lt_irrefl]
    have hk' : K ≤ s.k := by omega
    by_cases hw : 0 < s.wait
    · simp only [hw, ite_true]; exact ⟨Or.inl hk', h2⟩
    · by_cases h0 : 0 < s.k
      · simp only [hw, h0, ite_true, ite_false]
        refine ⟨Or.inr ⟨by omega, hk', by omega⟩, ?_⟩
        intro h; split at h
        · exact h2 h
        · omega
      · simp only [hw, h0, ite_false]; exact ⟨Or.inl (by omega), h2⟩

/-- No two slow windows follow each other. -/
theorem no_two_slow (K j : Nat) (s : S) (h : Held K s) (slow : s.k < K) : K ≤ (next K j s).k := by
  have ht : 0 < s.trial ∧ K ≤ s.good ∧ s.wait ≤ 1 := by have := h.1; omega
  unfold next step
  simp only [slow, ite_true, Nat.succ_pos, ht.1]
  exact ht.2.1

/-- The state at the start of a scene: no try is open. -/
def start (k : Nat) : S := ⟨k, k, 0, 0, 0, 0⟩

def runs (K : Nat) (j : Nat → Nat) : Nat → S → S
  | 0, s => s
  | n + 1, s => runs K (fun i => j (i + 1)) n (next K (j 0) s)

/-- At most K - k slow windows from the start until the rate is held. -/
theorem settles (K : Nat) (hK : K ≤ last) : ∀ (d : Nat) (j : Nat → Nat) (s : S), K - s.k ≤ d →
    s.trial = 0 → s.tries = 0 → ∃ m, m ≤ d ∧ Held K (runs K j m s) := by
  intro d
  induction d with
  | zero => intro j s h _ h0; exact ⟨0, by omega, Or.inl (by simp only [runs]; omega), by simp only [runs]; omega⟩
  | succ d ih =>
    intro j s h ht h0
    by_cases hk : s.k < K
    · have e : next K (j 0) s = ⟨min last (s.k + (j 0 + 1)), s.good, 0, 3, s.tries, s.bad⟩ := by
        unfold next step; simp [hk, ht]
      obtain ⟨m, hm, hh⟩ := ih (fun i => j (i + 1)) (next K (j 0) s)
        (by rw [e]; simp only []; omega) (by rw [e]) (by rw [e]; exact h0)
      exact ⟨m + 1, by omega, hh⟩
    · exact ⟨0, by omega, Or.inl (by simp only [runs]; omega), by simp only [runs]; omega⟩

/-- Slow windows among the next n. -/
def slows (K : Nat) (j : Nat → Nat) : Nat → S → Nat
  | 0, _ => 0
  | n + 1, s => (if s.k < K then 1 else 0) + slows K (fun i => j (i + 1)) n (next K (j 0) s)

/-- What the short waits of the first failed tries still owe. -/
def owed (t : Nat) : Nat := 256 - 64 * min t 4 + 4 * 2 ^ min t 4

theorem owed_gap (t : Nat) : 64 + owed (t + 1) ≤ gap t + owed t := by
  unfold owed gap
  by_cases h : t < 4
  · have : t = 0 ∨ t = 1 ∨ t = 2 ∨ t = 3 := by omega
    rcases this with rfl | rfl | rfl | rfl <;> decide
  · have a : min t 4 = 4 := by omega
    have b : min (t + 1) 4 = 4 := by omega
    rw [a, b]; decide

theorem owed_least (t : Nat) : 64 ≤ owed t := by
  unfold owed
  have : min t 4 = 0 ∨ min t 4 = 1 ∨ min t 4 = 2 ∨ min t 4 = 3 ∨ min t 4 = 4 := by omega
  rcases this with h | h | h | h | h <;> rw [h] <;> decide

theorem gap_most (t : Nat) : gap t ≤ 64 := by
  unfold gap
  have : min t 4 = 0 ∨ min t 4 = 1 ∨ min t 4 = 2 ∨ min t 4 = 3 ∨ min t 4 = 4 := by omega
  rcases this with h | h | h | h | h <;> rw [h] <;> decide

theorem owed_most (t : Nat) : owed t ≤ 260 := by
  unfold owed
  have : min t 4 = 0 ∨ min t 4 = 1 ∨ min t 4 = 2 ∨ min t 4 = 3 ∨ min t 4 = 4 := by omega
  rcases this with h | h | h | h | h <;> rw [h] <;> decide

theorem wait_most (s : S) (jump : Nat) (h : s.wait ≤ 64) : (step s jump).wait ≤ 64 := by
  unfold step
  have := gap_most s.tries
  repeat' split
  all_goals simp only []
  all_goals omega

/-- A slow window pays 64; a window that holds the rate gives 1 back. -/
theorem budget (K : Nat) : ∀ (n : Nat) (j : Nat → Nat) (s : S), Held K s → s.wait ≤ 64 →
    64 * slows K j n s + s.wait ≤ n + owed s.tries := by
  intro n
  induction n with
  | zero => intro j s _ hw; have := owed_least s.tries; simp only [slows]; omega
  | succ n ih =>
    intro j s h hw
    have hn := held_next K (j 0) s h
    have hw' : (next K (j 0) s).wait ≤ 64 := wait_most s _ hw
    have r := ih (fun i => j (i + 1)) (next K (j 0) s) hn hw'
    simp only [slows]
    generalize slows K (fun i => j (i + 1)) n (next K (j 0) s) = f at r ⊢
    obtain ⟨h1, h2⟩ := h
    by_cases hk : s.k < K
    · have ht : 0 < s.trial ∧ s.wait ≤ 1 := by omega
      have e : next K (j 0) s = ⟨s.good, s.good, 0, gap s.tries, s.tries + 1, s.k⟩ := by
        unfold next step; simp [hk, ht.1]
      rw [e] at r; simp only [] at r
      have := owed_gap s.tries
      simp only [hk, ite_true]; omega
    · by_cases hw0 : 0 < s.wait
      · have e : next K (j 0) s = ⟨s.k, s.good, s.trial - 1, s.wait - 1, s.tries, s.bad⟩ := by
          unfold next step; simp [hk, hw0]
        rw [e] at r; simp only [] at r
        simp only [hk, ite_false]; omega
      · by_cases h0 : 0 < s.k
        · have e : next K (j 0) s = ⟨s.k - (if 0 < s.tries then 1 else 2), s.k, 8, 1,
              if s.bad < s.k then s.tries else 0, s.bad⟩ := by
            unfold next step; simp [hk, hw0, h0]
          have t : (if s.bad < s.k then s.tries else 0) = s.tries := by
            split
            · rfl
            · omega
          rw [e] at r; simp only [t] at r
          simp only [hk, ite_false]; omega
        · have e : next K (j 0) s = ⟨0, s.good, s.trial - 1, 0, s.tries, s.bad⟩ := by
            unfold next step; simp [hk, hw0, h0]
          rw [e] at r; simp only [] at r
          simp only [hk, ite_false]; omega

/-- In the long run at most one slow window in 64. -/
theorem rare (K n : Nat) (j : Nat → Nat) (s : S) (h : Held K s) (hw : s.wait ≤ 64) :
    64 * slows K j n s ≤ n + 260 := by
  have := budget K n j s h hw
  have := owed_most s.tries
  omega

set_option maxRecDepth 20000 in
/-- Worked example: the device holds the rate from level 5 on. The page starts at 0 and wants to go down
    two levels each time. After 100 windows (1 minute) it is at level 5, and 8 windows were slow. -/
example : (runs 5 (fun _ => 1) 100 (start 0)).k = 5 ∧ slows 5 (fun _ => 1) 100 (start 0) = 8 := by decide

/-! ### The file -/

def javascript : String :=
  "// Generated by lean/Pace.lean. Run npm run generate:lean to update.\n" ++
  "// The levels of the picture size and one step of its controller. What is proved: lean/Pace.lean.\n" ++
  "/** Width and height of each level, as a share of the full size. */\n" ++
  "export const SIZES = [" ++ String.intercalate ", " (sizes.map fun n => toString n) ++ "].map((n) => n / 1000)\n" ++
  "/** From this level on the page also uses its cheaper effects (Lite). */\n" ++
  "export const LITE = " ++ toString lite ++ "\n" ++
  "export const start = (k) => ({ k, good: k, trial: 0, wait: 0, tries: 0, bad: 0 })\n" ++
  "/** One window. jump = 0: the rate was held. jump > 0: go down so many levels. */\n" ++
  "// prettier-ignore\n" ++
  "export function step({ k, good, trial, wait, tries, bad }, jump) {\n  return {\n" ++
  String.join (terms.map fun (f, t) => "    " ++ f ++ ": " ++ t.js ++ ",\n") ++ "  }\n}\n"

end Pace
