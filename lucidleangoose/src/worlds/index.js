import { Fog, Group } from 'three'

// The code of a world loads when a person opens it, so the page starts with a small program (docs/small-start.md).
// A module arrives once; `late` gives a function that waits for it and then builds.
const late = (load, name) => async (...args) => (await load())[name](...args)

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

function atlasWorld(id, name, place) {
  return { id, name, place, customSky: true, build(world) {
    const params = new URLSearchParams(location.hash.split('?')[1])
    world.openAtlas = async (stage, canvas) => {
      if (!stage.atlas) throw Error(name + ' requires WebGPU. Other worlds are available from Scenes.')
      const { open } = await import('./atlas.js')
      return open(world, id, params, stage, canvas)
    }
  } }
}

const worlds = [
  {
    id: 'titan',
    name: 'Kraken Mare',
    place: 'Titan',
    build: late(() => import('./titan.js'), 'titan'),
    sun: [-0.1, 0.094, -1],
    planetRadius: 0.133,
    cloud: 0.69,
    fog: ['#d18369', 42, 268],
  },
  {
    id: 'london',
    name: 'Docklands',
    place: 'London',
    build: late(() => import('./london.js'), 'london'),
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
    build: late(() => import('./moglob.js'), 'moglob'),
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
    build: late(() => import('./titan-city.js'), 'titanCity'),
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
    id: 'rig',
    name: 'Pip',
    place: 'Survey lab',
    build: late(() => import('./rig.js'), 'rig'),
    sun: [-0.68, 0.17, -0.58],
    top: [0.045, 0.14, 0.29],
    middle: [0.17, 0.27, 0.58],
    horizon: [0.99, 0.53, 0.45],
    fog: ['#9f6281', 4, 55],
    water: false,
    planetRadius: 0.085,
    planet: [-0.22, 0.066, -0.8],
  },
  { id: 'dragon', name: 'Squibb', place: 'Guarding', build: late(() => import('./dragon.js'), 'dragon'), water: false, customSky: true },
  { id: 'donkey', name: 'Bramble', place: 'Curious', build: late(() => import('./donkey.js'), 'donkey'), water: false, customSky: true },
  {
    // Slow lorises at night on the shared tetrapod: docs/slow-loris-20261215.md
    id: 'loris',
    name: 'Slow loris',
    place: 'Night forest',
    build: late(() => import('./loris.js'), 'loris'),
    night: true,
    sun: [0.35, 0.6, -0.72],
    fog: ['#05070d', 4, 26],
    stars: 1,
    cloud: 0.2,
    top: [0.004, 0.006, 0.014],
    middle: [0.008, 0.012, 0.026],
    horizon: [0.02, 0.026, 0.04],
    water: false,
    flock: false,
  },
  {
    id: 'frontier',
    name: 'Saffron Reach',
    place: 'Frontier',
    build: late(() => import('./frontier.js'), 'frontier'),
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
    build: late(() => import('../splat-studio.js'), 'buildSplats'),
    customSky: true,
    water: false,
  },
  {
    id: 'drift',
    name: 'Drift Harbour',
    place: 'Titan',
    build: late(() => import('./drift.js'), 'drift'),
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
    build: late(() => import('./rookstorm.js'), 'rookstorm'),
    sun: [0.77, 0.43, -0.67],
    fog: ['#394569', 85, 420],
    river: true,
    wave: 0.34,
    resolution: 384,
  },
  { id: 'expedition', name: 'Drift City', place: 'Titan', build: late(() => import('../expedition.js'), 'prepareCity'), customSky: true },
  atlasWorld('ana', 'Ana', 'Her muscles, her balance'),
  // A place in another world: its address is that of Ana (engine/placed-scenes.js retiredRoute).
  { ...atlasWorld('ana', 'Ana’s orchard', 'Heath, Earth −1'), id: 'orchard', inside: 'ana' },
  atlasWorld('thames', 'Tidal Thames', 'Canary Wharf'),
  atlasWorld('orchid', 'Orchid Walk', 'Drift City'),
  atlasWorld('atlas', 'Titan Atlas', 'Aster Vale'),
]
export { worlds }

export function setup(
  preset,
  { viewpoint, watch = false, focus, edits, night = false } = {},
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
    const view =
      preset.id === 'london'
        ? await preset.build(world, preset.sun, night, false, { footways: focus === 'crumble' })
        : await preset.build(world, preset.sun, preset.id === 'drift' || preset.id === 'loris' ? viewpoint : undefined)
    if (preset.placeLayers) {
      const { attachPlaceLayers, placeOptions } = await import('../engine/place-layers-scene.js')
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
    if (world.stream && preset.flock !== false) (await import('./flock.js')).addFlock(world)
    if (preset.water !== false) world.add('water', new Group())
    if (preset.id === 'london') {
      // Squibb's patrol is #moglob's now (worlds/moglob-patrol.js; #patrol redirects there)
      const district =
        focus === 'crumble'
          ? (await import('./crumble.js')).startCrumble(world, edits?.get('crumble'), edits?.get('brambleStreet') ?? edits?.get('donkey'))
          : view
      // People on the circuit's pavements (street-crowd.js) round Crumble's walk
      if (focus === 'crumble') {
        const [{ wharfCrowd }, { patrolRoute }] = await Promise.all([import('./street-crowd.js'), import('./patrol-route.js')])
        world.streetCrowd = wharfCrowd(world, { route: patrolRoute })
      }
      return (await import('./wildlife.js')).addWildlife(world, focus, edits) ?? district
    }
    return view
  }
}
