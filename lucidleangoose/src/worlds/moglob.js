// #moglob: the first convergence step. Moglob's building cells stream around
// the Docklands model (the London world), Moglob's road data gives Crumble a
// walking loop, and all share one frame: the Docklands model frame in metres
// (x grid east, y above ODN, z grid south), shown at 0.1 world unit a metre.
// Plan: docs/convergence-plan-20261214.md. Credits: public/moglob/cells.json.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Color } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DOCKLANDS, globeFrame, localFrame } from '../engine/geo-frame.js'
import { globeCamera } from '../engine/globe-camera.js'
import { globeSky, lookOf } from '../engine/sun-sky.js'
import { WORLD_RELIEF, reliefSampler } from '../engine/world-relief.js'
import { declareSources } from '../engine/sources.js'
import { london, LONDON_HOLE } from './london.js'
import { mountStreetCrowd, streetCrowdOptions } from './street-crowd.js'
import { moglobStatics, mountContact, routeField } from './moglob-contact.js'
import { planRoute, SHAPES } from '../engine/contact.js'
import { startCrumble } from './crumble.js'
import { crumbleM } from './crumble-c-body.js'
import { loopRoute } from './patrol-route.js'
import { cellStreamer, tileRoot } from './moglob-cells.js'
import { decodeRoads, roadGraph, roadKeys, walkingLoop } from './moglob-roads.js'
import { withCompact } from './moglob-compact.js'
import { createTerrain, localToGeodetic } from '../engine/terrain.js'
import { REGION_BASES, WORLD_BASE, geoidSampler, mergeWorldBases, openWorldBase, worldBaseSource } from '../engine/terrain-dem.js'
import { sharedGovernor } from '../engine/governor.js'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { inGreen, parseGreens, placeTrees } from './moglob-greens.js'
import { createTreeLayer, treeOptions } from './moglob-trees.js'
import { GAP_MIRROR, GAP_NEAR, gapMesh, gapMinor, gapMode, gapRows, gapSamplePoints } from './moglob-gap.js'
import { createMeshBatcher } from '../engine/mesh-batch.js'
import { addTraffic, trafficOptions } from './moglob-traffic.js'
import { seedOf } from '../engine/night-windows.js'
import { waterRects } from '../engine/mirror-portal.js'
import { applyAffine, bodyMirror, createDip, earth1State, isEarth1Var, mirroredFor } from '../engine/earth-mirror.js'
import { GATE_LINES, gateOpen, isGatewayUnit, otherBody } from '../engine/gateway.js'
import { storyVars } from '../engine/story-vars.js'
import { attachPlaced } from './placed.js'
import { PLACED, standInRing } from '../engine/placed-scenes.js'

const SCALE = 0.1
export const MOGLOB_TILES = 'https://moglob.github.io/'
// Canary Wharf, beside One Canada Square (the model origin).
const SITE = { lon: -0.0195, lat: 51.5049 }
// Crumble's route round the walls and trunks: his footprint over a stride (contact.js SHAPES.crumble's trunk, and the
// ground his hands and feet sweep: measured in #moglob over 30 s of walking at his first 19 m, hands at x 4.2 to
// 7.6 m either side and z 0.6 to 17.4 m ahead, feet at x 1.6 to 5.7 m and z -8.0 to 3.1 m; scaled with him by
// CRUMBLE_SIZE, a similar walk), at most 14 m off the road's centre line, half a metre sideways each 3 m along
// (engine/contact.js planRoute)
const SWEEP = [[6, 2, 1.4], [6.2, 8, 1.4], [6.2, 13.5, 1.4], [5.6, 17.2, 1.2], [3.8, -7.5, 1.2], [3.8, -2.5, 1.2], [3.8, 2.5, 1.2]].map(crumbleM)
export const CRUMBLE_ROUTE = Object.freeze({
  parts: [...SHAPES.crumble.parts.filter((p) => p[3] > 0).map(([x, z, r]) => [x, z, r]), ...SWEEP, ...SWEEP.map(([x, z, r]) => [-x, z, r])],
  maxOffset: 14,
  step: 3,
  slew: 0.5,
})
const STREET_Y = 3.98 // metres: the London world's road surface (quay 3.8 m + 0.18 m)
// metres: terrain water farther from the eye is left out of the mirror's portal (see waterAreas).
const WATER_REACH = 15000
const ROAD_LIFT = 0.18 // metres: roads above the terrain outside the London extract
// The London world's extract (its land, water and quays): the terrain leaves it
// to that world, dropping its own vertices there to y (under the quays and water).
export { LONDON_HOLE }

/**
 * Options from the route hash: ?tiles=<root or repo URL>&sse=<px>&budget=<vertices>
 * &dem=<world-base root URL, or 0 for no terrain>&tsse=<terrain px>&site=<lon,lat>. (?compact=0, the cells
 * without the compact boxes, was removed on 2026-12-15: no legacy switches.)
 * The memory governor's tier (?tier=, ?mem=; engine/governor.js) sets the defaults of sse, budget and tsse.
 */
