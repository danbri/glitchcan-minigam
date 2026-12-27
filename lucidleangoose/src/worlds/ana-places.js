// The places where Ana can be: #ana?do=...&place=... A place and a task know nothing of each other (docs/one-platform.md). The module of a place gives
//   light                  the values for engine/ana/light.js: sun, fill, sky, ground
//   build(host, ana)       host: { device, asset }. Returns
//     paint(out, targets)  pipelines for one kind of target; out: LEVELS or LEVELS_LAYERED of look.js
//     at(time, calm, task) optional, before the shadows are drawn: the time of the world, s, less motion, and the task, which can move things of the place
//     prepare(cmd, view, width, height)   work before the pass of the picture
//     draw(pass, pipes)    everything of the place, after her, in a pass with four samples
//     from                 optional: views of worlds/ana.js that need another direction here, { face: [turn, height] }, rad
//     wear                 optional: the set of clothes for this place, a name of the wardrobe; the key `wear` of the address goes before it. Without a wardrobe she wears what she has
//     stats, clear()       numbers for the page; forget what is stored
export const PLACES = [['studio', 'Studio', () => import('./place-studio.js')], ['orchard', 'Orchard', () => import('./place-orchard.js')]]
export const placeOf = (name) => PLACES.find(([k]) => k === name) ?? PLACES[0]
/** Where a task can be when it cannot be anywhere: apples hang on trees. */
export const NEEDS = { pick: 'orchard' }
