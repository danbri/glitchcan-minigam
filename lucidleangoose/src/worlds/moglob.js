// #moglob: the first convergence step. Moglob's building cells stream around
// the Docklands model (the London world), Moglob's road data gives Crumble a
// walking loop, and all share one frame: the Docklands model frame in metres
// (x grid east, y above ODN, z grid south), shown at 0.1 world unit a metre.
// Plan: docs/convergence-plan-20261214.md. Credits: public/moglob/cells.json.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Color } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DOCKLANDS, localFrame } from '../engine/geo-frame.js'
import { london } from './london.js'
import { startCrumble } from './crumble.js'
import { loopRoute } from './patrol-route.js'
import { cellStreamer, tileRoot } from './moglob-cells.js'
import { decodeRoads, roadGraph, roadKeys, walkingLoop } from './moglob-roads.js'

const SCALE = 0.1
export const MOGLOB_TILES = 'https://moglob.github.io/'
// Canary Wharf, beside One Canada Square (the model origin).
const SITE = { lon: -0.0195, lat: 51.5049 }
const STREET_Y = 3.98 // metres: the London world's road surface (quay 3.8 m + 0.18 m)

/** Options from the route hash: ?tiles=<root or repo URL>&sse=<px>&budget=<vertices>. */
export function moglobOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const lite = q.has('lite') || /OculusBrowser|Quest/.test(globalThis.navigator?.userAgent ?? '')
  return {
    tiles: tileRoot(q.get('tiles') || MOGLOB_TILES),
    maxSSE: Number(q.get('sse')) || (lite ? 48 : 24),
    maxVertices: Number(q.get('budget')) || (lite ? 400_000 : 1_500_000),
    view: q.get('view') || 'street',
  }
}

/** The repository that holds a level-11 road file: the one of its level-8 cell. */
export function roadRepo(key, index) {
  const [, x, y] = key.split('-').map(Number)
  const parent = '8-' + Math.floor(x / 8) + '-' + Math.floor(y / 8)
  return index.cells.find((c) => c[0] === parent)?.[1] ?? null
}

// Thin ribbons a little above the London roads: Moglob's network in amber.
function roadRibbons(roads, toLocal, centre, radius) {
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
      const y = STREET_Y + 0.12
      const quad = [
        [a[0] + nx, y, a[2] + nz],
        [a[0] - nx, y, a[2] - nz],
        [b[0] - nx, y, b[2] - nz],
        [a[0] + nx, y, a[2] + nz],
        [b[0] - nx, y, b[2] - nz],
        [b[0] + nx, y, b[2] + nz],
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
  return mesh
}

function creditLine(text) {
  const doc = globalThis.document
  if (!doc?.body) return () => {}
  const el = doc.createElement('div')
  el.className = 'moglob-credit'
  el.style.cssText =
    'position:fixed;left:1.1rem;top:4.4rem;max-width:min(30rem,70vw);font:10px/1.25 system-ui,sans-serif;color:#f4f6f8;text-shadow:0 1px 2px #000a;z-index:5;pointer-events:none'
  el.textContent = text
  doc.body.append(el)
  return () => el.remove()
}

export async function moglob(world, sun) {
  const base = import.meta.env?.BASE_URL ?? '/'
  const options = moglobOptions()
  // The Docklands model draws every building inside the model box; the cells
  // leave those out (londat build-cell-tiles.mjs --exclude docklands).
  const view = await london(world, sun)
  const frame = localFrame(DOCKLANDS)
  const index = await fetch(base + 'moglob/cells.json').then((r) => r.json())
  const loader = new GLTFLoader()
  const streamer = cellStreamer({
    base: options.tiles,
    cells: index.cells.map(([key, repo]) => ({ key, repo })),
    frame,
    maxSSE: options.maxSSE,
    maxVertices: options.maxVertices,
    parse: (buffer) => loader.parseAsync(buffer, '').then((gltf) => gltf.scene),
    onChange: () => world.revision++,
  })
  const cells = new Group()
  cells.scale.setScalar(SCALE)
  cells.add(streamer.root)
  world.add('moglobCells', cells)
  world.moglob = { streamer, options, frame }
  world.cleanup(() => streamer.dispose())

  // Roads near the site, from the repository of their level-8 cell.
  const centre = frame.toLocal(SITE.lon, SITE.lat)
  const files = await Promise.all(
    roadKeys(SITE.lon, SITE.lat, 900).map(async (key) => {
      const repo = roadRepo(key, index)
      if (!repo) return []
      const r = await fetch(options.tiles + repo + '/data/roads/' + key + '.json')
      return r.ok ? decodeRoads(await r.json()) : []
    }),
  )
  const roads = files.flat()
  const graph = roadGraph(roads, frame.toLocal, { near: [centre[0], centre[2]], radius: 900 })
  const loop = walkingLoop(graph, [centre[0], centre[2]])
  const ribbons = new Group()
  ribbons.scale.setScalar(SCALE)
  ribbons.add(roadRibbons(roads, frame.toLocal, [centre[0], centre[2]], 1200))
  world.add('moglobRoads', ribbons)
  world.moglob.loop = loop

  let street = null
  if (loop) {
    street = startCrumble(world, undefined, undefined, { route: loopRoute(loop.points, STREET_Y) })
    // Other views keep Crumble walking but leave the camera free.
    if (options.view !== 'street' && options.view !== 'bramble') {
      const camera = world.crumble.camera
      world.crumble.camera = Object.create(camera, { follow: { value: () => {} } })
    }
  }

  world.cleanup(
    creditLine(
      'Moglob cells and roads: © OpenStreetMap contributors, Overture Maps Foundation, Microsoft (ODbL 1.0); ' +
        'heights GHS-BUILT-H © European Union, JRC (CC BY 4.0). Docklands model: © OpenStreetMap contributors (ODbL 1.0); ' +
        'aerial 2007–08 © Environment Agency (OGL v3.0).',
    ),
  )

  // Stream from whichever camera the player renders (window or XR spectator).
  world.stream = {
    update(camera) {
      const fov = (camera.fov ?? 50) * (Math.PI / 180)
      const height = globalThis.innerHeight || 800
      const K = height / (2 * Math.tan(fov / 2))
      const p = camera.position
      streamer.update([p.x / SCALE, p.y / SCALE, p.z / SCALE], K)
    },
    reset() {},
  }

  const wide = { min: 4, max: 3200, near: 0.5, far: 9000, ground: 0.4, fov: 45, portraitZoom: 40 }
  const viewpoints = [
    { label: 'Aerial', camera: [-420, 260, 520], target: [0, 4, 0], ...wide },
    { label: 'East', camera: [520, 120, -260], target: [-120, 6, 40], ...wide },
    ...view.viewpoints,
  ]
  if (street) viewpoints.unshift({ label: 'Street', ...street, far: 800 })
  return { ...viewpoints[0], viewpoints }
}

