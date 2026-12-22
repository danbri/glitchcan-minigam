import Js
import March

/-! Titan flight in local metres. The proofs use exact rationals. The caller
supplies the distance bound and the LOD interval. Coordinate transforms,
floating-point arithmetic and rendering are outside these statements. -/
namespace TitanFlight

def radius : Nat := 2575000

/-- Squared distance to the tunnel axis segment minus the squared radius.
    dz measures excess beyond the ends. The value is in m², for sign tests. -/
def vault (dx y dz : Rat) : Rat :=
  dx * dx + (y - 11 / 2) * (y - 11 / 2) + dz * dz - 36

private theorem square_bound (x r : Rat) (lo : -r ≤ x) (hi : x ≤ r) :
    x * x ≤ r * r := by
  have := Rat.mul_nonneg (show 0 ≤ r - x by grind) (show 0 ≤ r + x by grind)
  grind

/-- Includes both end caps and all corners of the stated corridor. -/
theorem vault_inside (dx y dz : Rat) (hx : March.absQ dx ≤ 2)
    (lo : 2 ≤ y) (hi : y ≤ 9) (hz : March.absQ dz ≤ 1) :
    vault dx y dz ≤ 0 := by
  unfold March.absQ at hx hz
  have := square_bound dx 2 (by grind) (by grind)
  have := square_bound (y - 11 / 2) (7 / 2) (by grind) (by grind)
  have := square_bound dz 1 (by grind) (by grind)
  unfold vault
  grind

def safeStride (clearance request : Rat) : Rat :=
  min (max 0 request) (max 0 (clearance - 8 / 100) * (1 / 2))

theorem stride_nonneg (clearance request : Rat) :
    0 ≤ safeStride clearance request := by
  unfold safeStride
  grind

theorem stride_le_request (clearance request : Rat) (h : 0 ≤ request) :
    safeStride clearance request ≤ request := by
  unfold safeStride
  grind

/-- At any point along the step, preserve every initial positive margin up
    to 8 cm. The starting clearance must bound the true distance from below.
    Distance to the obstacle can decrease by at most the distance travelled. -/
theorem stride_margin (clearance request start travel remaining margin : Rat)
    (bound : clearance ≤ start) (step : travel ≤ safeStride clearance request)
    (distance : start - travel ≤ remaining)
    (positive : 0 < margin) (initial : margin ≤ start) (limit : margin ≤ 8 / 100) :
    0 < remaining ∧ margin ≤ remaining := by
  unfold safeStride at step
  grind

/-- Weight of the far samples across an overlap with near < far. -/
def lodMix (distance near far : Rat) : Rat :=
  min 1 (max 0 ((distance - near) / (far - near)))

theorem lod_range (distance near far : Rat) :
    0 ≤ lodMix distance near far ∧ lodMix distance near far ≤ 1 := by
  unfold lodMix
  grind

theorem lod_mono (a b near far : Rat) (width : near < far) (order : a ≤ b) :
    lodMix a near far ≤ lodMix b near far := by
  have pos := Rat.inv_pos.mpr ((Rat.lt_iff_sub_pos near far).mp width)
  have := Rat.mul_le_mul_of_nonneg_right (show a - near ≤ b - near by grind) (Rat.le_of_lt pos)
  simp only [lodMix, Rat.div_def]
  grind

theorem lod_endpoints (near far : Rat) (width : near < far) :
    lodMix near near far = 0 ∧ lodMix far near far = 1 := by
  have cancel := Rat.mul_inv_cancel (far - near) (by grind)
  simp only [lodMix, Rat.div_def, Rat.sub_self, Rat.zero_mul, cancel]
  grind

def melt (a b k : Rat) : Rat :=
  let h := max (k - March.absQ (a - b)) 0
  min a b - h * h * (1 / 4) / k

theorem melt_le (a b k : Rat) (width : 0 < k) :
    melt a b k ≤ a ∧ melt a b k ≤ b := by
  let h := max (k - March.absQ (a - b)) 0
  have hn : 0 ≤ h := by unfold h; grind
  have debit : 0 ≤ h * h * (1 / 4) / k := by
    rw [Rat.div_def]
    exact Rat.mul_nonneg (Rat.mul_nonneg (Rat.mul_nonneg hn hn) (by grind))
      (Rat.le_of_lt (Rat.inv_pos.mpr width))
  unfold melt
  grind

def erode (mouth s1 s2 s3 : Rat) : Rat :=
  (52 / 100 + mouth * (94 / 100)) *
    (132 / 100 + 37 / 100 * s1 + 44 / 100 * s2 + 43 / 100 * s3)

/-- Only the lower bounds on the mouth weight and sine values are needed. -/
theorem erosion_lower (mouth s1 s2 s3 : Rat)
    (hm : 0 ≤ mouth) (h1 : -1 ≤ s1) (h2 : -1 ≤ s2) (h3 : -1 ≤ s3) :
    416 / 10000 ≤ erode mouth s1 s2 s3 := by
  let a := 52 / 100 + mouth * (94 / 100)
  let b := 132 / 100 + 37 / 100 * s1 + 44 / 100 * s2 + 43 / 100 * s3
  have ha : 52 / 100 ≤ a := by unfold a; grind
  have hb : 8 / 100 ≤ b := by unfold b; grind
  have := Rat.mul_le_mul_of_nonneg_right ha (show 0 ≤ b by grind)
  change 416 / 10000 ≤ a * b
  grind

