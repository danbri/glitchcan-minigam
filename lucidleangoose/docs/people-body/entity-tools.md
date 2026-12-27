# Entities: one way in, and the tools for them

The owner wants one system for all entities. A person selects an entity in a world and opens its anatomy, its layers and
its node tree. The new screens for Ana (`#ana`) must use the same way in. An agent must be able to do all of this, and to
get a picture, through WebMCP.

An entity is a character that a person can point at: Squibb, a fox, a gull, Crumble, Bramble, a Parkie, a slow loris, the
nearest person of a crowd, Ana.

## Before (24 December 2026)

Read from the code, and measured with a headless run (WebGPU in software, 640 x 480) on `#dragon`, `#fox`, `#gull`,
`#crumble`, `#sparring` and `#ana`. The page registered 43 tools in each world.

| Entity | Select | Open anatomy | Layers on and off | Tree: read and set | Undo | Expression, pose, action | Camera to it | Render |
|---|---|---|---|---|---|---|---|---|
| Squibb (`#dragon`) | missing | missing: no provider, the button is hidden | missing | works, 9,255 values | tree only | `lure`, `look` | works | text only |
| Red fox, herring gull | missing | missing: no provider, the button is hidden | missing | works, 1,729 and 1,897 values | tree only | cues `rustle`, `swoop` | works | text only |
| Crumble | missing | works, but no tool can open the panel | with the text form of `set_compositor` only | works, 4,908 values | tree only | cue `stomp` | works | text only |
| Rival foxes (`#sparring`) | buttons only, no tool | works, but no tool can open the panel | with the text form of `set_compositor` only | works for the fox that is selected, 2,400 values | tree only | cues `spar`, `grapple` | works | text only |
| Ana (`#ana`) | missing: `list_characters` was empty | works from the bone button; a long press on her gave no Anatomy button | works, no undo | missing until a person opened an editor by hand | missing | missing: task, clothes and expressions had no tool | missing: "Unknown place" | text only |

"Text only": `capture_view` gave a JPEG of the main view as a data URL inside JSON text. It had no width, no PNG, no
entity, no look, and no image content.

## After

One registry, [`src/entities.js`](../../src/entities.js), joins the steering, the anatomy, the tree owner and the own
abilities of each character of the open world. The Anatomy sheet, the long-press card and all tools below ask it. The sheet
has the row **Layers** (a person), **Nodes**, **Values** for each character. Ana gives her abilities in
[`src/engine/ana/entity.js`](../../src/engine/ana/entity.js); the tools have no name of their own for her.

| Entity | Select | Open anatomy | Layers on and off | Tree: read and set | Undo | Expression, pose, action | Camera to it | Render |
|---|---|---|---|---|---|---|---|---|
| Squibb, red fox, herring gull | works | works; the sheet says that no bones or muscles are made | works: the parts of the field, on or off | works | tree and layers | as before | works | works |
| Crumble | works | works | works: layers and parts | works | tree and layers | as before | works, also to a bone | works |
| Rival foxes | works, the tree follows the selection | works | works: layers and parts | works for each fox after `select_character` | tree and layers | as before | works, also to a bone | works |
| Ana | works | works, also with a long press | works: amount, cut, push, blur, glow, grade | works: the tree is made at the first use | tree and layers | task, place, clothes, expression mix, short expression, action, settings | works, also to a part | works |

Checked on the built app with `scripts/entity-tools-browser.mjs` (WebGPU in software, 640 x 480) on `#dragon`, `#fox`, `#gull`,
`#crumble`, `#sparring` and `#ana`: list, a selection with and without the grant, the sheet, anatomy, one tree value with
conflict, undo and redo, one layer or part with undo and redo, steering, camera, and pictures. All steps pass. Not opened in
that check: the node editor through `select_character`, `place` for Ana, the slow loris, Parkie and Bramble. A real GPU was
not used, so the time of a picture on a phone or a desktop is not known.

### Tools

"Grant" means: a change of what the person sees needs `move_view` (`?agentview=1`, or
`lucidGoose.cameras.grant('browser-agent')`). Without it an agent gets the error `not-granted`.

| Tool | Does | Grant | Example |
|---|---|---|---|
| `list_characters` | ids, names, what each has, the selection; with `id` all details | no | `{"id": "ana"}` |
| `select_character` (new) | selects; `open`: `anatomy`, `layers`, `nodes`, `values`, `close`; `follow` | yes | `{"id": "silverFox", "open": "anatomy"}` |
| `get_anatomy` | bones, joints, muscles and more; search and pages | no | `{"character": "crumble", "search": "femur", "limit": 5}` |
| `get_person_layers` | layers and field parts of any character; search and pages | no | `{"person": "fox", "search": "tail"}` |
| `set_person_layer` | one layer or part; `revision` | yes | `{"person": "ana", "layer": "hair", "operation": "grade", "values": {"bright": 1.4}, "revision": 3}` |
| `get_compositor`, `set_compositor` | the look; `undo` and `redo` of looks, layers and parts | set: yes | `{"undo": true}` |
| `lucid_get_model`, `lucid_list_slots`, `lucid_get_slot` | the tree of the selected character | no | `{"search": "nose", "limit": 20}` |
| `lucid_set_slot`, `lucid_patch_slots`, `lucid_undo`, `lucid_redo` | changes with the current `revision`, else 409 | no, as before | `{"path": "/scene/params/wings/value", "value": 1.25, "revision": 0}` |
| `steer_character` | cue, look, speech; for Ana also task, place, wear, expressions, expression, settings | only for a change of place | `{"id": "ana", "expressions": {"Smile": 0.6, "Worried brows": 0.3}, "expression": "Wink"}` |
| `go_to` | camera to a character or its `part` | only for the view of the person | `{"place": "ana", "part": "face"}` |
| `capture_view` | a picture of the view, a camera, a character or a part | no: the view stays | `{"character": "squibb", "turn_deg": 90, "width": 960, "format": "png"}` |

A picture is WebMCP image content (`{type: "image", data, mimeType}`). A side is at most 2,048 px and the drawing at most
2.5 million pixels (1 million on small devices); a larger request is made smaller in the same shape and says `limited`. A strip
with the credits is below the drawing. `data_url: true` gives the data URL in the JSON too.

### The rule about underwear

In a shipped app (`SHIPPED=1`) the garment covers skin and fat. The rule is in `resolveFigure()`, which draws every
picture, so a layer, a graph, a saved look, undo and `capture_view` all obey it. `set_person_layer` also refuses with a clear
error. `tests/entity-tools.test.js` does this in a process with `SHIPPED=1`.

### Limits

- `capture_view` without arguments gives the main view at the resolution of the page. With a width, a camera or a
  character it makes a new drawing with all fields at full resolution.
- In a narrow picture the credit strip can be as high as the picture.
- `look` in `capture_view` cannot change the layers of a person. Use `set_person_layer` first.
- An object can stand between the camera and the character. Use `turn_deg`, `zoom` or a `part`.
- A picture of a character needs WebGPU, and does not work in a headset session.
- The slow loris has a tree that can be read, not changed.
- While the node editor is open, the tree tools refuse changes. Close it with `select_character` and `open: "close"`.
- Other people of a crowd are not in the list, only the nearest one, as before.
