import Field
import FieldGeometry
import Bake
import Pyramid
import Tiles
import Governor
import TitanFlight

def emit (check : Bool) (path output : String) : IO Unit := do
  if check then
    unless (← IO.FS.readFile path) == output do
      throw <| IO.userError s!"{path} is stale. Run npm run generate:lean"
  else
    IO.FS.writeFile path output
  IO.println s!"{path} OK"

def main (args : List String) : IO Unit := do
  let check := args == ["--check"]
  unless check || args.isEmpty do throw <| IO.userError "Expected --check or no arguments"
  emit check "../src/expedition/pyramid-plan.js" Pyramid.javascript
  emit check "../src/engine/field-plan.js" Field.javascript
  emit check "../src/engine/field-geometry-plan.js" FieldGeometry.javascript
  emit check "../scripts/sdf-cell-plan.js" FieldGeometry.experiment
  emit check "../src/engine/bake-plan.js" Bake.javascript
  emit check "../src/engine/tile-plan.js" Tiles.javascript
  emit check "../tests/tile-vectors.js" Tiles.vectors
  emit check "../docs/studies/titan-flight/plan.js" TitanFlight.javascript
