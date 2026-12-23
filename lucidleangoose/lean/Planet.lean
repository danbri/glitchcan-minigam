import Js
import March

/-!
The JavaScript and WGSL terrain kernels use the same scalar expressions.
Proofs use exact rationals for those expressions and integers for cache
addresses. Both printers are trusted. The caller supplies distance,
Lipschitz and error bounds, including a margin for floating-point error.
-/
namespace Planet

def solidGap (ground ice pebble prop : Rat) : Rat :=
  min (min ground ice) (min pebble prop)

def travelLimit (gap request : Rat) : Rat :=
  min (max 0 request) (max 0 (gap - 6 / 100) * (1 / 2))

def cover (width offset : Rat) : Rat :=
  max 0 (min 1 (1 - offset / width))

def excludes (sampleValue lip radius errorBound : Rat) : Prop :=
  lip * radius + errorBound < March.absQ sampleValue

theorem solidGap_positive (ground ice pebble prop : Rat) :
    0 < solidGap ground ice pebble prop ↔
    0 < ground ∧ 0 < ice ∧ 0 < pebble ∧ 0 < prop := by
  unfold solidGap
  grind

theorem solidGap_lip {P : Type} {d : P → P → Rat} {L : Rat}
    {g i b p : P → Rat} (hg : March.Lip L d g) (hi : March.Lip L d i)
    (hb : March.Lip L d b) (hp : March.Lip L d p) :
    March.Lip L d (fun x => solidGap (g x) (i x) (b x) (p x)) :=
  March.lip_union (March.lip_union hg hi) (March.lip_union hb hp)

theorem travel_range (gap request : Rat) :
    0 ≤ travelLimit gap request ∧ travelLimit gap request ≤ max 0 request := by
  unfold travelLimit
  grind

/-- At any point along the step, retain the smaller of the initial clearance
    and 6 cm. A conservative initial sample and a field that decreases by at
    most twice the distance travelled suffice. -/
theorem travel_safe (gap request start travel remaining : Rat)
    (initial : 0 < start) (bound : gap ≤ start)
    (step : travel ≤ travelLimit gap request)
    (fall : start - 2 * travel ≤ remaining) :
    0 < remaining ∧ min start (6 / 100) ≤ remaining := by
  unfold travelLimit at step
  grind

/-- The four component fields may vary along a path. Every point within
    the step budget remains in all four open exteriors. -/
theorem travel_exterior {P : Type} {d : P → P → Rat} {g i b p : P → Rat}
    (hg : March.Lip 2 d g) (hi : March.Lip 2 d i)
    (hb : March.Lip 2 d b) (hp : March.Lip 2 d p)
    (x y : P) (request : Rat)
    (initial : 0 < solidGap (g x) (i x) (b x) (p x))
    (step : d x y ≤ travelLimit (solidGap (g x) (i x) (b x) (p x)) request) :
    0 < g y ∧ 0 < i y ∧ 0 < b y ∧ 0 < p y := by
  have changeBound := solidGap_lip hg hi hb hp x y
  unfold March.absQ at changeBound
  apply (solidGap_positive _ _ _ _).mp
  exact (travel_safe _ _ _ _ _ initial Rat.le_refl step (by grind)).1

theorem cover_range (width offset : Rat) :
    0 ≤ cover width offset ∧ cover width offset ≤ 1 := by
  unfold cover
  grind

theorem cover_antitone (width a b : Rat) (positive : 0 < width) (order : a ≤ b) :
    cover width b ≤ cover width a := by
  have := Rat.mul_le_mul_of_nonneg_right order (Rat.le_of_lt (Rat.inv_pos.mpr positive))
  simp only [cover, Rat.div_def]
  grind

theorem cover_endpoints (width : Rat) (positive : 0 < width) :
    cover width 0 = 1 ∧ cover width width = 0 := by
  have cancel := Rat.mul_inv_cancel width (by grind)
  simp only [cover, Rat.div_def, Rat.zero_mul, cancel]
  grind

/-- A sample with bounded error excludes the zero set from a whole ball.
    Strict inequality is essential, including at cell boundaries. -/
theorem excludes_sign {P : Type} {d : P → P → Rat} {f : P → Rat}
    {sampleValue lip radius errorBound : Rat} {center point : P}
    (field : March.Lip lip d f) (nonneg : 0 ≤ lip)
    (error : March.absQ (sampleValue - f center) ≤ errorBound)
    (discard : excludes sampleValue lip radius errorBound)
    (inside : d center point ≤ radius) :
    (0 < sampleValue ∧ 0 < f point) ∨ (sampleValue < 0 ∧ f point < 0) := by
  have variation := field center point
  have bound := Rat.mul_le_mul_of_nonneg_left inside nonneg
  unfold excludes at discard
  unfold March.absQ at *
  grind

abbrev Point := Rat × Rat × Rat

def maxDistance (p q : Point) : Rat :=
  max (March.absQ (p.1 - q.1))
    (max (March.absQ (p.2.1 - q.2.1)) (March.absQ (p.2.2 - q.2.2)))

/-- In the max norm, the radius is the cube half-edge. Every descendant
    cell is covered too. A Euclidean Lipschitz bound instead needs a radius
    that covers the corners, as in excludes_sign. -/
theorem cube_zero_free {f : Point → Rat} {sampleValue lip radius errorBound : Rat}
    {center : Point} (field : March.Lip lip maxDistance f) (nonneg : 0 ≤ lip)
    (error : March.absQ (sampleValue - f center) ≤ errorBound)
    (discard : excludes sampleValue lip radius errorBound)
    (p : Point) (x : March.absQ (center.1 - p.1) ≤ radius)
    (y : March.absQ (center.2.1 - p.2.1) ≤ radius)
    (z : March.absQ (center.2.2 - p.2.2) ≤ radius) : f p ≠ 0 := by
  have inside : maxDistance center p ≤ radius := by unfold maxDistance; grind
  have := excludes_sign field nonneg error discard inside
  grind

/-! Terrain cache. The base exponent starts at −7, with up to 16 consecutive levels. -/
def terrainSlot (baseExponent : Int) (level : Nat) : Int :=
  (level + baseExponent + 7) % 16

theorem terrainSlot_range (baseExponent : Int) (level : Nat) (base : -7 ≤ baseExponent) :
    0 ≤ level + baseExponent + 7 ∧
    0 ≤ terrainSlot baseExponent level ∧ terrainSlot baseExponent level < 16 := by
  unfold terrainSlot
  omega

theorem terrainSlot_injective (baseExponent : Int) (i j : Nat) (hi : i < 16) (hj : j < 16) :
    terrainSlot baseExponent i = terrainSlot baseExponent j ↔ i = j := by
  unfold terrainSlot
  omega

