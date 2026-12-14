# Live model editing

[Open Squibb in Live edit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?live) or choose **Settings → Live edit**. Under **Slots**, search for `hornLength`, change **Horn Length** from `1` to `1.2` and tap the check mark. Both great horns grow because they share one parameter. Use **Undo** or **Redo** to compare the silhouettes.

The panel, JavaScript API and WebMCP tools share the active model in **one browser tab**. To keep an edit, download the **S-expression** before switching models or reloading. Restore a `.sexpr` file via **Scene layers → Open local file**. Sharing the site URL opens a separate session. Edits stay local to the session and leave the published site unchanged.

## Drag numbers in the model

[Open the gull’s S-expression](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#gull?sexpr). Choose **Jump to… → Parameters → wingSpan**. Touch the amber number after `:value` and drag up to increase or down to decrease. Keep going outside the field. The floating readout tracks the candidate value and the gull previews it. Release to save a single edit, or press Escape on a keyboard to cancel. Tap a number to select its exact XPath under **Slots**, where you can type a value and tap the check mark.

Use **Jump to…** for sections, parameters, definitions, channels and individual instances. Underlined references lead back to their definitions. The Back arrow beside the menu restores your reading position. Search highlights a match without changing the exported source. To scroll, start on a space or a word. Format versions are fixed. A live animation or physics driver can still override an authored default.

A drag owns a temporary preview. Until you release, API readers see the last committed revision and competing writes receive `423`. Undo and Redo each move by one completed edit. The Nodes editor has its own draft and history. Choose **Apply** there before continuing in Live edit.

## One template, six animals

[Open Chunky Parametric](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/csg/chunky-parametric?sexpr). The original Lucid scene has one `quadruped` definition and six `ref` calls. Try these edits and undo each to compare.

1. Jump to **Parameters → legLength**. Drag the value. The common front and back leg expressions multiply each animal’s own leg height by this parameter.
2. Jump to **Instances → DOG/WOLF · quadruped**. Drag the middle number in `:bodyRadii [0.5 0.45 0.9]`. Only the dog changes.
3. Tap the underlined `"quadruped"` to inspect the shared construction. Back returns to the dog.

In Slots use `//*[type="ref"][id="quadruped"]/params/bodyRadii/item[2]` to list the six separate heights. The dog alone is `/scene/root/children/item[3]/child/params/bodyRadii/item[2]`. These paths address the authored calls. The source definition stays shared.

## Address a scalar

In `(params (hornLength :value 1 :min 0.6 :max 1.42))`, the number after `:value` has the path `/scene/params/hornLength/value`. Paths follow the parsed, authored graph. A shared definition appears once under `/scene/defs`. Each reference has its own call site. Reordering children can change their paths.

**Slots** accepts text or an XPath subset starting with `/`. Each result gives a canonical `path`, a JSON `pointer` for the node editor, a `type` and a `value`. Copy the **path** for edits.

| Query | Scalar results |
| --- | --- |
| `/scene/params/*/value` | Named scalar parameters |
| `/scene/params/eyeColor/value/item[2]` | Green component of Squibb’s eye colour |
| `//translate/item[2]` | Second component of each literal translation vector |
| `//*[type='ref'][id='GreatHorn']/id` | Calls to the GreatHorn template |
| `/scene/params/field[@name='long name']/value` | Parameter whose name contains a space |

Use `*` for one level, `//` for descendants and `item[n]` for **one-based** array positions. Equality predicates compare direct scalar children or a field name. Only scalar leaves are returned. Values keep their type, including finite numbers, strings, booleans and `null` (Lucid `nil`). Respect parameter bounds. A `driven` value is an authored default that live sensors, animation or physics can override.

## Try JavaScript

Run this in the browser console on Squibb’s page. Calls return promises. The REST-style routes run inside the page.

```js
const api = window.lucidGoose.api
const model = await api.request('GET', '/model')
console.log(model.id, model.editable, model.blocked, model.revision)
const horns = await api.select('/scene/params/*/value', { search: 'horn' })
console.table(horns.slots)

const horn = await api.get('/scene/params/hornLength/value')
const longer = await api.put(horn.path, 1.2, horn.revision)
const adjusted = await api.patch([
  { path: '/scene/params/hornSplay/value', value: 12 },
  { path: '/scene/params/crestHeight/value', value: 1.15 },
], longer.revision)
console.log(adjusted.revision)
```

Every write, including opening a model and undoing an edit, requires the current `revision`. Reuse the previous result’s revision. On a **409** conflict, read the model and affected slots again before deciding what to change. A **423** means the scene is loading or a dialog is open. Apply or discard drafts in Nodes or Scene source first. The API sees the applied model. Changes outside Live edit and model switches reset live history.

## WebMCP tools

**WebMCP ready** means the browser registered the tools. ChatGPT or Claude still needs a compatible client connected to this tab. For local clients such as Claude Desktop or Codex, see [desktop MCP setup](MCP-LOCAL.md). Only connect a client you trust with the visible model, including imported data.

| WebMCP tool | `api.request(method, route, body)` | Arguments besides revision on writes |
| --- | --- | --- |
| `lucid_get_model` | `GET /model` | None |
| `lucid_list_models` | `GET /models` | None |
| `lucid_open_model` | `POST /models/open` | Built-in `id` |
| `lucid_list_slots` | `GET /slots` | Optional `xpath`, `search`, `offset`, `limit` |
| `lucid_get_slot` | `GET /slot` | Exact `path` |
| `lucid_set_slot` | `PUT /slot` | Exact `path`, `value` |
| `lucid_patch_slots` | `PATCH /slots` | `changes` array of 1–512 unique path/value pairs, applied together |
| `lucid_get_source` | `GET /source` | Optional `offset`, `limit` |
| `lucid_set_source` | `PUT /source` | Complete `source` S-expression with the same `meridianWorld` and `fieldVersion` |
| `lucid_undo` | `POST /undo` | None |
| `lucid_redo` | `POST /redo` | None |

For slots and source, pass `next` as the next zero-based `offset` until it is `null`. Check that each page has the same revision. Read the full source before replacing it. For scalar edits, use the exact paths from `lucid_list_slots`.
