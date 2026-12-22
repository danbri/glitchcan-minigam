import Std

/-!
Two dispatches for opaque visibility when atomic<vec2u> is unavailable.
For each pixel the inputs to the two maxima must describe the same hits.
The high word is an unsigned nearness key. A larger key wins. The low word
is a sample ID. The empty pixel is (0,0). This model begins after clipping,
coverage and float conversion. No claim about the projection or GPU memory.
-/
namespace SurfaceVisibility

structure Hit where
  key : Fin 4294967296
  id : Fin 4294967296

def packed (h : Hit) : Nat := h.key.val * 4294967296 + h.id.val

def highest (f : Hit → Nat) : List Hit → Nat
  | [] => 0
  | h :: hs => max (f h) (highest f hs)

def nearness (h : Hit) := h.key.val
def atKey (k : Nat) (h : Hit) := if h.key.val = k then h.id.val else 0

theorem below (f : Hit → Nat) (hs : List Hit) (h : Hit) (mem : h ∈ hs) :
    f h ≤ highest f hs := by
  induction hs with
  | nil => simp at mem
  | cons a hs ih =>
    simp only [List.mem_cons] at mem
    rw [highest]
    rcases mem with rfl | hm
    · exact Nat.le_max_left _ _
    · exact Nat.le_trans (ih hm) (Nat.le_max_right _ _)

theorem attained (f : Hit → Nat) (hs : List Hit) (pos : 0 < highest f hs) :
    ∃ h ∈ hs, f h = highest f hs := by
  induction hs with
  | nil => simp [highest] at pos
  | cons a hs ih =>
    rw [highest] at pos ⊢
    by_cases ha : highest f hs ≤ f a
    · exact ⟨a, by simp, (Nat.max_eq_left ha).symm⟩
    · rw [Nat.max_eq_right (by omega : f a ≤ highest f hs)] at pos ⊢
      obtain ⟨h, hm, he⟩ := ih pos
      exact ⟨h, List.mem_cons_of_mem a hm, he⟩

/-- Even if the second dispatch visits a different order, the packed
result is the same. Membership equivalence also allows duplicate fragments. -/
theorem two_pass (first second : List Hit) (same : ∀ h, h ∈ first ↔ h ∈ second) :
    let k := highest nearness first
    k * 4294967296 + highest (atKey k) second = highest packed first := by
  let k := highest nearness first
  let i := highest (atKey k) second
  change k * 4294967296 + i = highest packed first
  apply Nat.le_antisymm
  · by_cases hi : 0 < i
    · obtain ⟨h, hm, he⟩ := attained (atKey k) second hi
      have hp := below packed first h ((same h).mpr hm)
      change atKey k h = i at he
      unfold atKey at he
      change h.key.val * 4294967296 + h.id.val ≤ highest packed first at hp
      split at he
      · rename_i eq
        rw [eq, he] at hp
        exact hp
      · exact False.elim ((Nat.ne_of_gt hi) he.symm)
    · rw [Nat.eq_zero_of_not_pos hi, Nat.add_zero]
      by_cases hk : 0 < k
      · obtain ⟨h, hm, he⟩ := attained nearness first hk
        have hp := below packed first h hm
        change h.key.val = k at he
        change h.key.val * 4294967296 + h.id.val ≤ highest packed first at hp
        rw [he] at hp
        exact Nat.le_trans (Nat.le_add_right _ _) hp
      · rw [Nat.eq_zero_of_not_pos hk, Nat.zero_mul]
        exact Nat.zero_le _
  · by_cases hp : 0 < highest packed first
    · obtain ⟨h, hm, he⟩ := attained packed first hp
      have hk : h.key.val ≤ k := below nearness first h hm
      have hi : atKey k h ≤ i := below (atKey k) second h ((same h).mp hm)
      unfold atKey at hi
      change h.key.val * 4294967296 + h.id.val = highest packed first at he
      have := h.id.isLt
      split at hi <;> omega
    · omega

end SurfaceVisibility