export function moglobOptions(hash = globalThis.location?.hash ?? '', gov = sharedGovernor()) {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const lite = q.has('lite')
  const f = Math.max(gov.sseScale(), lite ? 2 : 1)
  return {
    tiles: tileRoot(q.get('tiles') || MOGLOB_TILES),
    maxSSE: Number(q.get('sse')) || 24 * f,
    maxVertices: Number(q.get('budget')) || (lite ? Math.min(400_000, gov.budgets.vertices) : gov.budgets.vertices),
    view: q.get('view') || 'street',
    dem: q.get('dem') === '0' || q.get('dem') === 'off' ? null : q.get('dem') || WORLD_BASE,
    terrainSSE: Number(q.get('tsse')) || 3 * f,
    site: q.get('site') ? q.get('site').split(',').map(Number) : null,
    trees: treeOptions(hash, lite || /quest|phone/.test(gov?.tier ?? '')),
    // ?batch=0 draws every cell tile and terrain patch on its own (docs/draw-calls-20261214.md).
    batch: q.get('batch') !== '0',
  }
}

/** The repository that holds a level-11 road file: the one of its level-8 cell. */
export function roadRepo(key, index) {
  const [, x, y] = key.split('-').map(Number)
  const parent = '8-' + Math.floor(x / 8) + '-' + Math.floor(y / 8)
  return index.cells.find((c) => c[0] === parent)?.[1] ?? null
}

// Thin ribbons a little above the London roads: Moglob's network in amber.
function roadRibbons(roads, toLocal, centre, radius, yAt = () => STREET_Y) {
  const positions = [],
    colors = []
  const major = new Color('#ffcf7a'),
    minor = new Color('#f2efe6')
  const width = { motorway: 7, trunk: 6, primary: 5, secondary: 4.5, tertiary: 4 }
  for (const road of roads) {
    const w = (width[road.cls] ?? 2.2) / 2,
      tint = width[road.cls] ? major : minor
    const pts = road.points.map(([lon, lat]) => toLocal(lon, lat))
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i],
        b = pts[i + 1]
      if (Math.hypot(a[0] - centre[0], a[2] - centre[1]) > radius) continue
      const len = Math.hypot(b[0] - a[0], b[2] - a[2])
      if (!len) continue
      const nx = (-(b[2] - a[2]) / len) * w,
        nz = ((b[0] - a[0]) / len) * w
      const ya = yAt(a[0], a[2]) + 0.12,
        yb = yAt(b[0], b[2]) + 0.12
      const quad = [
        [a[0] + nx, ya, a[2] + nz],
        [a[0] - nx, ya, a[2] - nz],
        [b[0] - nx, yb, b[2] - nz],
        [a[0] + nx, ya, a[2] + nz],
        [b[0] - nx, yb, b[2] - nz],
        [b[0] + nx, yb, b[2] + nz],
      ]
      for (const p of quad) {
        positions.push(...p)
        colors.push(tint.r, tint.g, tint.b)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }))
  mesh.name = 'Moglob roads'
  mesh.renderOrder = -1
  // Lies on the ground: hidden from the water mirror's camera below it (gpu-mesh.js).
  mesh.userData.reflect = false
  return mesh
}

/**
 * Lit windows at night on every material of a cell tile (all are buildings:
 * blocks, boxes, named buildings). The shader takes floors and place from the
 * compact boxes' instances (gpu-mesh.js buildingNight); the outlines have no
 * per-building record in the tiles and get 3.75 m floors and an unknown use.
 */
export function markCellNight(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !m.isMeshBasicMaterial) m.userData.nightWindows = 1
  })
  return scene
}