/-- A shared exponent keeps its slot when the window moves one level either way. -/
theorem terrainSlot_shift (baseExponent : Int) (level : Nat) :
    terrainSlot (baseExponent + 1) level = terrainSlot baseExponent (level + 1) := by
  unfold terrainSlot
  omega

def terrainAddress (slot x z : Int) : Int := slot * (99 * 99) + z * 99 + x

def inTerrainSlot (slot address : Int) : Prop :=
  0 ≤ slot * (99 * 99) ∧ slot * (99 * 99) ≤ address ∧
  address < (slot + 1) * (99 * 99) ∧ (slot + 1) * (99 * 99) ≤ 16 * (99 * 99)

/-- Distinct active levels cannot address the same sample, even across the wrap. -/
theorem terrainSlot_disjoint (baseExponent address : Int) (i j : Nat)
    (hi : i < 16) (hj : j < 16) (distinct : i ≠ j)
    (inside : inTerrainSlot (terrainSlot baseExponent i) address) :
    ¬ inTerrainSlot (terrainSlot baseExponent j) address := by
  intro overlap
  apply distinct
  apply (terrainSlot_injective baseExponent i j hi hj).mp
  unfold inTerrainSlot at *
  omega

/-- All writes to the padded grid stay inside the physical slot. -/
theorem terrainAddress_range (slot x z : Int) (hs : 0 ≤ slot ∧ slot < 16)
    (hx : 0 ≤ x ∧ x < 99) (hz : 0 ≤ z ∧ z < 99) :
    inTerrainSlot slot (terrainAddress slot x z) := by
  unfold inTerrainSlot terrainAddress
  omega

/-- Each slope read at offset ±1 or ±99 reaches its intended neighbour in this slot. -/
theorem terrainAddress_neighbour (slot x z dx dz : Int) (hs : 0 ≤ slot ∧ slot < 16)
    (hx : 1 ≤ x ∧ x ≤ 96) (hz : 1 ≤ z ∧ z ≤ 96)
    (hdx : -1 ≤ dx ∧ dx ≤ 1) (hdz : -1 ≤ dz ∧ dz ≤ 1) :
    let a := terrainAddress slot x z + dx + dz * 99
    a = terrainAddress slot (x + dx) (z + dz) ∧ inTerrainSlot slot a := by
  have shift : terrainAddress slot x z + dx + dz * 99 =
      terrainAddress slot (x + dx) (z + dz) := by unfold terrainAddress; omega
  exact ⟨shift, shift.symm ▸ terrainAddress_range slot (x + dx) (z + dz) hs (by omega) (by omega)⟩

/-- The rock visibility shader clips its ellipsoid chord to three half spaces.
    For any existing interval, one clipping step keeps precisely the points
    accepted by the corresponding plane of the signed proximity field.
    f is the remaining plane offset and g the ray slope in unit rock space. -/
theorem clip_plane (lo hi t f g : Rat) :
    (if g < 0 then max lo (f/g) ≤ t ∧ t ≤ hi
     else if 0 < g then lo ≤ t ∧ t ≤ min hi (f/g)
     else lo ≤ t ∧ t ≤ hi ∧ 0 ≤ f) ↔
    lo ≤ t ∧ t ≤ hi ∧ t*g ≤ f := by
  by_cases neg : g < 0
  · have cancel : f / g * g = f := by
      rw [Rat.div_def, Rat.mul_assoc, Rat.inv_mul_cancel g (by grind), Rat.mul_one]
    have flip : f/g ≤ t ↔ t*g ≤ f := by
      constructor
      · intro h
        have z := Rat.mul_le_mul_of_nonneg_right h (show 0 ≤ -g by grind)
        rw [Rat.mul_neg, Rat.mul_neg, cancel] at z
        grind
      · intro h
        apply Rat.le_of_mul_le_mul_right (c := -g) _ (by grind)
        rw [Rat.mul_neg, Rat.mul_neg, cancel]
        grind
    grind
  · by_cases pos : 0 < g
    · have keep : t ≤ f/g ↔ t*g ≤ f := by
        rw [← Rat.not_lt, Rat.div_lt_iff pos, Rat.not_lt]
      grind
    · have : g = 0 := by grind
      subst g
      simp [Rat.mul_zero]

/-! Lucid actor hits in the planet camera frame. -/
def rayPoint (origin dir : Point) (t : Rat) : Point :=
  (origin.1 + t * dir.1, origin.2.1 + t * dir.2.1, origin.2.2 + t * dir.2.2)

def dot (a b : Point) : Rat :=
  a.1 * b.1 + a.2.1 * b.2.1 + a.2.2 * b.2.2

def cross (a b : Point) : Point :=
  (a.2.1 * b.2.2 - a.2.2 * b.2.1, a.2.2 * b.1 - a.1 * b.2.2, a.1 * b.2.1 - a.2.1 * b.1)

/-- Measured from vertex A, the ray and barycentric coordinates give
    the same point. offset is the eye minus A, and ab and ac are edges. -/
theorem triangle_ray (offset dir ab ac : Point) :
    let p := cross dir ac
    let q := cross offset ab
    let den := dot ab p
    let u := dot offset p
    let v := dot dir q
    let t := dot ac q
    den ≠ 0 → rayPoint offset dir (t / den) =
      (u / den * ab.1 + v / den * ac.1, u / den * ab.2.1 + v / den * ac.2.1,
       u / den * ab.2.2 + v / den * ac.2.2) := by
  intro p q den u v t h
  have coord (x d b c : Rat) (eq : den * x + t * d = u * b + v * c) :
      x + t / den * d = u / den * b + v / den * c := by
    have cancel := Rat.mul_inv_cancel den h
    simp only [Rat.div_def]
    grind
  simp only [rayPoint, Prod.mk.injEq]
  refine ⟨coord _ _ _ _ ?_, coord _ _ _ _ ?_, coord _ _ _ _ ?_⟩ <;>
    simp only [den, u, v, t, p, q, dot, cross] <;> grind

/-- Two-sided ray test on signed Möller–Trumbore numerators. Include all
    three edges and require a strictly positive ray parameter. -/
