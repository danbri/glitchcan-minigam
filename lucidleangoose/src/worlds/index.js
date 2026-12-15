import { prepareCity } from '../expedition.js'
import { rookstorm } from './rookstorm.js'
import { drift } from './drift.js'
import { sparring } from './sparring.js'
import { startCrumble } from './crumble.js'
import { addWildlife } from './wildlife.js'
import { donkey } from './donkey.js'
import { Fog, Group } from 'three'
import { addFlock } from './flock.js'
import { frontier } from './frontier.js'
import { buildSplats } from '../splat-studio.js'
import { titan } from './titan.js'
import { startPatrol } from './patrol.js'
import { patrolRoute } from './patrol-route.js'
import { wharfCrowd } from './street-crowd.js'
import { london } from './london.js'
import { moglob } from './moglob.js'
import { titanCity } from './titan-city.js'
import { arctic } from './arctic.js'
import { dragon } from './dragon.js'
import { rig } from './rig.js'
import { attachPlaceLayers, placeOptions } from '../engine/place-layers-scene.js'

// Place layers of the geo-referenced worlds (preset.placeLayers): same-origin
// files only. The riverside-south proposal is Moglob's hosted model layer,
// read from londat on the same host (danbri.github.io/londat/...). Licence: the
// Moglob licence, details pending (owner, 2026-12-15); it is not copied here.
// docs/time-and-place-layers-20261214.md
const PROPOSALS = Object.freeze({
  id: 'riverside-south',
  kind: 'moglob-models-v1',
  url: '/londat/docklands/model-layers/proposals.json',
  label: 'Proposed buildings (hosted models)',
  status: 'proposal',
  note: 'Indicative geometry, not measured or approved',
  credit: 'Model: Moglob procedural proposal export (danbri/londat), estimated from published images',
  licence: 'Moglob licence (details pending)',
})

const worlds = [
  {
    id: 'titan',
    name: 'Kraken Mare',
    place: 'Titan',
    build: titan,
    sun: [-0.1, 0.094, -1],
    planetRadius: 0.133,
    cloud: 0.69,
    fog: ['#d18369', 42, 268],
  },
  {
    id: 'london',
    name: 'Docklands',
    place: 'London',
    build: london,
    sun: [0.77, 0.43, -0.67],
    fog: ['#c4cfdb', 33, 277],
    wave: 0.34,
    cloud: 0.95,
    deep: '#345154',
    light: 2.05,
    river: true,
    resolution: 768,
    stars: 0,
    top: [0.12, 0.28, 0.502],
    middle: [0.278, 0.547, 0.816],
    horizon: [0.844, 0.855, 0.868],
  },
  {
    // Moglob data in the Lucid Goose engine: docs/convergence-plan-20261214.md
    id: 'moglob',
    name: 'Moglob',
    place: 'London',
    build: moglob,
    placeLayers: [PROPOSALS],
    sun: [0.77, 0.43, -0.67],
    fog: ['#c4cfdb', 260, 3200],
    wave: 0.34,
    cloud: 0.95,
    deep: '#345154',
    light: 2.05,
    resolution: 768,
    stars: 0,
    flock: false,
    top: [0.12, 0.28, 0.502],
    middle: [0.278, 0.547, 0.816],
    horizon: [0.844, 0.855, 0.868],
  },
  {
    // Drift City rebuilt on the engine (first slice): docs/titan-world-20261214.md
    id: 'titancity',
    name: 'Drift City',
    place: 'Titan',
    build: titanCity,
    sun: [0.184, 0.383, 0.905],
    planet: [-0.669, 0.394, 0.63],
    planetRadius: 0.049,
    fog: ['#b77a4c', 2, 220],
    cloud: 0.55,
    stars: 0,
    top: [0.36, 0.19, 0.085],
    middle: [0.78, 0.47, 0.24],
    horizon: [0.96, 0.7, 0.45],
    water: false,
    flock: false,
  },
  {
    id: 'arctic',
    name: 'Whale Sound',
    place: 'North Atlantic',
    build: arctic,
    sun: [0.42, 0.225, -1],
    top: [0.045, 0.19, 0.36],
    middle: [0.23, 0.53, 0.69],
    horizon: [0.81, 0.89, 0.91],
    deep: '#06314b',
    fog: ['#91ccde', 42, 223],
    cloud: 0.74,
    stars: 0,
    resolution: 416,
    wave: 0.42,
  },
  {
    id: 'rig',
    name: 'Pip',
    place: 'Survey lab',
    build: rig,
    sun: [-0.68, 0.17, -0.58],
    top: [0.045, 0.14, 0.29],
    middle: [0.17, 0.27, 0.58],
    horizon: [0.99, 0.53, 0.45],
    fog: ['#9f6281', 4, 55],
    water: false,
    planetRadius: 0.085,
    planet: [-0.22, 0.066, -0.8],
  },
  { id: 'dragon', name: 'Squibb', place: 'Guarding', build: dragon, water: false, customSky: true },
  { id: 'donkey', name: 'Bramble', place: 'Curious', build: donkey, water: false, customSky: true },
  {
    id: 'frontier',
    name: 'Saffron Reach',
    place: 'Frontier',
    build: frontier,
    sun: [-0.42, 0.27, -1],
    fog: ['#ffc691', 105, 940],
    stars: 0,
    cloud: 0.6,
    top: [0.085, 0.18, 0.295],
    middle: [0.23, 0.52, 0.74],
    water: false,
  },
  {
    id: 'splats',
    name: 'Sunbird',
    place: 'Gaussian splats',
    build: buildSplats,
    customSky: true,
    water: false,
  },
  {
    id: 'sparring',
    name: 'Rivals',
    place: 'Woodland',
    build: sparring,
    water: false,
    stars: 0,
    cloud: 0.42,
    sun: [-0.32, 0.48, -0.85],
    top: [0.08, 0.16, 0.25],
    middle: [0.28, 0.38, 0.5],
    horizon: [1, 0.77, 0.5],
  },
  {
    id: 'drift',
    name: 'Drift Harbour',
    place: 'Titan',
    build: drift,
    sun: [-0.39, 0.12, 1],
    planetRadius: 0.116,
    planet: [0.164, 0.232, 1],
    fog: ['#e29674', 62, 400],
    cloud: 0.54,
    stars: 0.65,
    size: 12500,
    waterFade: 373,
    wave: 1.4,
    deep: '#152039',
    resolution: 506,
  },
  {
    id: 'rookstorm',
    name: 'Rookstorm',
    place: 'Canary Wharf',
    build: rookstorm,
    sun: [0.77, 0.43, -0.67],
    fog: ['#394569', 85, 420],
    river: true,
    wave: 0.34,
    resolution: 384,
  },
  { id: 'expedition', name: 'Drift City', place: 'Titan', build: prepareCity, customSky: true },
]
export { worlds }

