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
