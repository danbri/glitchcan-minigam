import Std
import AnaClock

/-!
Contract of the Ana tools for agents: the MCP server in Node
(scripts/ana-mcp.mjs) and the tools on the Holosuite page. The constants
below are written to src/holosuite/tool-limits.js, so the program and the
proofs use the same numbers. tests/ana-tools.test.js compares the addresses
and the margin of the JavaScript with this file.
Proved for exact numbers. The f32 arithmetic of the GPU and the JavaScript
around these formulas are tested, not proved.
-/
namespace AnaTools

/-! ### Work: one request cannot ask for unlimited simulation or memory -/
def ticksPerBlock := 24
def maxBodies := 24
def maxBlocks := 100
-- Recorded body ticks that the server keeps, oldest run removed first.
def storeTicks := 115200

def ticks (bodies blocks : Nat) := bodies * (blocks * ticksPerBlock)

theorem one_run_fits (b n : Nat) (hb : b ≤ maxBodies) (hn : n ≤ maxBlocks) :
    ticks b n ≤ storeTicks := by
  have h := Nat.mul_le_mul hb (Nat.mul_le_mul_right ticksPerBlock hn)
  unfold ticks
  exact Nat.le_trans h (by decide)

-- Runs are (number, size), oldest first.
def size (runs : List (Nat × Nat)) := (runs.map Prod.snd).sum
def trim : List (Nat × Nat) → List (Nat × Nat)
  | [] => []
  | r :: rest => if size (r :: rest) ≤ storeTicks then r :: rest else trim rest
def keep (runs : List (Nat × Nat)) (new : Nat × Nat) := trim (runs ++ [new])

theorem store_bounded (runs : List (Nat × Nat)) : size (trim runs) ≤ storeTicks := by
  induction runs with
  | nil => simp [trim, size]
  | cons r rest ih => unfold trim; split <;> assumption

-- A kept run is never changed or moved: only the oldest ones go.
theorem only_oldest_go (runs : List (Nat × Nat)) : trim runs <:+ runs := by
  induction runs with
  | nil => simp [trim]
  | cons r rest ih =>
    unfold trim
    split
    · exact List.suffix_refl _
    · exact ih.trans (List.suffix_cons r rest)

theorem new_run_kept (runs : List (Nat × Nat)) (new : Nat × Nat) (h : new.2 ≤ storeTicks) :
    new ∈ keep runs new := by
  unfold keep
  induction runs with
  | nil => simp [trim, size, h]
  | cons r rest ih =>
    simp only [List.cons_append]
    unfold trim
    split
    · simp
    · exact ih

/-! ### Events: a push or a request happens inside the trial -/
-- A push is spread over one block. So all of it arrives before the end.
theorem push_inside (block blocks tick : Nat) (h : block < blocks)
    (ht : block * ticksPerBlock ≤ tick ∧ tick < (block+1) * ticksPerBlock) :
    tick < blocks * ticksPerBlock := by
  unfold ticksPerBlock at *
  omega

/-! ### Seeds: these tools cannot open the final tests -/
def maxSeed := 9999
def offsets : List Nat := [0, 10000]
def reserved : List Nat :=
  [950000,950001,950002,950003,950004,950005,960007,960008,970005,970006,970007,970008,
   990001,990002,990003,990004,990005,990006,990007,990008,990009]
theorem final_tests_closed (seed o : Nat) (h : seed ≤ maxSeed) (ho : o ∈ offsets) :
    seed + o ∉ reserved := by
  simp only [offsets, List.mem_cons, List.not_mem_nil, or_false] at ho
  simp only [reserved, maxSeed, List.mem_cons, List.not_mem_nil, or_false] at *
  omega

/-! ### Edits: each named weight has its own place, and nothing else changes -/
inductive Edit
  | sensor (cell : Fin 120) (from_ : Fin 494)
  | recurrent (cell : Fin 120) (from_ : Fin 120)
  | bias (cell : Fin 120)
  | tau (cell : Fin 120)
  | cue (cell : Fin 120) (from_ : Fin 20)
  | muscle (muscle : Fin 150) (field : Fin 127)

def address : Edit → Nat
  | .sensor c f => 494 * c.val + f.val
  | .recurrent c f => 59280 + 120 * c.val + f.val
  | .bias c => 73680 + c.val
  | .tau c => 73800 + c.val
  | .cue c f => 73920 + 20 * c.val + f.val
  | .muscle m f => AnaClock.coefficient m f

def parameters := 95370

theorem inside (e : Edit) : address e < parameters := by
  cases e <;> simp only [address, parameters, AnaClock.coefficient] <;> omega

theorem distinct (a b : Edit) (h : address a = address b) : a = b := by
  cases a <;> cases b <;> simp only [address, AnaClock.coefficient] at h <;>
    first
    | (exfalso; omega)
    | (congr 1 <;> (apply Fin.ext; omega))

def apply (w : Nat → Rat) (e : Edit) (v : Rat) : Nat → Rat :=
  fun i => if i = address e then v else w i

theorem only_this_weight (w : Nat → Rat) (e other : Edit) (v : Rat) (h : e ≠ other) :
    apply w e v (address other) = w (address other) := by
  have : address other ≠ address e := fun x => h (distinct _ _ x.symm)
  simp [apply, this]