theorem triangle_hit_iff (den u v t : Rat) (h : den ≠ 0) :
    let s : Rat := if den < 0 then -1 else 1
    (0 ≤ s * u ∧ 0 ≤ s * v ∧ s * u + s * v ≤ March.absQ den ∧ 0 < s * t) ↔
    0 ≤ u / den ∧ 0 ≤ v / den ∧ u / den + v / den ≤ 1 ∧ 0 < t / den := by
  intro s
  have pos : 0 < March.absQ den := by unfold March.absQ; grind
  have scale (x : Rat) : x / den * March.absQ den = s * x := by
    have cancel : x / den * den = x := Rat.div_mul_cancel h
    unfold s March.absQ
    grind
  have le (x y : Rat) : x ≤ y ↔ x * March.absQ den ≤ y * March.absQ den := by
    rw [← Rat.not_lt, ← Rat.not_lt, Rat.mul_lt_mul_right pos]
  rw [le 0 (u / den), le 0 (v / den), le (u / den + v / den) 1,
      ← Rat.mul_lt_mul_right (a := 0) (b := t / den) pos]
  simp only [Rat.zero_mul, Rat.one_mul, Rat.add_mul, scale]

/-- Apply one row of the actor rotation. The local origin maps to the
    camera eye, and the rotation alone maps the unit ray direction. -/
theorem actor_ray (row localOrigin localDir : Point) (base s t eye worldDir : Rat)
    (origin : base + s * dot row localOrigin = eye)
    (direction : dot row localDir = worldDir) :
    base + s * dot row (rayPoint localOrigin localDir t) = eye + (s * t) * worldDir := by
  rw [← origin, ← direction]
  simp only [dot, rayPoint]
  grind

/-- A strict local cutoff discards exactly the hits beyond the world limit. -/
theorem actor_beyond (limit s t : Rat) (positive : 0 < s) :
    limit / s < t ↔ limit < s * t :=
  Rat.div_lt_iff' positive

/-- Clip W uses the hit displacement projected onto F.fw.xyz. -/
theorem actor_forward (eye worldDir forward : Point) (s t : Rat) :
    let hit := rayPoint eye worldDir (s * t)
    dot (hit.1 - eye.1, hit.2.1 - eye.2.1, hit.2.2 - eye.2.2) forward =
      (s * t) * dot worldDir forward := by
  simp only [dot, rayPoint]
  grind

/-! Atlas surface samples. Camera coordinates use positive forward z = clip W.
    Apply the axis formulas independently to right and up. -/
def cameraDepth (A B z : Rat) : Rat := A + B / z

def cameraForward (A B d : Rat) : Rat := B / (d - A)

def projectAxis (s offset x z : Rat) : Rat := (s * x + offset * z) / z

def recoverAxis (s offset q z : Rat) : Rat := (q - offset) * z / s

/-- The denominator used to reconstruct a point in front of the eye is positive. -/
theorem cameraDepth_positive (A B z : Rat) (hB : 0 < B) (hz : 0 < z) :
    0 < cameraDepth A B z - A := by
  have h : 0 < B / z := (Rat.lt_div_iff hz).mpr (by simp [hB])
  unfold cameraDepth
  grind

theorem cameraDepth_order (A B a b : Rat) (hB : 0 < B) (ha : 0 < a) (hb : 0 < b) :
    cameraDepth A B b < cameraDepth A B a ↔ a < b := by
  have swap (x y z : Rat) : x / y * z = x * z / y := by
    simp only [Rat.div_def]
    grind
  unfold cameraDepth
  rw [Rat.add_lt_add_left, Rat.lt_div_iff ha, swap, Rat.div_lt_iff hb,
      Rat.mul_lt_mul_left hB]

/-- Decode a projected point. A signed nonzero scale allows either axis orientation. -/
theorem surface_roundtrip (A B s offset x z : Rat) (hB : 0 < B) (hs : s ≠ 0) (hz : 0 < z) :
    let w := cameraForward A B (cameraDepth A B z)
    w = z ∧ recoverAxis s offset (projectAxis s offset x z) w = x := by
  have positive := cameraDepth_positive A B z hB hz
  have depth : z * (cameraDepth A B z - A) = B := by
    have cancel : B / z * z = B := Rat.div_mul_cancel (Rat.ne_of_gt hz)
    unfold cameraDepth
    grind
  have axis : (projectAxis s offset x z - offset) * z = x * s := by
    have cancel : projectAxis s offset x z * z = s * x + offset * z :=
      Rat.div_mul_cancel (Rat.ne_of_gt hz)
    grind
  have forward : cameraForward A B (cameraDepth A B z) = z := by
    have cancel := Rat.mul_div_cancel (a := z) (Rat.ne_of_gt positive)
    rw [depth] at cancel
    exact cancel
  refine ⟨forward, ?_⟩
  rw [forward, recoverAxis, axis, Rat.mul_div_cancel hs]

/-- Reproject a stored sample from the same camera. The reconstructed point is
    in front of the eye and gives back both the depth and the screen coordinate. -/
theorem surface_reproject (A B s offset q d : Rat) (hB : 0 < B) (hs : s ≠ 0) (hd : A < d) :
    let z := cameraForward A B d
    0 < z ∧ cameraDepth A B z = d ∧ projectAxis s offset (recoverAxis s offset q z) z = q := by
  intro z
  have pos : 0 < d - A := by grind
  have hz : 0 < z := (Rat.lt_div_iff pos).mpr (by simp [hB])
  have dz : (d - A) * z = B := by
    rw [Rat.mul_comm]
    exact Rat.div_mul_cancel (Rat.ne_of_gt pos)
  have axis : s * recoverAxis s offset q z + offset * z = q * z := by
    unfold recoverAxis
    rw [Rat.mul_comm s, Rat.div_mul_cancel hs]
    grind
  refine ⟨hz, ?_, ?_⟩
  · unfold cameraDepth
    rw [← dz, Rat.mul_div_cancel (Rat.ne_of_gt hz)]
    grind
  · unfold projectAxis
    rw [axis, Rat.mul_div_cancel (Rat.ne_of_gt hz)]

/-- The finite perspective coefficients give depthAt in depth.js. -/
theorem finiteDepth (n f z : Rat) (hn : 0 < n) (hf : n < f) (hz : 0 < z) :
    let A := -n / (f - n)
    let B := n * f / (f - n)
    A < 0 ∧ 0 < B ∧ cameraDepth A B z = n * (f - z) / (z * (f - n)) := by
  have gap : 0 < f - n := by grind
  have product := Rat.mul_pos hn (show 0 < f by grind)
  refine ⟨(Rat.div_lt_iff gap).mpr (by grind), (Rat.lt_div_iff gap).mpr (by simp [product]), ?_⟩
  have cancel := Rat.mul_inv_cancel z (Rat.ne_of_gt hz)
  have sides := Rat.mul_inv_cancel (f - n) (Rat.ne_of_gt gap)
  have both := Rat.mul_inv_cancel (z * (f - n)) (Rat.ne_of_gt (Rat.mul_pos hz gap))
  simp only [cameraDepth, Rat.div_def]
  grind

