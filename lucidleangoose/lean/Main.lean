import Planet
import TitanFlight
import Field
import Bake
import Pyramid
import Tiles
import Governor
import Gallop
import Pace
import Film
import AnaTools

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
  emit check "../src/engine/planet-plan.js" Planet.javascript
  emit check "../src/engine/bake-plan.js" Bake.javascript
  emit check "../src/engine/pace-plan.js" Pace.javascript
  emit check "../src/engine/film-plan.js" Film.javascript
  emit check "../src/engine/tile-plan.js" Tiles.javascript
  emit check "../src/engine/characters/gallop-plan.js" Gallop.javascript
  emit check "../tests/tile-vectors.js" Tiles.vectors
  emit check "../docs/studies/titan-flight/plan.js" TitanFlight.javascript
  emit check "../src/holosuite/tool-limits.js" AnaTools.javascript
  emit check "../tests/ana-tool-vectors.js" AnaTools.vectors