/-- The field stays strictly positive in the bore for any rock and other
    channel values. This is a sign guarantee. The field need not be a distance. -/
theorem bore_open (dx y dz radial mouth s1 s2 s3 rock vent gallery window : Rat)
    (hx : March.absQ dx ≤ 2) (lo : 2 ≤ y) (hi : y ≤ 9) (hz : March.absQ dz ≤ 1)
    (root : radial * radial = max 0 (vault dx y dz + 36))
    (hm : 0 ≤ mouth) (h1 : -1 ≤ s1) (h2 : -1 ≤ s2) (h3 : -1 ≤ s3) :
    let tunnel := radial - 6 - erode mouth s1 s2 s3
    let voids := melt (melt tunnel vent 2) (melt gallery window 2) 2
    416 / 10000 ≤ max rock (-voids) := by
  have inside := vault_inside dx y dz hx lo hi hz
  have radius_le : radial ≤ 6 := by
    apply Classical.byContradiction
    intro bad
    have := Rat.mul_pos (show 0 < radial - 6 by grind) (show 0 < radial + 6 by grind)
    grind
  have := erosion_lower mouth s1 s2 s3 hm h1 h2 h3
  let tunnel := radial - 6 - erode mouth s1 s2 s3
  have := (melt_le tunnel vent 2 (by grind)).1
  have := (melt_le (melt tunnel vent 2) (melt gallery window 2) 2 (by grind)).1
  grind

/-! Expressions used by the JavaScript printer. -/
def vaultExpr : Js.E :=
  let sq := fun t => Js.E.mul t t
  let dy := Js.E.sub (.var "y") (.div (.lit 11) (.lit 2))
  .sub (.add (.add (sq (.var "dx")) (sq dy)) (sq (.var "dz"))) (.lit 36)

def strideExpr : Js.E :=
  let space := Js.E.sub (.var "clearance") (.div (.lit 8) (.lit 100))
  .min (.max (.lit 0) (.var "request")) (.mul (.max (.lit 0) space) (.div (.lit 1) (.lit 2)))

def lodExpr : Js.E :=
  let offset := Js.E.sub (.var "distance") (.var "near")
  let width := Js.E.sub (.var "far") (.var "near")
  .min (.lit 1) (.max (.lit 0) (.div offset width))

def overlapExpr : Js.E :=
  let d := Js.E.sub (.var "a") (.var "b")
  .max (.sub (.var "k") (.max d (.neg d))) (.lit 0)

def meltExpr : Js.E :=
  let h := Js.E.var "h"
  let debit := Js.E.mul (.mul h h) (.div (.lit 1) (.lit 4))
  .sub (.min (.var "a") (.var "b")) (.div debit (.var "k"))

def erodeExpr : Js.E :=
  let pct := fun n => Js.E.div (.lit n) (.lit 100)
  let weight := Js.E.add (pct 52) (.mul (.var "mouth") (pct 94))
  let phase := Js.E.add (pct 132) (.mul (pct 37) (.var "s1"))
  .mul weight (.add (.add phase (.mul (pct 44) (.var "s2"))) (.mul (pct 43) (.var "s3")))

theorem melt_eval (ρ : String → Rat) :
    meltExpr.eval (fun x => if x = "h" then overlapExpr.eval ρ else ρ x) =
      melt (ρ "a") (ρ "b") (ρ "k") := by
  simp [meltExpr, overlapExpr, Js.E.eval, melt, March.absQ]

theorem erode_eval (ρ : String → Rat) :
    erodeExpr.eval ρ = erode (ρ "mouth") (ρ "s1") (ρ "s2") (ρ "s3") := by
  simp [erodeExpr, Js.E.eval, erode]

theorem vault_eval (ρ : String → Rat) :
    vaultExpr.eval ρ = vault (ρ "dx") (ρ "y") (ρ "dz") := by
  simp [vaultExpr, Js.E.eval, vault]

theorem stride_eval (ρ : String → Rat) :
    strideExpr.eval ρ = safeStride (ρ "clearance") (ρ "request") := by
  simp [strideExpr, Js.E.eval, safeStride]

theorem lod_eval (ρ : String → Rat) :
    lodExpr.eval ρ = lodMix (ρ "distance") (ρ "near") (ρ "far") := by
  simp [lodExpr, Js.E.eval, lodMix]

def javascript : String :=
  "// Generated by lean/TitanFlight.lean. Run npm run generate:lean to update.\n" ++
  "export const RADIUS = " ++ toString radius ++ "\n" ++
  "// In m². dz is the excess beyond the tunnel ends. Use the sign only.\n" ++
  Js.fn "vault" ["dx", "y", "dz"] vaultExpr.js ++
  "// Smooth minimum. Requires k > 0.\n" ++
  "export function melt(a, b, k) {\n  const h = " ++ overlapExpr.js ++
  "\n  return " ++ meltExpr.js ++ "\n}\n" ++
  "// Erosion in metres, from the mouth weight and three sine values.\n" ++
  Js.fn "erode" ["mouth", "s1", "s2", "s3"] erodeExpr.js ++
  "// Requires a lower bound on distance in metres.\n" ++
  Js.fn "safeStride" ["clearance", "request"] strideExpr.js ++
  "// Far weight. Requires near < far.\n" ++
  Js.fn "lodMix" ["distance", "near", "far"] lodExpr.js

end TitanFlight