/-- The depth test against zero includes the near plane and excludes the far plane. -/
theorem finiteDepth_range (n f z : Rat) (hn : 0 < n) (hf : n < f) (hz : 0 < z) :
    let d := cameraDepth (-n / (f - n)) (n * f / (f - n)) z
    0 < d ∧ d ≤ 1 ↔ n ≤ z ∧ z < f := by
  have gap : 0 < f - n := by grind
  have pos := Rat.mul_pos hz gap
  dsimp only
  rw [(finiteDepth n f z hn hf hz).2.2, Rat.lt_div_iff pos, Rat.zero_mul,
    Rat.mul_pos_iff_of_pos_left hn, ← Rat.not_lt, Rat.lt_div_iff pos, Rat.one_mul]
  have order := Rat.mul_lt_mul_right (a := z) (b := n) (show 0 < f by grind)
  grind

theorem infiniteDepth_range (n z : Rat) (hn : 0 < n) (hz : 0 < z) :
    let d := cameraDepth 0 n z
    0 < d ∧ d ≤ 1 ↔ n ≤ z := by
  simp only [cameraDepth, Rat.zero_add, Rat.lt_div_iff hz, Rat.zero_mul, hn, true_and]
  rw [← Rat.not_lt, Rat.lt_div_iff hz, Rat.one_mul, Rat.not_lt]

/-! World-space samples retained across camera moves. -/
def relativeTo (p origin : Point) : Point :=
  (p.1 - origin.1, p.2.1 - origin.2.1, p.2.2 - origin.2.2)

/-- One destination view coordinate. Use the right, up or forward unit axis. -/
def viewCoord (axis eye p : Point) : Rat :=
  dot axis (relativeTo p eye)

/-- Decode a source hit, including the negative Z of the camera frame.
    Applying a row of view(new) * world(old) gives the same coordinate as
    storing the hit in world space and then subtracting the new eye. -/
theorem surface_relative (src dst right up back axis : Point)
    (A B sx sy ox oy x y z : Rat) (hB : 0 < B) (hx : sx ≠ 0) (hy : sy ≠ 0) (hz : 0 < z) :
    let w := cameraForward A B (cameraDepth A B z)
    let hit := (recoverAxis sx ox (projectAxis sx ox x z) w,
                recoverAxis sy oy (projectAxis sy oy y z) w, -w)
    let world := rayPoint (rayPoint (rayPoint src right x) up y) back (-z)
    let row := (dot axis right, dot axis up, dot axis back)
    dot row hit + viewCoord axis dst src = viewCoord axis dst world := by
  obtain ⟨fw, rx⟩ := surface_roundtrip A B sx ox x z hB hx hz
  have ry := (surface_roundtrip A B sy oy y z hB hy hz).2
  dsimp only
  rw [rx, ry, fw]
  simp only [viewCoord, relativeTo, rayPoint, dot]
  grind

/-- Rebase both the world point and the target eye by a common origin.
    The destination screen coordinate and reversed depth stay fixed. -/
theorem surface_rebase (p eye origin axis forward : Point) (A B s offset : Rat) :
    let localPoint := relativeTo p origin
    let localEye := relativeTo eye origin
    let project (e q : Point) :=
      let z := viewCoord forward e q
      (projectAxis s offset (viewCoord axis e q) z, cameraDepth A B z)
    project localEye localPoint = project eye p := by
  have shift (a : Point) :
      viewCoord a (relativeTo eye origin) (relativeTo p origin) = viewCoord a eye p := by
    simp only [viewCoord, relativeTo, dot]
    grind
  dsimp only
  rw [shift, shift]

/-- The sky uses homogeneous weight zero. Projecting a direction in the
    new camera includes the rotation but no translation from either eye. -/
theorem sky_direction (src dst ray axis forward : Point) (s offset : Rat) :
    let component (a : Point) := dot a ray + 0 * viewCoord a dst src
    projectAxis s offset (component axis) (component forward) =
      projectAxis s offset (dot axis ray) (dot forward ray) := by
  simp [Rat.add_zero]

/-- Market stone shader. In the lamp grid's frame, a reflected ray with
    positive local rise meets a higher lamp plane once, ahead of the eye. -/
theorem lamp_intercept (p ray up : Point) (height : Rat)
    (rise : 0 < dot ray up) (above : dot p up < height) :
    let t := (height - dot p up) / dot ray up
    0 < t ∧ ∀ u, dot (rayPoint p ray u) up = height ↔ u = t := by
  dsimp only
  constructor
  · rw [Rat.lt_div_iff rise, Rat.zero_mul]
    grind
  intro u
  have linear : dot (rayPoint p ray u) up = dot p up + u * dot ray up := by
    simp only [dot, rayPoint]
    grind
  rw [linear]
  have nz : dot ray up ≠ 0 := by grind
  constructor
  · intro hit
    have delta : height - dot p up = u * dot ray up := by grind
    rw [delta, Rat.mul_div_cancel nz]
  · intro hit
    rw [hit, Rat.div_mul_cancel nz]
    grind

/-- Target depths of fragments covering one pixel after clipping. Depth
    clears to zero. A strict greater test updates the depth to the maximum. -/
def retainedDepth : List Rat → Rat
  | [] => 0
  | d :: ds => max d (retainedDepth ds)

theorem retainedDepth_le (ds : List Rat) (bound : Rat) :
    retainedDepth ds ≤ bound ↔ 0 ≤ bound ∧ ∀ d ∈ ds, d ≤ bound := by
  induction ds with
  | nil => simp [retainedDepth]
  | cons d ds ih =>
    rw [retainedDepth]
    simp only [List.mem_cons]
    grind

/-- Keeping all old fragments and adding more cannot open a hole. -/
theorem retainedDepth_mono {xs ys : List Rat} (keep : xs ⊆ ys) :
    retainedDepth xs ≤ retainedDepth ys := by
  obtain ⟨clear, upper⟩ := (retainedDepth_le ys _).mp Rat.le_refl
  exact (retainedDepth_le xs _).mpr ⟨clear, fun _ h => upper _ (keep h)⟩

/-- The same depths in any order or multiplicity have the same result.
    A tie can still select a different colour. -/
theorem retainedDepth_same {xs ys : List Rat} (same : ∀ d, d ∈ xs ↔ d ∈ ys) :
    retainedDepth xs = retainedDepth ys :=
  Rat.le_antisymm (retainedDepth_mono fun ⦃d⦄ h => (same d).mp h)
    (retainedDepth_mono fun ⦃d⦄ h => (same d).mpr h)

/-- Drawing two groups together gives the same depth as merging their
    separately resolved depths. -/
