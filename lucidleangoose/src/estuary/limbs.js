// Rest landmarks measured on the settled Lucid surfaces, Y up, +Z forward.
// Each leg ends at a wrist or hock. The entire foot below it (including the
// gull's forward-projecting web) can then keep its own touchdown transform.
const mirror=chain=>chain.map(([x,y,z])=>[-x,y,z])
const fore=[[.07652,.42438,.24227],[.07652,.27969,.16828],[.07652,.10380,.22290]]
const hind=[[.07294,.44140,-.33649],[.07294,.27457,-.25223],[.07294,.15388,-.42614]]
const leg=[[.03,.138,-.049],[.03,.09364,-.067],[.03,.01064,-.043]]
export const chains=[
  [fore,mirror(fore),hind,mirror(hind)],
  [
    [[.066,.337,.182],[.068,.21264,.13153],[.059,.07747,.205]],
    [[-.066,.337,.182],[-.068,.21922,.11574],[-.059,.07633,.173]],
    [[.068,.340,-.186],[.076,.24094,-.07860],[.062,.13177,-.24608]],
    [[-.068,.340,-.186],[-.076,.22452,-.0963],[-.062,.13289,-.27392]]
  ],
  [null,null,leg,mirror(leg)]
]