export async function moglob(world, sun) {
  const base = import.meta.env?.BASE_URL ?? '/'
  const governor = sharedGovernor()
  const options = moglobOptions(undefined, governor)
  const walk = options.view === 'claudio' ? await import('./claudio-street.js') : null
  if (walk && !new URLSearchParams(location.hash.split('?')[1]).has('dem')) options.dem = null
  governor.setLimits({ vertices: options.maxVertices })
  const frame = localFrame(DOCKLANDS)
  // One frame from the street to orbit: the globe of the Docklands frame, a
  // floating origin that also moves vertically, and a camera whose up follows
  // the body. docs/globe-frame-20261214.md
  const globe = globeFrame(frame, { scale: SCALE })
  world.globe = globe
  world.originOptions = { ...world.originOptions, vertical: true }
  // Terrain: Moglob's world-base heights (Copernicus GLO-90) and the EGM96
  // geoid, the inputs the cells took their ground from. docs/terrain-20261214.md
  let terrain = null,
    trees = null,
    geoidAt = () => 0
  if (options.dem) {
    try {
      const [main, geoidBytes, reliefBytes, ...regions] = await Promise.all([
        openWorldBase(options.dem),
        fetch(base + 'terrain/geoid-egm96-1deg.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error('geoid ' + r.status)))),
        // The globe's relief where no height tile is loaded (ETOPO 2022); flat at the geoid without it.
        fetch(base + WORLD_RELIEF)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
        // Height regions served here (Stromboli), merged with the world base; a missing one is left out.
        ...REGION_BASES.map((root) => openWorldBase(base + root).catch(() => null)),
      ])
      const { manifest, readTile } = mergeWorldBases([main, ...regions.filter(Boolean)])
      // Their ground covers (base.json cover: Stromboli's bare summit; terrain.js coverColour).
      const covers = regions.flatMap((r) => (r?.manifest.cover ? [r.manifest.cover] : []))
      geoidAt = geoidSampler(new Uint8Array(geoidBytes))
      terrain = createTerrain({
        frame,
        source: worldBaseSource({ manifest, readTile, governor }),
        geoid: geoidAt,
        // Ways down into placed scenes below the ground (Squibb's home of fire under Stromboli's crater terrace).
        openings: PLACED.flatMap((p) => (p.opening ? [p.opening] : [])),
        covers,
        maxSSE: options.terrainSSE,
        governor,
        // band: the far side of the globe passes under the extract's x, z.
        hole: { ...LONDON_HOLE, band: 2000 },
        globe: true,
        // Where the water plane (y = 0) shows through: the mirror's portal (below).
        wetLevel: 0,
        fallback: reliefBytes ? reliefSampler(new Uint8Array(reliefBytes)) : () => 0,
        onChange: () => {
          world.revision++
          trees?.groundChanged()
        },
      })
    } catch (error) {
      console.warn('Moglob terrain unavailable; flat ground', error)
    }
  }
  // The Docklands model draws every building inside the model box; the cells
  // leave those out (londat build-cell-tiles.mjs --exclude docklands).
  const drawScale = governor.budgets.triangles < Infinity ? governor.drawScale : null
  const view = await london(world, sun, false, false, { outerGround: !terrain, drawScale, footways: true })
  // Where the water shows, for the planar mirror's portal (engine/mirror-portal.js;
  // docs/draw-calls-20261214.md, section 9): the London extract's water (its
  // hole in the terrain, less its land) and where the plane passes over the
  // terrain within WATER_REACH of the eye. Farther, the flat plane passes over
  // the curved terrain towards the horizon (in the fog); the mirror there
  // shows only what the near water's portal keeps. Without terrain the plane
  // shows past the outer ground: no portal.
  const land = world.londonMap?.data?.land
  // inWater below without the arrays of waterAreas (the same test, read each frame); null without terrain or land.
  let waterAt = null
  if (terrain && land) {
    const extract = waterRects(land.flat().map((r) => r.map((v) => v / 10)), LONDON_HOLE, 20, 1).map((r) => r.map((v) => v * SCALE))
    waterAt = (q) => {
      const x = q.x,
        z = q.z
      for (const r of extract) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true
      for (const r of terrain.waterBoxes())
        if (x >= r[0] * SCALE && x <= r[2] * SCALE && z >= r[1] * SCALE && z <= r[3] * SCALE) return true
      return false
    }
    world.waterAreas = (eye) => {
      const out = [...extract]
      const x = eye.x / SCALE,
        z = eye.z / SCALE
      for (const r of terrain.waterBoxes())
        if (Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3])) < WATER_REACH)
          out.push(r.map((v) => v * SCALE))
      return out
    }
    // Whether an eye (world units) is under the water: under the sea surface (globe.seaY) and over water the
    // world knows (the areas above), so a tunnel, a basement or the ground under the quays is not. The finish's
    // underwater fog reads it (field-gpu.js; the optics: the compositor's layers water, looks.js WATERS).
    world.underwater = (eye) => {
      const x = eye.x / SCALE,
        z = eye.z / SCALE
      return eye.y / SCALE < globe.seaY(x, z) && inWater(eye)
    }
  }
  if (terrain) {
    const ground = new Group()
    ground.scale.setScalar(SCALE)
    // The terrain receives sun shadows and casts none (gpu-shadow.js).
    ground.userData.castShadow = false
    ground.add(terrain.root)
    world.add('terrain', ground)
    world.cleanup(() => terrain.dispose())
  }
  // Draw-call batching: merged meshes of the drawn patches and tiles, rebuilt
  // in the update in which the drawn set changes. docs/draw-calls-20261214.md
  const batchPool = options.batch ? governor.pool('batches', { kind: 'geometry' }) : null
  const batchBytes = {}
  const batcher = (source, name, grid, key) =>
    createMeshBatcher({
      source,
      name,
      grid,
      onBytes: (bytes) => {
        batchBytes[key] = bytes
        batchPool.report({ bytes: Object.values(batchBytes).reduce((a, b) => a + b, 0) })
      },
    })
  const terrainBatch = terrain && options.batch ? batcher(terrain.root, 'Terrain', Infinity, 'terrain') : null
  if (terrainBatch) {
    terrain.root.parent.add(terrainBatch.root)
    world.cleanup(() => terrainBatch.dispose())
  }
  // Ground under frame metres x, z (metres); flat outside the extract without terrain.
  const groundAt = (x, z) => (terrain ? terrain.groundAt(x, z) : LONDON_HOLE.ground)
  // Ground in world units (0.1 m) for characters and tools.
  world.groundAt = (x, z) => groundAt(x / SCALE, z / SCALE) * SCALE
  const index = await fetch(base + 'moglob/cells.json').then((r) => r.json())
  const loader = new GLTFLoader()
  const streamer = cellStreamer({
    base: options.tiles,
    cells: index.cells.map(([key, repo]) => ({ key, repo })),
    frame,
    maxSSE: options.maxSSE,
    maxVertices: options.maxVertices,
    parse: (buffer) =>
      loader
        .parseAsync(buffer, '')
        .then((gltf) => withCompact(gltf))
        .then(markCellNight),
    onChange: () => world.revision++,
    governor,
  })
  const cells = new Group()
  cells.scale.setScalar(SCALE)
  cells.add(streamer.root)
  world.add('moglobCells', cells)
  world.moglob = { streamer, options, frame, terrain, governor }
  world.cleanup(() => streamer.dispose())
  const cellBatch = options.batch ? batcher(streamer.root, 'Moglob cells', Infinity, 'cells') : null
  if (cellBatch) {
    cells.add(cellBatch.root)
    world.moglob.batches = { cells: cellBatch, terrain: terrainBatch }
    world.cleanup(() => {
      cellBatch.dispose()
      batchPool.dispose()
    })
  }

  // The Docklands model buildings that neither the cells nor the London world
  // draw (outside its 3.5 km extract, or dropped there as small): one merged
  // mesh on groundAt, built when its data and height tiles are in.
  // docs/moglob-gap-20261214.md
  const gapPick = gapMode(undefined, options.maxVertices)
  let gapGone = false
  world.cleanup(() => (gapGone = true))
  if (gapPick !== 'off')
    world.moglob.gap = (async () => {
      const gap = await fetch(base + 'london/gap.json').then((r) => (r.ok ? r.json() : Promise.reject(Error('gap ' + r.status))))
      if (terrain)
        for (const [x, z] of gapSamplePoints(DOCKLANDS.box, LONDON_HOLE))
          await terrain.ensure(...localToGeodetic(frame, [x, 0, z])).catch(() => {})
      if (gapGone) return null
      const pick = gapRows(gap, { major: gapPick === 'major' })
      // Night windows from data: the use and floors of each row's area.js building (night-use.json).
      const table = world.londonMap?.night
      const layer = gapMesh(
        pick.map((j) => gap.buildings[j]),
        groundAt,
        (row) => {
          const r = table?.at(row[2])
          return { use: r?.use ?? 0, podium: !!r?.podium, levels: r?.levels ?? null, seed: seedOf(row[2]) }
        },
        { minor: gapMinor(gapPick) },
      )
      // Under a drawn-triangle budget (governor.js), the smaller buildings only near the eye;
      // in the planar water mirror always, within GAP_MIRROR of the reflected eye.
      if (drawScale) layer.mesh.geometry.userData.maxRuns = 5
      layer.mesh.geometry.userData.minorDistance = (mirrored) => {
        const f = governor.drawScale()
        const near = f > 1 ? (GAP_NEAR / f) * SCALE : Infinity
        return mirrored ? Math.min(near, GAP_MIRROR * SCALE) : near
      }
      const group = new Group()
      group.name = 'Moglob gap'
      group.scale.setScalar(SCALE)
      group.add(layer.mesh)
      world.add('moglobGap', group)
      // For the knowledge graph tools (kg-world.js): the drawn gap footprints and their ground.
      if (world.londonMap)
        world.londonMap.gap = pick.map((j, k) => {
          const [h, floor, row, ring] = gap.buildings[j]
          return { key: 'london-gap:' + j, h, floor, ring, ground: layer.ground[k], row }
        })
      const pool = governor.pool('gap', { kind: 'geometry' })
      pool.report({ vertices: layer.vertices, bytes: layer.bytes })
      world.cleanup(() => pool.dispose())
      return { mode: gapPick, buildings: layer.buildings, vertices: layer.vertices, triangles: layer.triangles, bytes: layer.bytes }
    })().catch((error) => {
      console.warn('Moglob gap buildings unavailable', error)
      return null
    })

  // Evocative nature: illustrative SDF trees in OSM parks, woods and scrub,
  // on the terrain. ?trees=0 turns them off. docs/sdf-nature-20261214.md
  let greenRings = null // the greens in metres: the street crowd keeps off their grass
  let greenTrees = null // the trees placed in them (metres): trunks for the contact layer
  if (options.trees.on) {
    try {
      const doc = await fetch(base + 'moglob/greens.json').then((r) => (r.ok ? r.json() : Promise.reject(Error('greens ' + r.status))))
      // Stand-in woods round placed scenes where no OSM greens are in the data (placed-scenes.js greens). A
      // clearing (hole_m) is kept clear of every wood's trees, the real ones round it too: the scene's cameras
      // stand in it (the fox encounter's low camera was inside an OSM tree's crown at Ken Wood, 2026-12-15).
      const clear = []
      for (const p of PLACED)
        for (const g of p.greens ?? []) {
          const c = frame.toLocal(p.anchor.lon, p.anchor.lat)
          const { ring, holes } = standInRing([c[0], c[2]], g.radius_m, g.hole_m)
          const dm = (r) => r.map((v) => Math.round(v * 10))
          doc.greens.push([doc.kinds.indexOf(g.kind), g.id, dm(ring), holes.map(dm)])
          if (g.hole_m > 0) clear.push([c[0], c[2], g.hole_m])
        }
      greenRings = parseGreens(doc)
      greenTrees = placeTrees(greenRings, { clear })
      trees = createTreeLayer({
        trees: greenTrees,
        groundAt: (x, z) => groundAt(x, z),
        budget: world.moglob.budget,
        governor: world.moglob.governor,
        options: options.trees,
      })
      const forest = new Group()
      forest.scale.setScalar(SCALE)
      forest.add(trees.root)
      world.add('moglobTrees', forest)
      world.moglob.trees = trees
      world.cleanup(() => trees.dispose())
    } catch (error) {
      console.warn('Moglob trees unavailable', error)
      trees = null
    }
  }

  // Roads near the site, from the repository of their level-8 cell.
  const site = options.site ? { lon: options.site[0], lat: options.site[1] } : SITE
  const centre = frame.toLocal(site.lon, site.lat)
  // Height tiles under the site's roads before the route takes its heights.
  if (terrain)
    for (let dx = -1200; dx <= 1200; dx += 400)
      for (let dz = -1200; dz <= 1200; dz += 400) {
        const [lon, lat] = localToGeodetic(frame, [centre[0] + dx, 0, centre[2] + dz])
        await terrain.ensure(lon, lat).catch(() => {})
      }
  const roadY = (x, z) => {
    const g = groundAt(x, z)
    return terrain && g !== LONDON_HOLE.ground ? g + ROAD_LIFT : STREET_Y
  }
  // one road file (lon, lat points); the first ones are kept for the traffic's first load
  const roadFile = async (key) => {
    const repo = roadRepo(key, index)
    if (!repo) return []
    // a network error (offline, a blocked host) is a missing tile, as a 404 is: the world still opens, with no
    // street (before 2026-12-15 the rejection stopped the whole world loading)
    const r = await fetch(options.tiles + repo + '/data/roads/' + key + '.json').catch(() => null)
    const json = r?.ok ? await r.json().catch(() => null) : null
    return json ? decodeRoads(json) : []
  }
  const firstFiles = new Map((walk ? [] : roadKeys(site.lon, site.lat, 900)).map((key) => [key, roadFile(key)]))
  const files = await Promise.all(firstFiles.values())
  const roads = files.flat()
  const graph = roadGraph(roads, frame.toLocal, { near: [centre[0], centre[2]], radius: 900 })
  // The contact layer (engine/contact.js, moglob-contact.js): walls from the building footprints, trunks of the
  // plane trees and the green trees; Crumble, the people, the cars and the Parkie in it. Crumble's block is the one
  // of the nearest he fits round (12.7 m tall, 8.7 m across the shoulders: some streets here are narrower), and his
  // route keeps off the walls and trunks by a lateral offset chosen once (planRoute). docs/agent-physics-20261215.md
  const statics = moglobStatics({ londonMap: world.londonMap, scene: world.scene, scale: SCALE, trees: greenTrees, centre: [centre[0], centre[2]], radius: 1300 })
  // his route keeps his fur out of the crowns too where the street allows (routeField); the contact has trunks only
  const plan = routeField(statics)
  const fit = (points) => {
    const r = planRoute(points, plan, CRUMBLE_ROUTE)
    return r.blocked / r.samples
  }
  const loop = walkingLoop(graph, [centre[0], centre[2]], { cost: fit })
  // Simulation residency in local metres, independent of any spectator lens.
  if (walk) world.simulationEye = walk.district
  const contact = mountContact(world, { statics, scale: SCALE })
  if (loop) {
    loop.plan = planRoute(loop.points, plan, CRUMBLE_ROUTE)
    world.moglob.crumbleRoute = { samples: loop.plan.samples, before: loop.plan.before, blocked: loop.plan.blocked, crowns: plan.crowns }
  }
  const ribbons = new Group()
  ribbons.scale.setScalar(SCALE)
  ribbons.add(roadRibbons(roads, frame.toLocal, [centre[0], centre[2]], 1200, roadY))
  world.add('moglobRoads', ribbons)
  world.moglob.loop = loop

  let street = null
  if (walk) {
    startCrumble(world, undefined, undefined, { contact })
    street = walk.mountClaudio(world, statics, contact, governor)
  } else if (loop) {
    street = startCrumble(world, undefined, undefined, { route: loopRoute(loop.plan.points, roadY), contact })
    // People on the loop's pavements round Crumble (street-crowd.js), on the same static field; the bodies of the
    // contact layer near them (Crumble's three circles, the cars, the Parkie) are their movers
    world.streetCrowd = mountStreetCrowd(world, {
      points: loop.points,
      groundAt: roadY,
      statics,
      movers: () => contact.movers(world.crumble?.position.x ?? centre[0], world.crumble?.position.z ?? centre[2], 400),
      options: streetCrowdOptions(undefined, governor.tier),
      drawScale,
      seed: 41,
      name: 'Moglob street',
      // no spots or doors on parks' and woods' grass (OSM greens, when loaded)
      avoid: greenRings ? (x, z) => greenRings.some((g) => inGreen(g, x, z)) : null,
    })
    // Other views keep Crumble walking but leave the camera free.
    if (options.view !== 'street' && options.view !== 'bramble') {
      const camera = world.crumble.camera
      world.crumble.camera = Object.create(camera, { follow: { value: () => {} } })
    }
  }

  // Self-driving cars and cabs on the road tiles streamed round the eye, a rank by One Canada Square
  // (moglob-traffic.js, engine/traffic/, docs/traffic-20261215.md).
  const trafficOpts = trafficOptions(undefined, governor.tier)
  if (walk) {
    trafficOpts.carriageway = walk.parkRoad
    const q = new URLSearchParams(location.hash.split('?')[1])
    if (!q.has('traffic')) trafficOpts.count = 12
    if (!q.has('cabs')) trafficOpts.cabs = Math.min(3, trafficOpts.count)
    if (!q.has('rank')) trafficOpts.rank = 0
  }
  const traffic = trafficOpts.on
    ? await addTraffic(world, {
        filesNear: (x, z, r) => walk ? ['park'] : roadKeys(...localToGeodetic(frame, [x, 0, z]).slice(0, 2), r),
        load: async (key) => {
          if (walk) return walk.districtRoads(world.londonMap.data)
          const first = firstFiles.get(key)
          firstFiles.delete(key)
          return (await (first ?? roadFile(key))).map((road) => ({
            ...road,
            points: road.points.map(([lon, lat]) => {
              const p = frame.toLocal(lon, lat)
              return [p[0], p[2]]
            }),
          }))
        },
        centre: [centre[0], centre[2]],
        roadY,
        scale: SCALE,
        options: trafficOpts,
        contact,
        toLocal: frame.toLocal,
        // the tunnels' levels (public/moglob/under.json, the compositor's below-ground layer reads the same file)
        underData: () => fetch(base + 'moglob/under.json').then((r) => (r.ok ? r.json() : null)),
      })
    : null
  if (traffic) {
    world.moglob.traffic = traffic
    declareSources(world, ['goose-vehicles'])
  }
  // the contact layer steps after Crumble, the people, the cars and the Parkie have moved this frame
  if (!walk) contact.start()

  // Credits: the Sources panel (engine/sources.js, docs/sources-and-credits-20261214.md).
  // The base set is WORLD_SOURCES.moglob; terrain adds its DEM, geoid and world relief.
  if (terrain) declareSources(world, ['copernicus-glo90', 'egm96', 'etopo2022'])

  // Scenes placed on the globe (the whale in Greenland Dock, the fox fight in Ken Wood): streamed in
  // near their anchors, no scene load. docs/multiverse-20261215.md, section 0a.
  const placed = attachPlaced(world, {
    entries: PLACED,
    globe,
    groundAt,
    ensureGround: (lon, lat) => terrain?.ensure(lon, lat).catch(() => {}),
    geoidAt: (lon, lat) => geoidAt(lon, lat),
    governor,
    sun,
  })
  world.moglob.placed = placed
  // Sample the current articulated fields after the placed actors advance.
  if (walk) contact.start()
  // The ground at lon, lat as a height for globe.point (metres above the frame zero), from the height data and the
  // geoid: right anywhere on the body. world.groundAt reads along frame y, which leans away from local up far from
  // Canary Wharf (16 degrees at Stromboli, so it read the ground about 200 m to one side).
  world.groundHeightAt = (lon, lat) => (terrain ? terrain.heightAt(lon, lat) + geoidAt(lon, lat) - (globe.frame.origin.h ?? 0) : null)

  const treeVP = new Matrix4(),
    treeDir = new Vector3(),
    metres = new Matrix4().makeScale(SCALE, SCALE, SCALE)
  // The fog is read each frame: the Night look replaces it (london.js setNight).
  // Over the water (world.waterAreas) the eye may go 8 m under the surface: the underwater view (finish fog).
  function inWater(q) {
    if (waterAt && !world.mirror?.on) return waterAt(q)
    return !!world.waterAreas?.(q).some((r) => q.x >= r[0] && q.x <= r[2] && q.z >= r[1] && q.z <= r[3])
  }
  const globeCam = globeCamera(globe, { fog: () => world.scene.fog, below: (q) => (inWater(q) ? 8 : 0) })
  world.moglob.globe = globeCam.state
  // Tools that move the camera (webmcp-world.js go_to) set up and limits before OrbitControls applies them.
  world.moglob.alignCamera = globeCam.update
  // The sun, sky and light for any place and instant (docs/sun-sky-20261214.md).
  // world.sunInstant (ms UTC) is set by set_time with an ISO 8601 instant and
  // cleared by a lighting name; at an instant the look follows the sun at the
  // looked-at point. A hand change of the look (the Night button) ends the instant.
  let autoLook = null,
    autoClock = null
  function updateSky(camera, controls) {
    const looks = world.looks ?? { day: world.preset, night: world.preset }
    const now = world.preset.night ? 'night' : 'day'
    // The look changed since the last frame, and not by set_time (which stores a new clock): by hand.
    if (world.sunInstant != null && autoLook && now !== autoLook && world.clock === autoClock) world.sunInstant = null
    const instant = world.sunInstant ?? null
    world.sky = globeSky({
      globe,
      eye: camera.position,
      target: controls?.target ?? camera.position,
      instant,
      preset: world.preset,
      day: looks.day,
      night: looks.night,
    })
    autoLook = null
    if (instant == null || !world.setNight) return
    const look = lookOf(world.sky.targetSunUp, now)
    if (look !== now) {
      world.setNight(look === 'night')
      if (world.clock) world.clock = { ...world.clock, look }
    }
    autoLook = look
    autoClock = world.clock
  }
  world.moglob.updateSky = updateSky
  // The XR loop calls it again with the head's pose (world-xr.js).
  world.updateSky = updateSky
  // Earth and Earth -1 (crs.js BODIES): Earth -1's geography is Earth's with the longitude negated (owner,
  // 2026-12-15: "imagine flipping that texture east-west so flying 'east' first ireland then you see atlantic").
  // Every layer (terrain, cells, roads, trees, traffic, crowds, characters, placed scenes) is drawn through one
  // reflection, the scene's matrix (earth-mirror.js bodyMirror: the plane of the prime meridian), so buildings are
  // real mirror buildings and nothing is copied; the camera, the controls, the compass and the sun are Earth -1's
  // own, not mirrored. The data and the simulations stay in Earth's frame ("data space"); what reads the eye in
  // data space gets it through world.mirror.toData. Whether Earth -1 is mirrored, glitched and deranged is story
  // state (earth-mirror.js, the earth1_* story variables; docs/multiverse-20261215.md sections 0d and 0h):
  // world.earth1 is the state applied now. A change while the world is open is applied at the darkest point of a
  // short dip (world.veil, the finish pass's exposure); a body change, a link or a first load apply it at once.
  // When the mirror turns on or off the person's camera is reflected with it: they stay at the same place.
  world.body = 'earth'
  const vars = world.storyVars ?? storyVars
  world.earth1 = earth1State(vars)
  world.veil = 0
  const dip = createDip()
  const R = new Matrix4().fromArray(bodyMirror(frame, SCALE))
  const RM = bodyMirror(frame, 1)
  const v3 = new Vector3()
  world.mirror = {
    on: false,
    matrix: R,
    /** A world-units point (Vector3 or [x, y, z]) seen on screen -> the same point in data space (in place for a Vector3). */
    toData(p) {
      if (!this.on) return p
      if (Array.isArray(p)) return v3.fromArray(p).applyMatrix4(R).toArray()
      return p.applyMatrix4(R)
    },
    /** The same for a point in frame metres ([x, y, z]): the tools' units. */
    toDataMetres(p) {
      return this.on ? applyAffine(RM, p) : p
    },
  }
  // the person's camera and orbit target, from the last stream update (reflected when the mirror turns)
  let lastCamera = null,
    lastControls = null
  function reflectCamera(camera, controls) {
    if (!camera) return
    const up = v3.copy(camera.position).add(camera.up).applyMatrix4(R)
    camera.position.applyMatrix4(R)
    camera.up.copy(up.sub(camera.position)).normalize()
    if (controls?.target) {
      controls.target.applyMatrix4(R)
      camera.lookAt(controls.target)
    }
    camera.updateMatrixWorld()
  }
  function applyMirror() {
    const on = mirroredFor(world.body, world.earth1)
    if (on === world.mirror.on) return
    world.mirror.on = on
    const scene = world.scene
    scene.matrixAutoUpdate = false
    if (on) scene.matrix.copy(R)
    else scene.matrix.identity()
    scene.matrixWorldNeedsUpdate = true
    scene.updateMatrixWorld(true)
    reflectCamera(lastCamera, lastControls)
    world.revision++
  }
  function applyBody() {
    // The rank's Parkie is deranged on Earth -1 until it is calmed (moglob-traffic.js bodies, parkie.js setBody).
    traffic?.parkie?.parkies.setBody(world.body === 'earth-1' && !world.earth1.calm ? 'earth-1' : 'earth')
    applyMirror()
    world.revision++
  }
  // The time of the last crossing to Earth -1 (performance.now() ms): the glitch runs for a minute after it
  // (earth-mirror.js glitchStrength, compositor-view.js finishFor). A link or go_to that opens Earth -1 counts.
  world.earth1Since = null
  world.setBody = (id) => {
    if (id !== 'earth' && id !== 'earth-1') throw Error('Unknown body ' + JSON.stringify(id) + ': earth or earth-1')
    if (id === 'earth-1' && world.body !== 'earth-1') world.earth1Since = performance.now()
    world.body = id
    world.earth1 = earth1State(vars)
    applyBody()
  }
  // The gateway (engine/gateway.js; docs/multiverse-20261215.md section 0h): Parkie 17 at the rank lets the person
  // through to the other Earth. The crossing is the dip (a fade to dark, the body changed at the darkest point, the
  // camera reflected with the geography: no flight, nothing seen turning; safe in a headset) and a Parkie line.
  // by: 'card' and 'tool' need the gate open (open with no story; while a story runs, once it sets parkie_gate);
  // 'story' is the story's own crossing. Resolves with the body when the change is applied.
  world.gateway = {
    open: () => gateOpen({ vars }),
    unit: () => traffic?.parkie?.parkies.units.find(isGatewayUnit) ?? null,
  }
  world.cross = (to = otherBody(world.body), { by = 'tool' } = {}) => {
    if (to !== 'earth' && to !== 'earth-1') return Promise.reject(Error('Unknown body ' + JSON.stringify(to) + ': earth or earth-1'))
    if (by !== 'story' && !world.gateway.open()) return Promise.reject(Error('The gate is shut: the story has not opened it yet (story variable parkie_gate).'))
    if (to === world.body && !dip.running) return Promise.resolve(to)
    return new Promise((done) => {
      dip.start(() => {
        world.setBody(to)
        const u = world.gateway.unit()
        const lines = GATE_LINES[to]
        if (u && traffic?.parkie) {
          traffic.parkie.parkies.say(u, lines[Math.floor(Math.random() * lines.length)])
          traffic.parkie.parkies.beep?.(to === 'earth-1' ? 'down' : 'up')
        }
        done(to)
      }, 'body')
      world.revision++
    })
  }
  const unwatchEarth1 = vars.on?.((name) => {
    if (!isEarth1Var(name)) return
    const apply = () => {
      world.earth1 = earth1State(vars)
      applyBody()
    }
    if (world.body !== 'earth-1') return apply()
    dip.start(apply)
    world.revision++
  })
  world.cleanup(() => unwatchEarth1?.())
  world.cleanup(() => {
    world.scene.matrix.identity()
    world.scene.matrixAutoUpdate = true
  })
  // A follow camera that works in data space (Crumble's street view): run it there and reflect the result back.
  const tracker = world.outing ?? world.crumble
  if (tracker?.camera?.follow) {
    const cam = tracker.camera
    const follow = cam.follow
    tracker.camera = Object.create(cam, {
      follow: {
        value(camera, controls) {
          if (!world.mirror.on) return follow.call(cam, camera, controls)
          reflectCamera(camera, controls)
          follow.call(cam, camera, controls)
          reflectCamera(camera, controls)
        },
      },
    })
  }
  if (world.outing) world.sceneCamera = tracker.camera
  // The ground under a point on screen (world units): the data's ground at the reflected point.
  const groundData = world.groundAt
  world.groundAt = (x, z) => {
    if (!world.mirror.on) return groundData(x, z)
    const p = v3.set(x, 0, z).applyMatrix4(R)
    const g = groundData(p.x, p.z)
    p.set(x, g, z).applyMatrix4(R)
    return groundData(p.x, p.z)
  }
  // The water areas and the under-water test take an eye on screen; their boxes are drawn mirrored.
  for (const key of ['waterAreas', 'underwater']) {
    const f = world[key]
    if (!f) continue
    world[key] = (eye) => {
      if (!world.mirror.on) return f(eye)
      const out = f(v3.copy(eye).applyMatrix4(R))
      if (key === 'underwater') return out
      return out.map((r) => {
        const a = v3.set(r[0], 0, r[1]).applyMatrix4(R).toArray(),
          b = v3.set(r[2], 0, r[3]).applyMatrix4(R).toArray()
        return [Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2])]
      })
    }
  }
  // The camera in data space (the reflected eye and view), for the layers that stream and simulate there.
  const dataCam = new PerspectiveCamera()
  function dataCamera(camera) {
    if (!world.mirror.on) return camera
    dataCam.copy(camera, false)
    camera.updateMatrixWorld()
    dataCam.matrixAutoUpdate = false
    dataCam.matrix.multiplyMatrices(R, camera.matrixWorld)
    dataCam.matrixWorld.copy(dataCam.matrix)
    dataCam.matrixWorldInverse.copy(dataCam.matrixWorld).invert()
    dataCam.position.setFromMatrixPosition(dataCam.matrixWorld)
    dataCam.userData = { real: camera }
    return dataCam
  }
  // Stream from whichever camera the player renders (window or XR spectator).
  let dipClock = null
  world.stream = {
    update(camera, controls) {
      lastCamera = camera
      lastControls = controls
      const now = performance.now()
      // Real time, at most 0.3 s a frame (a slow frame shortens the dip; the change still lands in the dark).
      const veil = dip.step(dipClock == null ? 0 : Math.min(0.3, (now - dipClock) / 1000))
      dipClock = dip.running ? now : null
      if (veil !== world.veil) {
        world.veil = veil
        world.revision++
      }
      globeCam.update(camera, controls)
      updateSky(camera, controls)
      const data = dataCamera(camera)
      placed.update(data)
      traffic?.view(data)
      const fov = (camera.fov ?? 50) * (Math.PI / 180)
      const height = globalThis.innerHeight || 800
      const K = height / (2 * Math.tan(fov / 2))
      const p = data.position
      streamer.update([p.x / SCALE, p.y / SCALE, p.z / SCALE], K)
      terrain?.update([p.x / SCALE, p.y / SCALE, p.z / SCALE], K)
      // After the layers chose their drawn sets, in the same frame.
      if (cellBatch?.update() | terrainBatch?.update()) world.revision++
      if (trees) {
        // Clip from layer metres: the camera's view-projection times the scene's matrix (the mirror) and the 0.1 root.
        camera.updateMatrixWorld?.()
        treeVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world.scene.matrix).multiply(metres)
        const dir = camera.getWorldDirection(treeDir)
        if (world.mirror.on) dir.transformDirection(R)
        trees.update([p.x / SCALE, p.y / SCALE, p.z / SCALE], treeVP, dir)
      }
    },
    reset() {},
  }

  // max: out to 21,000 km (orbit); free: the globe camera sets the tilt limit from altitudes.
  const wide = { min: 4, max: 2.1e6, near: 0.5, far: 9000, ground: 0.4, fov: 45, portraitZoom: 40, free: true }
  const viewpoints = [
    { label: 'Aerial', camera: [-420, 260, 520], target: [0, 4, 0], ...wide },
    { label: 'East', camera: [520, 120, -260], target: [-120, 6, 40], ...wide },
    ...view.viewpoints,
  ]
  if (street) viewpoints.unshift({ label: 'Street', ...street, far: 800 })
  return { ...viewpoints[0], viewpoints }
}