theorem retainedDepth_merge (xs ys : List Rat) :
    retainedDepth (xs ++ ys) = max (retainedDepth xs) (retainedDepth ys) := by
  induction xs with
  | nil =>
    have := ((retainedDepth_le ys _).mp Rat.le_refl).1
    rw [List.nil_append, retainedDepth]
    grind
  | cons x xs ih =>
    rw [List.cons_append, retainedDepth, retainedDepth, ih]
    grind

theorem retainedDepth_repeat (xs : List Rat) :
    retainedDepth (xs ++ xs) = retainedDepth xs :=
  retainedDepth_same (by simp)

theorem retainedDepth_clear (xs : List Rat) :
    retainedDepth (0 :: xs) = retainedDepth xs := by
  have := ((retainedDepth_le xs _).mp Rat.le_refl).1
  rw [retainedDepth]
  grind

/-- A live actor passes the strict greater test exactly when it lies in
    front of every static hit at this pixel in the destination camera. -/
theorem retainedDepth_actor (A B z : Rat) (hits : List Rat) (hB : 0 < B) (hz : 0 < z)
    (visible : 0 < cameraDepth A B z) (ahead : ∀ w ∈ hits, 0 < w) :
    retainedDepth (hits.map (cameraDepth A B)) < cameraDepth A B z ↔ ∀ w ∈ hits, z < w := by
  induction hits with
  | nil => simp [retainedDepth, visible]
  | cons w ws ih =>
    have head := cameraDepth_order A B z w hB hz (ahead w List.mem_cons_self)
    have tail := ih (fun _ h => ahead _ (List.mem_cons_of_mem _ h))
    simp only [List.map_cons, retainedDepth, List.mem_cons]
    grind

/-- Three slots of 16-byte records plus 128 bytes of metadata per slot.
    Consecutive captures do not collide within a window of three. -/
theorem retained_ring (capture capacity : Nat) (limit : capacity ≤ 524288) :
    capture % 3 < 3 ∧ (∀ j, capture < j → j < capture + 3 → capture % 3 ≠ j % 3) ∧
    (∀ i < capacity, i * 16 + 16 ≤ capacity * 16) ∧
    3 * (capacity * 16 + 128) ≤ 25166208 := by
  refine ⟨by omega, ?_, ?_, by omega⟩ <;> intros <;> omega

/-! Row-major cache slots. A width × height draw visits each pixel once. -/
theorem surface_index (width height i : Nat) (hw : 0 < width) (hi : i < width * height) :
    i % width < width ∧ i / width < height ∧ width * (i / width) + i % width = i := by
  rw [Nat.mul_comm] at hi
  exact ⟨Nat.mod_lt i hw, (Nat.div_lt_iff_lt_mul hw).mpr hi,
    (Nat.add_comm _ _).trans (Nat.mod_add_div i width)⟩

theorem surface_pixel (width height x y : Nat) (hx : x < width) (hy : y < height) :
    let i := width * y + x
    i < width * height ∧ i % width = x ∧ i / width = y := by
  have hw : 0 < width := by omega
  have next := Nat.mul_le_mul_left width hy
  rw [Nat.mul_succ] at next
  refine ⟨Nat.lt_of_lt_of_le (Nat.add_lt_add_left hx _) next, ?_, ?_⟩
  · rw [Nat.mul_add_mod, Nat.mod_eq_of_lt hx]
  · rw [Nat.mul_add_div hw, Nat.div_eq_of_lt hx, Nat.add_zero]

def surfaceExtent (size stride : Nat) : Nat := (size + stride - 1) / stride

/-- Each index below the rounded-up grid extent selects an in-bounds texel,
    including the final partial row or column. -/
theorem surface_stride (size stride i : Nat) (hs : 0 < stride) :
    i < surfaceExtent size stride ↔ i * stride < size := by
  rw [surfaceExtent, Nat.lt_iff_add_one_le, Nat.le_div_iff_mul_le hs, Nat.succ_mul]
  omega

/-- NDC along the screen x axis. Negate for the downward raster y axis. -/
def pixelCenter (size i : Nat) : Rat := ((i + 1 / 2) / size - 1 / 2) * 2

theorem pixelCenter_inside (size i : Nat) (hi : i < size) :
    -1 < pixelCenter size i ∧ pixelCenter size i < 1 ∧
    (1 + pixelCenter size i) * size / 2 = (i : Rat) + 1 / 2 := by
  have hs := Rat.natCast_pos.mpr (show 0 < size by omega)
  have lower := Rat.natCast_nonneg (a := i)
  have upper := Rat.natCast_le_natCast.mpr (show i + 1 ≤ size from hi)
  rw [Rat.natCast_add] at upper
  have lo : 0 < ((i : Rat) + 1 / 2) / size := (Rat.lt_div_iff hs).mpr (by grind)
  have high : ((i : Rat) + 1 / 2) / size < 1 := (Rat.div_lt_iff hs).mpr (by grind)
  have cancel : ((i : Rat) + 1 / 2) / size * size = (i : Rat) + 1 / 2 :=
    Rat.div_mul_cancel (Rat.ne_of_gt hs)
  unfold pixelCenter
  grind

/-- With the source camera unchanged, the decoded sample returns to its original
    raster centre and depth. The viewport reverses the vertical axis. -/
theorem surface_center (width height stride i : Nat) (A B sx sy ox oy d guard : Rat)
    (hs : 0 < stride) (hi : i < surfaceExtent width stride * surfaceExtent height stride)
    (hB : 0 < B) (hx : sx ≠ 0) (hy : sy ≠ 0) (hd : A < d) (safe : guard ≤ d - A) :
    let col := i % surfaceExtent width stride * stride
    let row := i / surfaceExtent width stride * stride
    let z := B / max guard (d - A)
    let x := (pixelCenter width col - ox) / sx * z
    let y := (-pixelCenter height row - oy) / sy * z
    0 < z ∧ cameraDepth A B z = d ∧
    (1 + projectAxis sx ox x z) * width / 2 = (col : Rat) + 1 / 2 ∧
    (1 - projectAxis sy oy y z) * height / 2 = (row : Rat) + 1 / 2 := by
  have hw : 0 < surfaceExtent width stride := Nat.pos_of_mul_pos_right (Nat.zero_lt_of_lt hi)
  obtain ⟨cx, cy, _⟩ := surface_index _ _ _ hw hi
  intro col row z x y
  have hcol : col < width := (surface_stride _ _ _ hs).mp cx
  have hrow : row < height := (surface_stride _ _ _ hs).mp cy
  have h := surface_reproject A B sx ox (pixelCenter width col) d hB hx hd
  have v := surface_reproject A B sy oy (-pixelCenter height row) d hB hy hd
  have hz : z = cameraForward A B d := by
    unfold z cameraForward
    rw [show max guard (d - A) = d - A by grind]
  have axis (q o s : Rat) : (q - o) / s * z = recoverAxis s o q (cameraForward A B d) := by
    rw [hz]
    simp only [recoverAxis, Rat.div_def]
    grind
  dsimp only [x, y]
  rw [axis, axis, hz, h.2.2, v.2.2, Rat.sub_eq_add_neg, Rat.neg_neg]
  exact ⟨h.1, h.2.1, (pixelCenter_inside _ _ hcol).2.2, (pixelCenter_inside _ _ hrow).2.2⟩

