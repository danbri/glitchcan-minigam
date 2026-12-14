import Std

/-!
REPLACE refinement for the terrain (src/engine/terrain.js) and the Moglob cell
streamer (src/worlds/moglob-cells.js). A tile is a path from its root, newest
step first (`i :: p` is child `i` of `p`). One frame selects the tiles to draw:

* `skip p`: the tile is outside the view radius and nothing under it is drawn.
* `split p`: draw the children in place of the tile.
* otherwise draw the tile if it can draw now (`drawable`), else nothing.

`coverable f p`: the tile can be shown now with no hole, by itself or by
descendants (at most `f` levels down), or it is `absent` (out of radius, a
failed load, an empty leaf: nothing to show there). A rule is *guarded* when
it splits only into coverable children (`Guarded.split_ok`) and splits a tile
that cannot draw whenever its children can cover it (`Guarded.fallback`).

For every guarded rule: the drawn set never holds a tile together with one of
its descendants (`disjoint`), and every point (leaf) of a coverable tile is
under a drawn tile or under an absent tile (`cover`). `cellsNew` is guarded
(`cellsNew_guarded`). The rule that moglob-cells.js used before 2026-12-14
leaves holes in two cases (`old_hole_contentless`, `old_hole_evicted`).
-/
namespace Tiles

abbrev Path := List Nat

structure Tree where
  arity : Path → Nat
  drawable : Path → Bool
  absent : Path → Bool
  skip : Path → Bool

def kids (T : Tree) (p : Path) : List Path := (List.range (T.arity p)).map (· :: p)

def coverable (T : Tree) : Nat → Path → Bool
  | 0, p => T.absent p || T.drawable p
  | f + 1, p => T.absent p || T.drawable p ||
      (decide (0 < T.arity p) && (kids T p).attach.all fun ⟨k, _⟩ => coverable T f k)

def select (T : Tree) (split : Nat → Path → Bool) : Nat → Path → List Path
  | 0, p => if T.skip p then [] else if T.drawable p then [p] else []
  | f + 1, p =>
    if T.skip p then []
    else if split (f + 1) p then (kids T p).flatMap (select T split f)
    else if T.drawable p then [p] else []

structure Guarded (T : Tree) (split : Nat → Path → Bool) : Prop where
  skip_absent : ∀ p, T.skip p = true → T.absent p = true
  split_ok : ∀ f p, split (f + 1) p = true →
    0 < T.arity p ∧ ∀ k ∈ kids T p, coverable T f k = true
  fallback : ∀ f p, T.skip p = false → T.drawable p = false → 0 < T.arity p →
    (∀ k ∈ kids T p, coverable T f k = true) → split (f + 1) p = true

/-- `Leaf T f p q`: `q` is a point of tile `p`: a descendant at most `f` levels down
    with no children (or at the depth limit). -/
inductive Leaf (T : Tree) : Nat → Path → Path → Prop
  | stop (f : Nat) (p : Path) : (f = 0 ∨ T.arity p = 0) → Leaf T f p p
  | down (f : Nat) (p q : Path) (i : Nat) : i < T.arity p → Leaf T f (i :: p) q → Leaf T (f + 1) p q

theorem leaf_suffix {T : Tree} {f : Nat} {p q : Path} (h : Leaf T f p q) : p <:+ q := by
  induction h with
  | stop => exact List.suffix_refl _
  | down f p q i _ _ ih => exact List.IsSuffix.trans (List.suffix_cons i p) ih

theorem mem_kids {T : Tree} {p k : Path} : k ∈ kids T p ↔ ∃ i, i < T.arity p ∧ k = i :: p := by
  simp [kids, eq_comm]

theorem select_suffix (T : Tree) (split : Nat → Path → Bool) :
    ∀ f p a, a ∈ select T split f p → p <:+ a := by
  intro f
  induction f with
  | zero => intro p a h; simp only [select] at h; split at h <;> (try split at h) <;> simp_all
  | succ f ih =>
    intro p a h
    simp only [select] at h
    split at h
    · simp at h
    · split at h
      · obtain ⟨k, hk, ha⟩ := List.mem_flatMap.mp h
        obtain ⟨i, _, rfl⟩ := mem_kids.mp hk
        exact List.IsSuffix.trans (List.suffix_cons i p) (ih _ _ ha)
      · split at h <;> simp_all

