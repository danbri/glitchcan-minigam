// The places where Ana can be: #ana?do=...&place=... A place and a task know nothing of each other (docs/one-platform.md). The module of a place gives
//   light                  the values for engine/ana/light.js: sun, fill, sky, ground
//   build(host, ana)       host: { device, asset }. Returns
//     limbs                thick branches that a fruit can hang from, [[x, y, z, radius], ...], or null
//     paint(out, targets)  pipelines for one kind of target; out: LEVELS or LEVELS_LAYERED of look.js
//     at(time, calm)       optional: the time of the world, s, before the shadows are drawn
//     prepare(cmd, view, width, height)   work before the pass of the picture
//     draw(pass, pipes)    everything of the place, after her, in a pass with four samples
//     stats, clear()       numbers for the page; forget what is stored
export const PLACES = [['studio', 'Studio', () => import('./place-studio.js')], ['orchard', 'Orchard', () => import('./place-orchard.js')]]
export const placeOf = (name) => PLACES.find(([k]) => k === name) ?? PLACES[0]
