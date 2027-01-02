# MCP server for Ana in Node

The page has WebMCP tools for one body in the browser. This server gives an agent the same kind of experiment without a browser, on up to 24 bodies, with the same engine and network code.
Entry: `ana` in `.mcp.json`. By hand: `node scripts/ana-mcp.mjs` (JSON-RPC on stdin and stdout). Node 24 and Dawn: `npm i --no-save webgpu` in `lucidleangoose`, or set `DAWN`.

| Tool | Use |
|---|---|
| `ana_versions` | Controllers on the live page, and recipes of the repository |
| `ana_run` | 1 to 24 bodies, up to 10 s, with push, wind, request, small body changes and temporary weight edits |
| `ana_read` | Motion, muscles (command and activation) or sensors of one body over time |
| `ana_network` | Strongest connections into a muscle or central cell |
| `ana_score`, `ana_job` | Graded balance score on practice trials, in the background |

Order for an experiment: `ana_versions`, `ana_run` without a change, `ana_run` with one change and the same bodies, `ana_read`. Two calls of 4 s with 4 bodies took 10 s each on Mesa with 4 cores.
Calls are not queued behind each other, so wait for the answer with the run id before you read the run.
No tool writes a file, sets a joint, pose or force, or changes the live page. A good edit goes into a gain of `ana-feedback-lateral.mjs`, then a search, then the promotion rule.

## Limits proved in Lean (`lean/AnaTools.lean`)
`npm run generate:lean` writes the constants and test vectors that the JavaScript uses, and `npm run verify:lean` fails when they differ.

| Theorem | Meaning |
|---|---|
| `one_run_fits`, `store_bounded`, `new_run_kept`, `only_oldest_go` | The largest run fits the store; the store stays bounded; the new run stays; only the oldest runs go |
| `push_inside` | A push is inside its trial |
| `final_tests_closed` | No seed that a tool accepts gives a reserved final-test body |
| `inside`, `distinct`, `only_this_weight` | An edit stays in the weight array, two edits have two addresses, and no other weight changes |
| `edit_stays_muscular` | After any edit the output is still an activation from 0 to 1 |
| `margin_inside`, `margin_is_distance` | A positive margin means inside the standing area, and it is a distance |
| `weights_complete`, `points_range`, `upright_pays` | The score is from 0 to 100, and more upright time always gives more points |

**Not proved:** that JavaScript runs the same formulas for all inputs (test vectors only), rounding of f32, the contact physics, and that the score measures good movement.
