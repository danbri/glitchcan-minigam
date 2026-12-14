import Std

/-!
A small expression language for the JavaScript that `renderPlans` writes.
`eval` gives each expression its exact (rational) meaning and `js` prints it.
A generated function is the printed form of a term, and a theorem states that
the term's meaning is the Lean definition that the proofs are about. So the
JavaScript and the proved definition cannot drift apart. The printer is
trusted: it puts every operation in parentheses and maps `max`/`min` to
`Math.max`/`Math.min`. Floating point evaluation is not modelled.
-/
namespace Js

inductive E where
  | lit (n : Int)
  | var (name : String)
  | add (a b : E)
  | sub (a b : E)
  | mul (a b : E)
  | div (a b : E)
  | neg (a : E)
  | max (a b : E)
  | min (a b : E)

def E.eval (ρ : String → Rat) : E → Rat
  | lit n => n
  | var s => ρ s
  | add a b => a.eval ρ + b.eval ρ
  | sub a b => a.eval ρ - b.eval ρ
  | mul a b => a.eval ρ * b.eval ρ
  | div a b => a.eval ρ / b.eval ρ
  | neg a => -a.eval ρ
  | max a b => Max.max (a.eval ρ) (b.eval ρ)
  | min a b => Min.min (a.eval ρ) (b.eval ρ)

def E.js : E → String
  | lit n => if n < 0 then "(" ++ toString n ++ ")" else toString n
  | var s => s
  | add a b => "(" ++ a.js ++ " + " ++ b.js ++ ")"
  | sub a b => "(" ++ a.js ++ " - " ++ b.js ++ ")"
  | mul a b => "(" ++ a.js ++ " * " ++ b.js ++ ")"
  | div a b => "(" ++ a.js ++ " / " ++ b.js ++ ")"
  | neg a => "(-" ++ a.js ++ ")"
  | max a b => "Math.max(" ++ a.js ++ ", " ++ b.js ++ ")"
  | min a b => "Math.min(" ++ a.js ++ ", " ++ b.js ++ ")"

/-- Boolean tests over expressions. -/
inductive B where
  | gt (a b : E)
  | or (x y : B)

def B.eval (ρ : String → Rat) : B → Prop
  | gt a b => b.eval ρ < a.eval ρ
  | or x y => x.eval ρ ∨ y.eval ρ

def B.js : B → String
  | gt a b => a.js ++ " > " ++ b.js
  | or x y => x.js ++ " ||\n    " ++ y.js

/-- Print a statement-free function `export function name(params) { return body }`. -/
def fn (name : String) (params : List String) (body : String) : String :=
  "export function " ++ name ++ "(" ++ ", ".intercalate params ++ ") {\n  return " ++ body ++ "\n}\n"

end Js
