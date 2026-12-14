# Lucid node editor

Choose **Nodes** in the viewer. The editor opens the current Lucid document, including its parameter values. Worlds without an editable Lucid field open the Ring world starter. In [Cinder Rift](DRAGON.md), the editor controls Squibb’s reactions and previews the lure. The world supplies live values for `senseHeat` and `senseImpact` during play.

Append `#nodes` to the viewer URL to start with Ring world, `#lucid/anim/pulsing-sphere?nodes` to inspect an animated radius, or `#dragon?nodes` to edit the encounter.

Open `#dragon?nodes=instinct` to go straight to the [reaction graph](DRAGON.md). Select **Cast lure** in the World preview to see the live values change. Open `#fox?nodes` or `#gull?nodes` for [wildlife](LONDON.md) and switch between **Motion** and **Body**.

## Switch between values and source

Touch any editable number on a node or in the inspector. Drag up or down and release to record one undo step. Tap to type. Shift makes mouse drags finer. Drag the graph background to pan.

Choose **S-expr** beside **Map** and **Graph** to inspect that same draft. Pick a parameter or a definition from **Jump to…**, follow an underlined reference, or search the source. Back restores both scroll axes. Drag an amber literal to preview its effect, or tap it for exact entry. A change to a shared producer follows its wires. A value on a single reference belongs to that instance. Choose **Graph** to see the updated controls. **Apply** commits the draft to the viewer.

Numeric controls use `editor.previewLiteral(pointer, value)` and `editor.setLiteral(pointer, value)` for source edits. They accept JSON pointers into `editor.toDocument()`. Use the live API’s XPath together with its returned `pointer` to see how the two views relate. A parameter such as `/scene/params/wingSpan/value` has pointer `/params/wingSpan/value`.

## Follow a shape through the document

Open `#dragon?nodes=map` or choose **Map** in any editor. Start at **Output**. Each chevron unfolds the inputs of one operation, including the definition behind an instance. For example, expand **Transform Skull → Skull → Skull (Template)** to inspect the cranium, crown, gaze and jaws. A curved arrow jumps to the first occurrence of a shared input. **Other branches** includes separate signals, unused templates and disconnected edits.

Search across the whole document, including collapsed branches. Try **great horn**. The curved arrow reveals a search result in its hierarchy. Tap the name itself to edit it in **Graph**. **Map** then reveals your selected node with its ancestors open. The previous-view arrow steps through the visited parts of a character.

In **Graph**, follow the wire arrows from each source to the input socket that consumes it. Auto layout puts inputs on the left, operations downstream and the final result on the right. The arrows still show the direction after you move a card. Character graphs show all immediate neighbours together, with paging reserved for more than 64 connections to distinct neighbours.

## Add a moon to Ring world

1. Open `#nodes`. Choose **Add node**, search for **Sphere** and select it.
2. Set **Radius** to `0.22`, **Translate** to `[1.05, 0.65, 0]` and pick a colour.
3. Drag the sphere’s right socket to **+ Shape** on **Union**. You can also tap the two sockets in sequence. The moon appears in **Preview**. Drag inside the preview to orbit.
4. To animate the moon, add **Time** and **Sin**. Connect Time to Sin’s **A**. Expand **Translate** on the new sphere and connect Sin to `translate[1]`. The moon now moves between Y = −1 and Y = 1.
5. Choose **Download** to keep a JSON or `.sexpr` copy. **Apply** loads the edit into the viewer. Closing without applying discards the draft. Drop a saved file onto Lucid Goose to reopen it.

## Edit a character

Open `#dragon?nodes` and choose **Templates → GreatHorn**, or `#donkey?nodes` and choose **Templates → LowerLip**. These fields offer **Add node → Sweep** for tapered curves. The [sculpting guide](DRAGON.md#sculpt-a-curved-form) explains how to adjust the spine, radius, pigment and blend. Drag the graph with one finger and pinch with two to zoom around their midpoint. The preview has its own camera. The fit button returns the graph to view.

## Working with the graph

**Output** centres the field being rendered. Use a field’s **… → Set as output** to change it. Shapes, material and transform modifiers, and union, intersection and subtraction all produce fields. Subtraction cuts subsequent shapes out of the first. To reuse a shape, connect its output to the **Definition** input on multiple **Reference** nodes and give each reference its own transform.

Connecting to an occupied input replaces its wire. The unplug button restores a literal control where available. Scalar values can drive a single component or all three components of a vector or colour. The editor rejects incompatible links and cycles. If the active output is incomplete, the preview keeps its last valid image and **Apply** and **Download** stay disabled until the error is resolved.

Drag a card to move it, drag the background to pan, and scroll or pinch to zoom. Right-click the background to add a node. Right-click a card for its menu. **Auto arrange** lays out the graph. Shortcuts work outside input fields. On macOS, use Cmd for Ctrl.

| Action | Keys |
| --- | --- |
| Add or find a node | Shift+A or Ctrl+F |
| Frame selection or fit graph | F or Home |
| Duplicate selection | Shift+D or Ctrl+D |
| Remove selection | Delete or Backspace |
| Undo or redo | Ctrl+Z or Ctrl+Shift+Z |
| Cancel a wire or dismiss a menu | Esc |

The editor supports shapes, ordered field operations, transforms, references, scalar math, time, parameters and existing derived rig expressions. Locked rig, binding and physics records remain in the document. Use [Source](LUCID.md#s-expression-exchange) for those records and custom field code. Preserve bodies referenced by the simulation when changing the output.

## Model API

`createNodeEditor(doc)` copies a Lucid document. With no argument it starts with a parametric sphere. This example makes the sphere bob vertically while retaining its radius and colour inputs.

```js
import { createNodeEditor, createLucid } from './src/engine/index.js'

const graph = createNodeEditor()
const time = graph.add('time')
const wave = graph.add('sin')
const lift = graph.add('mul')
graph.connect(time, wave, 'args[0]')
graph.connect(wave, lift, 'args[0]')
graph.set(lift, 'args[1]', 0.35)
graph.connect(lift, graph.root, 'transform.translate[1]')

const doc = graph.toDocument()
const mesh = createLucid(doc)
mesh.lucidState.step(0.25)
mesh.dispose()
```

- Inspect `graph.nodes.get(id).ports` for names, types and editability. Each entry in `graph.edges` records `from`, `to`, `port` and `kind`. Use the exported `nodePalette` to discover operations.
- `add(op, position, options)` returns an ID. For a named control, use `graph.add('parameter', null, { name: 'speed', value: 2, min: 0, max: 5 })`. Positions are `{ x, y }` in graph coordinates.
- Use `canConnect(from, to, port)`, `disconnect(to, port)`, `setRoot(id)`, `rename(id, name)`, `duplicate(id)`, `remove(id)` and `move(id, position)` for edits. `undo()` and `redo()` restore earlier states. Re-read nodes by ID after edits.
- `validate()` returns an empty array on success or a diagnostic. `toDocument()` returns a detached Lucid document and throws for an invalid output. Keep the optional `meridianLayout` metadata to restore card positions, shared node identities and disconnected work when reopening.