/-- No drawn tile is drawn together with one of its descendants. -/
theorem disjoint (T : Tree) (split : Nat → Path → Bool) :
    ∀ f p a b, a ∈ select T split f p → b ∈ select T split f p → a <:+ b → a = b := by
  intro f
  induction f with
  | zero =>
    intro p a b ha hb _
    simp only [select] at ha hb
    split at ha <;> (try split at ha) <;> split at hb <;> (try split at hb) <;> simp_all
  | succ f ih =>
    intro p a b ha hb hab
    simp only [select] at ha hb
    split at ha
    · simp at ha
    · rename_i hs
      simp only [hs] at hb
      split at ha
      · rename_i hsp
        simp only [hsp, ite_true] at hb
        obtain ⟨k, hk, ha⟩ := List.mem_flatMap.mp ha
        obtain ⟨k', hk', hb⟩ := List.mem_flatMap.mp hb
        obtain ⟨i, _, rfl⟩ := mem_kids.mp hk
        obtain ⟨j, _, rfl⟩ := mem_kids.mp hk'
        have sa := select_suffix T split f _ _ ha
        have sb := select_suffix T split f _ _ hb
        have s1 : (i :: p) <:+ b := List.IsSuffix.trans sa hab
        have e : i :: p = j :: p := by
          have l1 := List.suffix_of_suffix_length_le s1 sb (by simp)
          have l2 := List.suffix_of_suffix_length_le sb s1 (by simp)
          exact List.IsSuffix.eq_of_length l1 (by simp)
        simp only [List.cons.injEq] at e
        obtain ⟨rfl, -⟩ := e
        exact ih _ _ _ ha hb hab
      · rename_i hsp
        simp only [hsp] at hb
        split at ha <;> split at hb <;> simp_all

/-- No hole: every point of a coverable tile is under exactly one drawn tile
    (`disjoint`), or under an absent tile. -/