-- An edit changes weights, and a weight reaches the body only through a motor
-- row. Whatever the goal of that row becomes in [0,1], the command and the
-- muscle activation stay in [0,1). There is no joint or force address.
theorem edit_stays_muscular (r : AnaClock.MotorRow) (goal old a dt rise release : Rat)
    (hg : 0 ≤ goal ∧ goal ≤ 1) (hf : 0 < r.blend ∧ r.blend < 1)
    (ho : 0 ≤ old ∧ old < 1) (ha : 0 ≤ a ∧ a < 1)
    (hd : 0 < dt) (hr : 0 < rise) (hl : 0 < release) :
    let u := AnaClock.fire old { r with goal := goal }
    0 ≤ u ∧ u < 1 ∧ 0 ≤ AnaClock.contract u a dt rise release ∧
      AnaClock.contract u a dt rise release < 1 :=
  AnaClock.cascade { r with goal := goal } old a dt rise release hg hf ho ha hd hr hl

/-! ### Margin of stability, in millimetres -/
def sideEdge := 121
def backEdge := 100
def frontEdge := 115
-- x forward and z to the right, of the mass centre plus its speed times sqrt(height/g).
def margin (x z : Rat) : Rat :=
  min (min (sideEdge - z) (sideEdge + z)) (min (x + backEdge) (frontEdge - x))

theorem margin_inside (x z : Rat) :
    0 < margin x z ↔ (-sideEdge < z ∧ z < sideEdge) ∧ (-backEdge < x ∧ x < frontEdge) := by
  unfold margin sideEdge backEdge frontEdge
  grind

-- A margin of m means: the point must move at least m, forward or sideways, to reach an edge.
theorem margin_is_distance (x z x' z' d : Rat)
    (hx : -d ≤ x'-x ∧ x'-x ≤ d) (hz : -d ≤ z'-z ∧ z'-z ≤ d) :
    margin x z - d ≤ margin x' z' := by
  unfold margin
  grind

/-! ### Balance score -/
def parts : List Nat := [50, 20, 20, 10]           -- upright, room, recovery, ease
def skills : List (String × Nat) := [("quiet",20), ("push",20), ("strong",25), ("wind",20), ("request",15)]
theorem weights_complete : parts.sum = 100 ∧ (skills.map Prod.snd).sum = 100 := by decide

def points (u m b e : Rat) := 50*u + 20*m + 20*b + 10*e
theorem points_range (u m b e : Rat) (hu : 0 ≤ u ∧ u ≤ 1) (hm : 0 ≤ m ∧ m ≤ 1)
    (hb : 0 ≤ b ∧ b ≤ 1) (he : 0 ≤ e ∧ e ≤ 1) :
    0 ≤ points u m b e ∧ points u m b e ≤ 100 := by
  unfold points
  grind
-- To stay up longer never costs points while the other parts are the same.
theorem upright_pays (u v m b e : Rat) (h : u < v) : points u m b e < points v m b e := by
  unfold points
  grind

/-! ### Constants and test vectors for the JavaScript -/
def javascript : String :=
  "// Generated from lean/AnaTools.lean by npm run generate:lean. Do not edit.\n" ++
  s!"export const limits=Object.freeze(\{ticksPerBlock:{ticksPerBlock},maxBodies:{maxBodies},maxBlocks:{maxBlocks},storeTicks:{storeTicks},maxSeed:{maxSeed},parameters:{parameters}})\n" ++
  s!"export const standingArea=Object.freeze(\{side:{sideEdge}/1000,back:{backEdge}/1000,front:{frontEdge}/1000})\n" ++
  "export const skillWeights=Object.freeze({" ++ ",".intercalate (skills.map fun (k,w) => s!"{k}:{w}") ++ "})\n" ++
  s!"export const reservedSeeds=Object.freeze({reserved})\n" ++
  s!"export const seedOffsets=Object.freeze({offsets})\n"

def samples : List (String × Edit) :=
  [("central 0 sensor 0", .sensor 0 0), ("central 119 sensor 493", .sensor 119 493),
   ("central 7 sensor 31", .sensor 7 31), ("central 0 recurrent 0", .recurrent 0 0),
   ("central 119 recurrent 119", .recurrent 119 119), ("central 5 recurrent 60", .recurrent 5 60),
   ("central 0 bias", .bias 0), ("central 119 bias", .bias 119), ("central 0 tau", .tau 0),
   ("central 119 tau", .tau 119), ("central 0 cue 0", .cue 0 0), ("central 119 cue 19", .cue 119 19),
   ("muscle 0 central 0", .muscle 0 0), ("muscle 26 central 82", .muscle 26 82),
   ("muscle 149 central 119", .muscle 149 119), ("muscle 0 bias", .muscle 0 120),
   ("muscle 62 tau", .muscle 62 121), ("muscle 149 rate", .muscle 149 126)]
def vectors : String :=
  "// Generated from lean/AnaTools.lean by npm run generate:lean. Do not edit.\n" ++
  "export const addresses=[" ++ ",".intercalate (samples.map fun (k,e) => s!"[\"{k}\",{address e}]") ++ "]\n"

end AnaTools
