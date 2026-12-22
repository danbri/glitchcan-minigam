import Lean
import Field
import FieldGeometry
import SurfaceVisibility
import Bake
import Pyramid
import Tiles
import Governor
import TitanFlight

/-! Run after lake build Render. Fail on an unapproved dependency, including
    sorryAx. Inspect imported modules directly so private support theorems
    and new declarations are included without maintaining a theorem list.
    Axioms.lean remains a human-readable report for named results. -/
open Lean in
run_cmd do
  let env ← getEnv
  let allowed := [`propext, `Classical.choice, `Quot.sound]
  let mut checked := 0
  for m in [`AirExit, `March, `Js, `Field, `FieldGeometry, `Bake, `Pyramid, `Tiles, `Governor,
            `SurfaceVisibility, `TitanFlight] do
    let some i := env.getModuleIdx? m | throwError "missing renderer module {m}"
    for info in env.header.moduleData[i.toNat]!.constants do
      if info.isTheorem || (match info with | .axiomInfo _ => true | _ => false) then
        let axioms ← collectAxioms info.name
        for ax in axioms do
          unless allowed.contains ax do
            throwError "{info.name} depends on {ax}"
        checked := checked + 1
  if checked == 0 then throwError "empty renderer axiom check"
  logInfo m!"Renderer axiom check passed for {checked} declarations."