theorem cover (T : Tree) (split : Nat → Path → Bool) (G : Guarded T split) :
    ∀ f p q, coverable T f p = true → Leaf T f p q →
      (∃ a ∈ select T split f p, a <:+ q) ∨ (∃ r, r <:+ q ∧ T.absent r = true) := by
  intro f
  induction f with
  | zero =>
    intro p q hc hl
    have sq := leaf_suffix hl
    simp only [coverable, Bool.or_eq_true] at hc
    simp only [select]
    by_cases hs : T.skip p = true
    · exact Or.inr ⟨p, sq, G.skip_absent p hs⟩
    · simp only [hs]
      rcases hc with ha | hd
      · exact Or.inr ⟨p, sq, ha⟩
      · exact Or.inl ⟨p, by simp [hd], sq⟩
  | succ f ih =>
    intro p q hc hl
    have sq := leaf_suffix hl
    simp only [select]
    by_cases hs : T.skip p = true
    · exact Or.inr ⟨p, sq, G.skip_absent p hs⟩
    simp only [hs]
    by_cases hsp : split (f + 1) p = true
    · simp only [hsp, ite_true]
      obtain ⟨pos, all⟩ := G.split_ok f p hsp
      cases hl with
      | stop _ _ h => omega
      | down _ _ _ i hi hl' =>
        have hk : (i :: p) ∈ kids T p := mem_kids.mpr ⟨i, hi, rfl⟩
        rcases ih _ q (all _ hk) hl' with ⟨a, ha, haq⟩ | r
        · exact Or.inl ⟨a, List.mem_flatMap.mpr ⟨_, hk, ha⟩, haq⟩
        · exact Or.inr r
    · simp only [hsp]
      by_cases hd : T.drawable p = true
      · exact Or.inl ⟨p, by simp [hd], sq⟩
      · simp only [coverable, Bool.or_eq_true, Bool.and_eq_true, decide_eq_true_eq,
          List.all_eq_true] at hc
        rcases hc with (ha | hd') | ⟨pos, all⟩
        · exact Or.inr ⟨p, sq, ha⟩
        · exact absurd hd' hd
        · have := G.fallback f p (by simpa using hs) (by simpa using hd) pos
            (fun k hk => all ⟨k, hk⟩ (List.mem_attach _ _))
          exact absurd this hsp

/-! The cell streamer's rule after 2026-12-14: split when the children can
    cover at once and the tile wants refining or cannot draw. -/

def kidsCover (T : Tree) (f : Nat) (p : Path) : Bool :=
  decide (0 < T.arity p) && (kids T p).all (coverable T f)

/-- The decision: 0 nothing, 1 split, 2 draw. Inputs as the JavaScript passes them. -/
def action (skip canSplit refine drawable : Bool) : Nat :=
  if skip then 0 else if canSplit && (refine || !drawable) then 1 else if drawable then 2 else 0

theorem action_one (s c r d : Bool) :
    action s c r d = 1 ↔ s = false ∧ c = true ∧ (r || !d) = true := by
  cases s <;> cases c <;> cases r <;> cases d <;> decide

def cellsNew (T : Tree) (refine : Path → Bool) (f : Nat) (p : Path) : Bool :=
  match f with
  | 0 => false
  | f + 1 => action (T.skip p) (kidsCover T f p) (refine p) (T.drawable p) == 1

theorem cellsNew_guarded (T : Tree) (refine : Path → Bool)
    (hs : ∀ p, T.skip p = true → T.absent p = true) : Guarded T (cellsNew T refine) where
  skip_absent := hs
  split_ok := by
    intro f p h
    simp only [cellsNew, beq_iff_eq, action_one, kidsCover, Bool.and_eq_true, decide_eq_true_eq,
      List.all_eq_true] at h
    exact ⟨h.2.1.1, h.2.1.2⟩
  fallback := by
    intro f p hs hd pos all
    simp only [cellsNew, beq_iff_eq, action_one, kidsCover, hs, hd, pos, decide_true, Bool.true_and]
    have : (kids T p).all (coverable T f) = true := List.all_eq_true.mpr all
    simp [this]

/-! The rule before the fix, on two small trees. Tile `[]` has content and
    wants refining; its child `[0]` has no content (no uri) and one child `[0,0]`
    whose content is not loaded yet. -/

def contentless : Tree where
  arity p := if p = [] ∨ p = [0] then 1 else 0
  drawable p := p = []
  absent _ := false
  skip _ := false

/-- moglob-cells.js before the fix: a node with no uri counted as ready and
    always refined; a node with content drew only once loaded. -/
def oldSplit (T : Tree) (uri ready refine : Path → Bool) : Nat → Path → Bool
  | 0, _ => false
  | _ + 1, p => decide (0 < T.arity p) && (!uri p || refine p) &&
      (kids T p).all fun k => !uri k || ready k

def ctUri (p : Path) : Bool := p ≠ [0]
def ctReady (p : Path) : Bool := p = []

theorem old_hole_contentless :
    coverable contentless 2 [] = true ∧
    Leaf contentless 2 [] [0, 0] ∧
    (select contentless (oldSplit contentless ctUri ctReady (fun _ => true)) 2 []) = [] := by
  refine ⟨by decide, ?_, by decide⟩
  exact .down 1 [] [0,0] 0 (by decide) (.down 0 [0] [0,0] 0 (by decide) (.stop 0 [0,0] (Or.inl rfl)))

/-- An evicted parent: `[]` was freed while its children were drawn. The view
    moves away, so `[]` no longer wants refining. Both children are loaded. -/
def evicted : Tree where
  arity p := if p = [] then 2 else 0
  drawable p := p ≠ []
  absent _ := false
  skip _ := false

theorem old_hole_evicted :
    coverable evicted 1 [] = true ∧ Leaf evicted 1 [] [1] ∧
    select evicted (oldSplit evicted (fun _ => true) (fun p => p ≠ []) (fun _ => false)) 1 [] = [] := by
  refine ⟨by decide, ?_, by decide⟩
  exact .down 0 [] [1] 1 (by decide) (.stop 0 [1] (Or.inl rfl))

theorem new_fixes_both :
    select contentless (cellsNew contentless (fun _ => true)) 2 [] = [[0, 0]] ∨
    select contentless (cellsNew contentless (fun _ => true)) 2 [] = [[]] := by
  decide

theorem new_fixes_evicted :
    select evicted (cellsNew evicted (fun _ => false)) 1 [] = [[0], [1]] := by
  decide


/-! Generated JavaScript: the decision table, and test vectors computed by `select`. -/

def bit (i k : Nat) : Bool := (i / 2 ^ k) % 2 == 1

/-- Index `8 * skip + 4 * canSplit + 2 * refine + drawable`. -/
def actionTable : List Nat :=
  (List.range 16).map fun i => action (bit i 3) (bit i 2) (bit i 1) (bit i 0)

theorem actionTable_eq : ∀ s c r d : Bool,
    actionTable[8 * s.toNat + 4 * c.toNat + 2 * r.toNat + d.toNat]? = some (action s c r d) := by
  decide

def mix (h x : Nat) : Nat := ((h + 7919 * x + 1) * 1103515245 + 12345) % 2147483648

def hash (seed salt : Nat) (p : Path) : Nat :=
  (p.foldl mix (mix seed salt)) / 65536

def sample (seed : Nat) : Tree where
  arity p := if p.length < 3 then hash seed 1 p % 4 else 0
  skip p := hash seed 2 p % 13 == 0
  absent p := hash seed 2 p % 13 == 0 || hash seed 3 p % 9 == 0
  drawable p := hash seed 4 p % 3 != 0
def sampleRefine (seed : Nat) (p : Path) : Bool := hash seed 5 p % 2 == 0

def nodes (T : Tree) : Nat → Path → List Path
  | 0, p => [p]
  | f + 1, p => p :: (kids T p).flatMap (nodes T f)

def pathJs (p : Path) : String := "'" ++ ".".intercalate (p.reverse.map toString) ++ "'"
def flag (b : Bool) : String := if b then "1" else "0"

def vector (seed : Nat) : String :=
  let T := sample seed
  let r := sampleRefine seed
  let row := fun p => "[" ++ pathJs p ++ ", " ++ toString (T.arity p) ++ ", " ++ flag (T.skip p) ++ ", " ++
    flag (T.absent p) ++ ", " ++ flag (T.drawable p) ++ ", " ++ flag (r p) ++ "]"
  "  {\n    nodes: [" ++ ", ".intercalate ((nodes T 3 []).map row) ++ "],\n    drawn: [" ++
    ", ".intercalate ((select T (cellsNew T r) 3 []).map pathJs) ++ "],\n    coverable: " ++
    flag (coverable T 3 []) ++ ",\n  },\n"

def javascript : String :=
  "// Generated by lean/Tiles.lean. Run npm run generate:lean to update.\n" ++
  "// The REPLACE refinement decision for one tile (Tiles.action). A rule that uses it,\n" ++
  "// with canSplit = every child coverable, never draws a tile with a descendant and\n" ++
  "// leaves no hole (Tiles.disjoint, Tiles.cover, Tiles.cellsNew_guarded).\n" ++
  "export const NOTHING = 0\nexport const SPLIT = 1\nexport const DRAW = 2\n" ++
  "// Index 8 * skip + 4 * canSplit + 2 * refine + drawable.\n" ++
  "const actions = [" ++ ", ".intercalate (actionTable.map toString) ++ "]\n" ++
  "export function replaceAction(skip, canSplit, refine, drawable) {\n" ++
  "  return actions[(skip ? 8 : 0) + (canSplit ? 4 : 0) + (refine ? 2 : 0) + (drawable ? 1 : 0)]\n}\n"

def vectors : String :=
  "// Generated by lean/Tiles.lean. Run npm run generate:lean to update.\n" ++
  "// Trees from Tiles.sample and the tiles that Tiles.select draws with Tiles.cellsNew.\n" ++
  "// A node is [path, children, skip, absent, drawable, refine]; paths list child indexes from the root.\n" ++
  "// prettier-ignore\n" ++
  "export const tileVectors = [\n" ++ String.join ((List.range 40).map vector) ++ "]\n"

end Tiles