export function setup(
  preset,
  { patrol = false, graph, viewpoint, watch = false, match, chapter, focus, edits, night = false } = {},
) {
  return async (world) => {
    // The world's id for its sources (engine/sources.js WORLD_SOURCES).
    world.worldId = preset.id
    // Model edits by key (Live edit, Nodes), for content that a world builds later (a placed scene's foxes).
    world.edits = edits
    if (preset.customSky) return preset.build(world)
    world.preset = { ...preset, surface: 0 }
    if (preset.fog) world.scene.fog = new Fog(...preset.fog)
    if (preset.id === 'rookstorm') return preset.build(world, preset.sun, viewpoint, watch)
    if (preset.id === 'sparring') return sparring(world, edits, viewpoint, match)
    const view =
      preset.id === 'london'
        ? await preset.build(world, preset.sun, patrol, night)
        : preset.id === 'arctic'
          ? arctic(world, preset.sun, chapter)
          : await preset.build(world, preset.sun, preset.id === 'drift' ? viewpoint : undefined)
    if (preset.placeLayers) {
      const { defaults, extra } = placeOptions()
      const specs = [
        ...(defaults ? preset.placeLayers : []),
        ...extra.map((url, i) => ({ id: 'places-' + (i + 1), url })),
      ]
      if (specs.length) await attachPlaceLayers(world, specs)
    }
    if (viewpoint && view?.viewpoints) {
      const location = view.viewpoints.find(
        (v) =>
          v.label.toLowerCase() === viewpoint || (viewpoint === 'pier' && v.label === 'Greenland Pier'),
      )
      if (location) Object.assign(view, location)
    }
    if (world.stream && preset.flock !== false) addFlock(world)
    if (preset.water !== false) world.add('water', new Group())
    if (preset.id === 'london') {
      const district = patrol
        ? startPatrol(world, graph, chapter ?? 'trees')
        : focus === 'crumble'
          ? startCrumble(
              world,
              edits?.get('crumble'),
              edits?.get('brambleStreet') ?? edits?.get('donkey'),
            )
          : view
      // People on the circuit's pavements (street-crowd.js): Squibb's patrol and Crumble's walk
      if (patrol || focus === 'crumble')
        world.streetCrowd = wharfCrowd(world, patrol ? 'patrol' : 'crumble', { route: patrolRoute })
      return addWildlife(world, patrol ? null : focus, edits) ?? district
    }
    return view
  }
}