/-- On a plane away from the eye, opposite pixel offsets change the
    ray-plane dot product u by opposite increments. The numerator of the
    contact test vanishes for three valid samples from the same plane. -/
theorem planar_contact (A B a b z u h c : Rat) (hc : c ≠ 0)
    (left : a * (u - h) = c) (right : b * (u + h) = c) (center : z * u = c) :
    cameraDepth A B a + cameraDepth A B b - 2 * cameraDepth A B z = 0 := by
  have ray (w v : Rat) (hit : w * v = c) : c * w⁻¹ = v := by
    have nonzero : w ≠ 0 := by
      intro zero
      rw [zero, Rat.zero_mul] at hit
      exact hc hit.symm
    have cancel := Rat.mul_inv_cancel w nonzero
    grind
  have lo := ray _ _ left
  have hi := ray _ _ right
  have mid := ray _ _ center
  have cancel := Rat.mul_inv_cancel c hc
  simp only [cameraDepth, Rat.div_def]
  grind

/-! Live splats at one destination pixel. Rank 1 is sky, 2 through
    2047 are foreground. The caller supplies the quantized ranks. -/
structure Splat (area : Nat) where
  rank : Nat
  source : Nat
  bounds : 1 ≤ rank ∧ rank ≤ 2047
  valid : source < area

def splatKey {area : Nat} (p : Splat area) : UInt32 :=
  (UInt32.ofNat p.rank <<< 21) ||| UInt32.ofNat p.source

/-- The packed 11 + 21 bits fit in a word and never encode the clear value. -/
theorem splatKey_range {area : Nat} (p : Splat area) (cap : area ≤ 2097152) :
    0 < splatKey p ∧ (splatKey p).toNat = p.rank * 2097152 + p.source := by
  have := p.bounds
  have := p.valid
  have fits : p.rank * 2097152 + p.source < 2^32 := by omega
  have exactKey : (splatKey p).toNat = p.rank * 2097152 + p.source := by
    have hr : p.rank < 2^32 := by omega
    have hi : p.source < 2^32 := by omega
    have shifted : p.rank <<< 21 < 2^32 := by
      rw [Nat.shiftLeft_eq]
      exact Nat.lt_of_le_of_lt (Nat.le_add_right _ _) fits
    rw [splatKey, UInt32.toNat_or, UInt32.toNat_shiftLeft, UInt32.toNat_ofNat_of_lt' hr,
        UInt32.toNat_ofNat_of_lt' hi]
    change ((p.rank <<< 21) % 2^32 ||| p.source) = _
    rw [Nat.mod_eq_of_lt shifted, ← Nat.shiftLeft_add_eq_or_of_lt (i := 21)
        (Nat.lt_of_lt_of_le p.valid cap), Nat.shiftLeft_eq]
  refine ⟨?_, exactKey⟩
  rw [UInt32.lt_iff_toNat_lt, exactKey]
  change 0 < p.rank * 2097152 + p.source
  omega

theorem splatKey_mask {area : Nat} (p : Splat area) (cap : area ≤ 2097152) :
    (splatKey p &&& 0x1fffff).toNat = p.source := by
  rw [UInt32.toNat_and, (splatKey_range p cap).2]
  change (p.rank * 2097152 + p.source) &&& (2^21 - 1) = p.source
  rw [Nat.and_two_pow_sub_one_eq_mod, Nat.mul_comm, Nat.mul_add_mod,
      Nat.mod_eq_of_lt (Nat.lt_of_lt_of_le p.valid cap)]

/-- Any higher rank wins. At equal rank the larger source index wins. -/
theorem splatKey_order {area : Nat} (p q : Splat area) (cap : area ≤ 2097152) :
    splatKey p < splatKey q ↔ p.rank < q.rank ∨ (p.rank = q.rank ∧ p.source < q.source) := by
  rw [UInt32.lt_iff_toNat_lt, (splatKey_range p cap).2, (splatKey_range q cap).2]
  have := p.valid
  have := q.valid
  omega

/-- Model atomicMax in any serialization of the writes after a clear. -/
def splatWinner {area : Nat} (writes : List (Splat area)) : UInt32 :=
  (writes.map splatKey).foldl max 0

theorem splatWinner_same {area : Nat} {xs ys : List (Splat area)} (perm : xs.Perm ys) :
    splatWinner xs = splatWinner ys := by
  have same := (perm.map splatKey).cons 0
  apply (List.max_eq_iff (l := 0 :: xs.map splatKey) (by simp)).mpr
  exact ⟨same.mem_iff.mpr (List.max_mem (by simp)),
    fun _ h => List.le_max_of_mem (same.mem_iff.mp h)⟩

theorem splatWinner_max {area : Nat} {writes : List (Splat area)} {p : Splat area}
    (hp : p ∈ writes) : splatKey p ≤ splatWinner writes :=
  List.le_max_of_mem (l := 0 :: writes.map splatKey)
    (List.mem_cons_of_mem _ (List.mem_map_of_mem hp))

theorem splatWinner_empty {area : Nat} (writes : List (Splat area)) (cap : area ≤ 2097152) :
    splatWinner writes = 0 ↔ writes = [] := by
  cases writes with
  | nil => simp [splatWinner]
  | cons p ps =>
    have lower : splatKey p ≤ splatWinner (p :: ps) := splatWinner_max List.mem_cons_self
    simp only [List.cons_ne_nil, iff_false]
    intro clear
    exact (Std.not_le_of_gt (splatKey_range p cap).1) (clear ▸ lower)

/-- Resolve only a nonempty pixel. The selected texel came from a writer
    and its row and column are in the source image. -/
theorem splatWinner_read (width height : Nat) (writes : List (Splat (width * height)))
    (cap : width * height ≤ 2097152) (hit : splatWinner writes ≠ 0) :
    let i := (splatWinner writes &&& 0x1fffff).toNat
    (∃ p ∈ writes, splatKey p = splatWinner writes ∧ p.source = i) ∧
    i < width * height ∧ i % width < width ∧ i / width < height ∧
    width * (i / width) + i % width = i := by
  have mem : splatWinner writes ∈ 0 :: writes.map splatKey :=
    List.max_mem (List.cons_ne_nil _ _)
  obtain ⟨p, hp, eq⟩ := List.mem_map.mp ((List.mem_cons.mp mem).resolve_left hit)
  dsimp only
  rw [← eq, splatKey_mask p cap]
  have hw : 0 < width := Nat.pos_of_mul_pos_right (Nat.zero_lt_of_lt p.valid)
  exact ⟨⟨p, hp, rfl, rfl⟩, p.valid, surface_index width height p.source hw p.valid⟩

def reversedDepth (w : Rat) : Rat := (18 / 1000) / w

/-- For hits ahead of the camera, the greater depth wins exactly when
    its forward distance is smaller. -/
theorem reversedDepth_order (a b : Rat) (ha : 0 < a) (hb : 0 < b) :
    reversedDepth b < reversedDepth a ↔ a < b := by
  simpa only [cameraDepth, Rat.zero_add, reversedDepth] using
    cameraDepth_order 0 (18 / 1000) a b (by grind) ha hb

/-- The sampled sweep reduces *all* actors before testing a movement.
    With a positive inside margin in micrometres and allowance for rounding,
    a newly approached detail cannot trap an eye escaping a deeper contact.
    Here a and b can each be the minimum of a whole subtree. -/
theorem actor_escape (a b nextA nextB : Int)
    (ha : min a b ≤ nextA + 10) (hb : min a b ≤ nextB + 10) :
    ¬ (min nextA nextB + 10 < min 55000 (min a b)) := by omega

/-- Once inside the clearance, a sample deeper than the previous union
    minimum (including the allowance) must stop the move. -/
theorem actor_stop (before sample other : Int)
    (inside : sample + 10 < 55000) (deeper : sample + 10 < before) :
    min sample other + 10 < min 55000 before := by omega

/-! Canary Wharf. Reflect the eye across the water at y = h and flip
    only the vertical component of each camera direction. -/
def mirrorPoint (h : Rat) (p : Point) : Point := (p.1, 2 * h - p.2.1, p.2.2)

def mirrorDir (d : Point) : Point := (d.1, -d.2.1, d.2.2)

theorem mirrorPoint_involution (h : Rat) (p : Point) : mirrorPoint h (mirrorPoint h p) = p := by
  simp [mirrorPoint]
  grind

theorem mirrorDir_involution (d : Point) : mirrorDir (mirrorDir d) = d := by
  simp [mirrorDir, Rat.neg_neg]

/-- Reflection commutes with evaluating the ray, including points beyond the water. -/
theorem mirror_ray (h : Rat) (eye dir : Point) (t : Rat) :
    rayPoint (mirrorPoint h eye) (mirrorDir dir) t = mirrorPoint h (rayPoint eye dir t) := by
  simp only [mirrorPoint, mirrorDir, rayPoint, Prod.mk.injEq]
  grind

/-- Both cameras get the same parameter and the same world point on the plane.
    A forward hit additionally requires t > 0. -/
theorem mirror_intercept (h : Rat) (eye dir : Point) (slope : dir.2.1 ≠ 0) :
    let t := (h - eye.2.1) / dir.2.1
    (h - (mirrorPoint h eye).2.1) / (mirrorDir dir).2.1 = t ∧
    (rayPoint eye dir t).2.1 = h ∧
    rayPoint (mirrorPoint h eye) (mirrorDir dir) t = rayPoint eye dir t := by
  intro t
  have hit : t * dir.2.1 = h - eye.2.1 := Rat.div_mul_cancel slope
  rw [mirror_ray]
  simp only [mirrorPoint, mirrorDir, rayPoint, Prod.mk.injEq]
  have num : h - (2 * h - eye.2.1) = t * -dir.2.1 := by grind
  rw [num, Rat.mul_div_cancel (by grind)]
  grind

/-- Clip W stays the same when the object, eye and forward axis all reflect. -/
theorem mirror_forward (h : Rat) (eye p forward : Point) :
    let e := mirrorPoint h eye
    let q := mirrorPoint h p
    dot (q.1 - e.1, q.2.1 - e.2.1, q.2.2 - e.2.2) (mirrorDir forward) =
      dot (p.1 - eye.1, p.2.1 - eye.2.1, p.2.2 - eye.2.2) forward := by
  simp only [mirrorPoint, mirrorDir, dot]
  grind

theorem tide_range (mean amplitude wave : Rat)
    (amp : 0 ≤ amplitude) (unit : -1 ≤ wave ∧ wave ≤ 1) :
    mean - amplitude ≤ mean + amplitude * wave ∧ mean + amplitude * wave ≤ mean + amplitude := by
  have lo := Rat.mul_le_mul_of_nonneg_left unit.1 amp
  have hi := Rat.mul_le_mul_of_nonneg_left unit.2 amp
  grind

/-! Arm of the first orchard (src/engine/orchard.js in commit e710979a; removed later). Exact decimal parameters in SI units.
    The inputs m and c represent the palm load and the cosine of elbow flexion. -/
def armCoupling (m : Rat) : Rat :=
  2785 / 10000 * (154 / 100 * (151 / 1000) + m * (364 / 1000))

def armDet (m c : Rat) : Rat :=
  let A : Rat := 2785 / 10000
  let B : Rat := 364 / 1000
  let ca : Rat := 126 / 1000
  let cb : Rat := 151 / 1000
  let I := 18 / 1000 + 154 / 100 * cb * cb + m * B * B
  let H := armCoupling m
  let J := 21 / 1000 + 202 / 100 * ca * ca + (154 / 100 + m) * A * A + I + 2 * H * c
  let K := I + H * c
  I * J - K * K

/-- A straight elbow minimizes the determinant. The lower bound covers
    the empty hand, a 165 g apple and any other nonnegative load. -/
theorem armDet_bound (m c : Rat) (load : 0 ≤ m) (cosine : -1 ≤ c ∧ c ≤ 1) :
    49 / 10000 < armDet m c := by
  have flat : 49 / 10000 < armDet m 1 := by
    unfold armDet armCoupling
    grind
  have h : 0 ≤ armCoupling m := by
    unfold armCoupling
    grind
  have slack := Rat.mul_nonneg (Rat.mul_nonneg h h)
    (Rat.mul_nonneg (show 0 ≤ 1 - c by grind) (show 0 ≤ 1 + c by grind))
  unfold armDet at *
  grind

/-- Both angle corrections preserve the sign of the nominal tendon radius.
    Use the elbow sine for the first expression and the joint cosine for the second. -/
theorem armRadius_positive (r t : Rat) (radius : 0 < r) (unit : -1 ≤ t ∧ t ≤ 1) :
    0 < r * (72 / 100 + 28 / 100 * t) ∧ 0 < r * (94 / 100 + 6 / 100 * t) :=
  ⟨Rat.mul_pos radius (by grind), Rat.mul_pos radius (by grind)⟩

def armTorque (rf re flex ext : Rat) : Rat := rf * flex - re * ext

/-- Flexor and extensor tension increments have opposite effects on joint
    torque before gravity, Coriolis and damping terms. -/
theorem armTorque_signed (rf re flex ext inc : Rat)
    (hf : 0 < rf) (he : 0 < re) (increase : 0 < inc) :
    armTorque rf re flex (ext + inc) < armTorque rf re flex ext ∧
    armTorque rf re flex ext < armTorque rf re (flex + inc) ext := by
  have f := Rat.mul_pos hf increase
  have e := Rat.mul_pos he increase
  unfold armTorque
  grind

/-! Ana's orchard. Pitch acts in the xy plane and yaw in the xz plane. -/
def neckRotate (c s x y : Rat) : Rat × Rat := (c * x - s * y, s * x + c * y)

def worldToHead (pivot lift cy sy cp sp : Rat) (p : Point) : Point :=
  let xz := neckRotate cy (-sy) p.1 p.2.2
  let xy := neckRotate cp (-sp) xz.1 (p.2.1 - (pivot + lift))
  (xy.1, xy.2 + pivot, xz.2)

def headToWorld (pivot lift cy sy cp sp : Rat) (p : Point) : Point :=
  let xy := neckRotate cp sp p.1 (p.2.1 - pivot)
  let xz := neckRotate cy sy xy.1 p.2.2
  (xz.1, xy.2 + (pivot + lift), xz.2)

/-- Each eye uses the same target in head coordinates. Applying the mesh
    pose to that target recovers its original world position. -/
theorem gaze_roundtrip (pivot lift cy sy cp sp : Rat) (target : Point)
    (yaw : cy * cy + sy * sy = 1) (pitch : cp * cp + sp * sp = 1) :
    headToWorld pivot lift cy sy cp sp (worldToHead pivot lift cy sy cp sp target) = target := by
  obtain ⟨x, y, z⟩ := target
  simp only [headToWorld, worldToHead, neckRotate, Prod.mk.injEq]
  grind

/-! The same expression trees feed both printers. -/
def gapExpr : Js.E :=
  .min (.min (.var "ground") (.var "ice")) (.min (.var "pebble") (.var "prop"))

def travelExpr : Js.E :=
  let spare := Js.E.sub (.var "gap") (.div (.lit 6) (.lit 100))
  .min (.max (.lit 0) (.var "request")) (.mul (.max (.lit 0) spare) (.div (.lit 1) (.lit 2)))

def coverExpr : Js.E :=
  .max (.lit 0) (.min (.lit 1) (.sub (.lit 1) (.div (.var "offset") (.var "width"))))

def excludesExpr : Js.B :=
  let s := Js.E.var "sampleValue"
  .gt (.max s (.neg s)) (.add (.mul (.var "lip") (.var "radius")) (.var "errorBound"))

theorem gap_eval (ρ : String → Rat) :
    gapExpr.eval ρ = solidGap (ρ "ground") (ρ "ice") (ρ "pebble") (ρ "prop") := by
  simp [gapExpr, Js.E.eval, solidGap]

theorem travel_eval (ρ : String → Rat) :
    travelExpr.eval ρ = travelLimit (ρ "gap") (ρ "request") := by
  simp [travelExpr, Js.E.eval, travelLimit]

theorem cover_eval (ρ : String → Rat) :
    coverExpr.eval ρ = cover (ρ "width") (ρ "offset") := by
  simp [coverExpr, Js.E.eval, cover]

theorem excludes_eval (ρ : String → Rat) :
    excludesExpr.eval ρ ↔ excludes (ρ "sampleValue") (ρ "lip") (ρ "radius") (ρ "errorBound") := by
  simp [excludesExpr, Js.B.eval, Js.E.eval, excludes, March.absQ]

private def wgsl : Js.E → String
  | .lit n => "(" ++ toString n ++ ".0)"
  | .var name => name
  | .add a b => "(" ++ wgsl a ++ " + " ++ wgsl b ++ ")"
  | .sub a b => "(" ++ wgsl a ++ " - " ++ wgsl b ++ ")"
  | .mul a b => "(" ++ wgsl a ++ " * " ++ wgsl b ++ ")"
  | .div a b => "(" ++ wgsl a ++ " / " ++ wgsl b ++ ")"
  | .neg a => "(-" ++ wgsl a ++ ")"
  | .max a b => "max(" ++ wgsl a ++ ", " ++ wgsl b ++ ")"
  | .min a b => "min(" ++ wgsl a ++ ", " ++ wgsl b ++ ")"

private def wgslTest : Js.B → String
  | .gt a b => wgsl a ++ " > " ++ wgsl b
  | .or x y => "(" ++ wgslTest x ++ " || " ++ wgslTest y ++ ")"

private structure Kernel where
  name : String
  params : List String
  body : Sum Js.E Js.B

private def kernels : List Kernel := [
  ⟨"solidGap", ["ground", "ice", "pebble", "prop"], .inl gapExpr⟩,
  ⟨"travelLimit", ["gap", "request"], .inl travelExpr⟩,
  ⟨"cover", ["width", "offset"], .inl coverExpr⟩,
  ⟨"excludes", ["sampleValue", "lip", "radius", "errorBound"], .inr excludesExpr⟩
]

private def Kernel.shader (k : Kernel) : String :=
  let args := ", ".intercalate (k.params.map (· ++ ": f32"))
  let (ty, rhs) := match k.body with
    | .inl expr => ("f32", wgsl expr)
    | .inr test => ("bool", wgslTest test)
  "fn " ++ k.name ++ "(" ++ args ++ ") -> " ++ ty ++ " {\n  return " ++ rhs ++ ";\n}\n"

def javascript : String :=
  "// Generated by lean/Planet.lean. Run npm run generate:lean to update.\n" ++
  "// travelLimit needs a lower bound on clearance in metres. cover needs width > 0.\n" ++
  "// excludes needs a Lipschitz bound, a covering radius and a sample error bound.\n" ++
  String.join (kernels.map fun k => Js.fn k.name k.params (Sum.elim Js.E.js Js.B.js k.body)) ++
  "\nexport const planetWGSL = `\n" ++ String.join (kernels.map Kernel.shader) ++ "`\n"

end Planet
