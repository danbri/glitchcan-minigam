// A compact derivative of londat/cwplans/docklands. See public/london/credits.txt.
import { pierView, pierLights } from './greenland-pier.js'
import { londonSplatKind, londonSplats, splatView } from './london-splats.js'
import { boundDistrictRanges, districtRanges } from './district-ranges.js'
import { londonContext } from './london-context.js'
import { movingSupports } from '../engine/moving-support.js'
import { stepSurface } from '../engine/step-surface.js'
import { wharfDetail } from './wharf-detail.js'
import * as THREE from 'three'
import { dressing, surface } from './londonLandscape.js'
import { facadeMaterial, layout, schedule, roofMaterial } from './londonFacade.js'
import { traffic } from './londonTraffic.js'
import { marketOptions, mountLanternMarket } from './lantern-market.js'
import { PODIUM, nightTable } from '../engine/night-windows.js'

const SCALE = 0.1 // world units per metre
const QUAY = 3.8
export const LONDON_HOLE = Object.freeze({ x0: -3000, x1: 2350, z0: -2000, z1: 2700, y: -2, ground: QUAY })

/** The londat local approximation to OSGB36, valid only within the district. */
export function projectLondon(geo, longitude, latitude, altitude = 0) {
  const u = longitude - geo.lon0,
    v = latitude - geo.lat0
  const project = (c) => c[0] + c[1] * u + c[2] * v + c[3] * u * v + c[4] * u * u + c[5] * v * v
  return [project(geo.x) * SCALE, altitude * SCALE, project(geo.z) * SCALE]
}

// Map arrays contain absolute x,z coordinates in decimetres, north along -Z.
function ring(raw) {
  const points = []
  for (let i = 0; i < raw.length; i += 2) points.push(new THREE.Vector2(raw[i] / 10, raw[i + 1] / 10))
  return points
}

// One indexed draw per surface type. Facade coordinates and attributes are flat
// along each wall, so podiums, balconies and office floors need no extra meshes.
class Batch {
  positions = []
  indices = []
  colors = []
  features = []

  vertex(x, y, z, tint, data) {
    this.positions.push(x, y, z)
    this.colors.push(tint.r, tint.g, tint.b)
    if (data) this.features.push(...data)
  }

  fill([outline, ...holes], height, color) {
    const offset = this.positions.length / 3
    const triangles = THREE.ShapeUtils.triangulateShape(outline, holes)
    for (const path of [outline, ...holes]) for (const p of path) this.vertex(p.x, height, p.y, color)
    for (const [a, b, c] of triangles) this.indices.push(offset + a, offset + c, offset + b)
  }

  quad(a, b, c, d, color, features) {
    const i = this.positions.length / 3
    this.vertex(...a, color, features?.[0])
    this.vertex(...b, color, features?.[1])
    this.vertex(...c, color, features?.[2])
    this.vertex(...d, color, features?.[3])
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    if (this.features.length)
      geo.setAttribute('wall', new THREE.Float32BufferAttribute(this.features, 4))
    if (this.indices.length) geo.setIndex(this.indices)
    return geo
  }

  mesh() {
    return new THREE.Mesh(
      this.geometry(),
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
    )
  }
}

function edges(path, fn, closed = true) {
  for (let i = 0; i < path.length - (closed ? 0 : 1); ++i) {
    const a = path[i],
      b = path[(i + 1) % path.length],
      length = a.distanceTo(b)
    if (length > 0) fn(a, b, length)
  }
}

function waterfront(data, sky, sun, night, outerGround = true) {
  const land = new Batch()
  const markers = []
  const ground = new THREE.Color('#434553'),
    wall = new THREE.Color('#594d4b')
  const green = new THREE.Color('#384c39'),
    lamp = new THREE.Color(3.9, 1.7, 0.48)
  const road = new THREE.Color('#403e44')
  // The source is a clipped district. Continue land beneath the distant fog
  // outside the extract rather than exposing the water reflector to the horizon.
  function groundPatch(x0, z0, x1, z1) {
    const y = QUAY - 0.3
    land.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], ground)
  }
  // A terrain layer (engine/terrain.js, #moglob) draws the ground outside the extract instead.
  if (outerGround) {
    groundPatch(-6900, -6900, 6900, -2000)
    groundPatch(-6900, 2700, 6900, 6900)
    groundPatch(-6900, -2000, -3000, 2700)
    groundPatch(2350, -2000, 6900, 2700)
  }
  function panel(type, a, b, c, d, tint, len, low, high) {
    const start = land.positions.length / 3
    land.quad(a, b, c, d, tint)
    while (markers.length < start * 3) markers.push(0, 0, 0)
    markers.push(type, 0, low, type, 0, high, type, len, high, type, len, low)
  }
  for (const poly of data.land) {
    const paths = poly.map(ring)
    land.fill(paths, QUAY, ground)
    for (const path of paths)
      edges(path, (a, b, len) => {
        panel(1, [a.x, -3, a.y], [a.x, QUAY, a.y], [b.x, QUAY, b.y], [b.x, -3, b.y], wall, len, -3, QUAY)
        for (let d = 7; night && d < len; d += 14) {
          const p = a.clone().lerp(b, d / len)
          if (p.length() < 1300) night.vertex(p.x, QUAY + 2, p.y, lamp)
        }
      })
  }
  for (const park of data.parks) land.fill(park.map(ring), QUAY + 0.09, green)
  for (const [bridge, path] of data.roads) {
    const h = QUAY + (bridge ? 4 : 0.18)
    edges(
      ring(path),
      (a, b, len) => {
        const dx = ((b.y - a.y) * 3) / len,
          dz = ((a.x - b.x) * 3) / len
        panel(
          2,
          [a.x + dx, h, a.y + dz],
          [a.x - dx, h, a.y - dz],
          [b.x - dx, h, b.y - dz],
          [b.x + dx, h, b.y + dz],
          road,
          len,
          -3,
          3,
        )
        for (let d = 18; night && d < len; d += 32) {
          const p = a.clone().lerp(b, d / len)
          night.vertex(p.x + dx, h + 3, p.y + dz, lamp)
        }
      },
      false,
    )
  }
  const tile = land.mesh()
  tile.geometry.setAttribute('paving', new THREE.Float32BufferAttribute(markers, 3))
  surface(tile, data, sky, sun)
  return tile
}

// Keep each building whole in both the eye and light frusta. The wall and window
// attributes stay in map order. Only the index lists follow the spatial grid.
export function towerGeometry(data, sun, ranged, lamps = new Batch(), night = null) {
  const wallCells = ranged && districtRanges(125)
  const roofCells = ranged && districtRanges(125)
  const panels = []
  const facades = new Batch(),
    roofs = new Batch()
  const colors = [
    '#427088',
    '#345473',
    '#32607a',
    '#44778b',
    '#395673',
    '#48617b',
    '#456881',
    '#726560',
  ].map((s) => new THREE.Color(s))
  const beacon = new THREE.Color(0.6, 0.018, 0.012),
    gold = new THREE.Color(2, 1, 0.4)
  if (night) night.drawn = []
  for (const [row, [height, min, mapFloors, style, outline]] of data.buildings.entries()) {
    // The night-use table (night-windows.js): the use code in 64ths in the
    // fraction of panel.w (gpu-facade.js ldnNightWindows), and OSM building:levels
    // where map.json has no floor count.
    const record = night?.map(row)
    const floors = mapFloors || record?.levels || 0
    const useFraction = record ? (1 + record.use + (record.podium ? PODIUM : 0)) / 64 : 0
    const points = ring(outline)
    const center = points.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(points.length)
    if (ranged) {
      roofs.indices = roofCells.indicesAt(center.x, center.y, false)
      if (style !== 'spire') facades.indices = wallCells.indicesAt(center.x, center.y, false)
    }
    const top = QUAY + height,
      bottom = QUAY + min - 0.1
    const seed = Math.abs(Math.floor(center.x * 43 + center.y * 197))
    const tint = colors[seed % (height > 60 ? 7 : 8)]
    if (style === 'spire') {
      // One Canada Square's 25 m crowned pyramid sits on the 210 m upper tier.
      edges(points, (a, b) => {
        const l = 0.5 + (0.5 * Math.abs(a.x - b.x)) / a.distanceTo(b)
        roofs.quad(
          [a.x, top - 25, a.y],
          [b.x, top - 25, b.y],
          [center.x, top, center.y],
          [center.x, top, center.y],
          new THREE.Color(0.28 * l, 0.39 * l, 0.48 * l),
        )
      })
      lamps.vertex(center.x, top + 1, center.y, beacon)
      continue
    }
    roofs.fill([points], top, tint.clone().multiplyScalar(0.8))
    const { kind, levels, seed: block, levelsFromData } = schedule(center.x, center.y, height, min, floors, style)
    // What the night windows draw, for features_at (night-windows.js nightFacts).
    if (night)
      night.drawn[row] = {
        floors: levels,
        floorHeight: (height - min) / levels,
        use: record?.use ?? 0,
        podium: !!record?.podium,
        type: record?.type ?? null,
        floorsFrom: levelsFromData
          ? mapFloors
            ? 'OSM building:levels or Wikidata P1101 (map.json, via londat area.js)'
            : record?.levelsFrom
          : 'typed default (3.15 m a floor for homes and blocks under 35 m, 4.05 m for towers)',
      }
    let section = 0
    edges(points, (a, b, len) => {
      const { columns } = layout(len, kind)
      const dir = Math.atan2((b.y - a.y) / len, (a.x - b.x) / len)
      const info = (u, v) => [u, v, dir, kind]
      const wallSeed = (section++ * 41 + seed) % 101
      for (let i = 0; i < 4; i++) panels.push(columns, levels, block, wallSeed + useFraction)
      facades.quad([a.x, bottom, a.y], [b.x, bottom, b.y], [b.x, top, b.y], [a.x, top, a.y], tint, [
        info(0, 0),
        info(columns, 0),
        info(columns, levels),
        info(0, levels),
      ])
      if (height > 105 && len > 15) lamps.vertex(a.x, top + 0.7, a.y, beacon)
      if (sun[1] < 0.2 && height > 40 && len > 36) lamps.vertex(a.x, top - 0.6, a.y, gold)
    })
  }
  // One Canada Square's crown (the spire row) has no windows: features_at there
  // reports the tower under it (the tallest facade row within 20 m of its centre).
  if (night)
    data.buildings.forEach(([h, , , style, outline], row) => {
      if (style !== 'spire') return
      const c = ring(outline).reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(outline.length / 2)
      let best = null
      data.buildings.forEach(([h2, , , s2, o2], j) => {
        if (s2 === 'spire' || !night.drawn[j] || (best && h2 <= data.buildings[best][0])) return
        const d = ring(o2).reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(o2.length / 2)
        if (d.distanceTo(c) < 20) best = j
      })
      if (best != null) night.drawn[row] = night.drawn[best]
    })
  const walls = facades.geometry(), tops = roofs.geometry()
  walls.setAttribute('panel', new THREE.Float32BufferAttribute(panels, 4))
  if (ranged) {
    wallCells.finish(walls, 3)
    roofCells.finish(tops, 3)
    boundDistrictRanges(walls)
    boundDistrictRanges(tops)
  }
  return { walls, tops }
}

function towers(data, lamps, sky, sun, rooftops, night, ranged) {
  const blocks = new THREE.Group()
  if (!rooftops) blocks.add(dressing(data))
  const { walls, tops } = towerGeometry(data, sun, ranged, lamps, night)
  blocks.add(
    new THREE.Mesh(tops, roofMaterial(sun, data)),
    new THREE.Mesh(walls, facadeMaterial(data, sky, sun)),
  )
  return blocks
}

function lights(batch) {
  return new THREE.Points(
    batch.geometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: `
      varying vec3 lit;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        lit=color*smoothstep(-190.,-60.,pos.z);
        gl_PointSize=clamp(470./max(-pos.z,1.),2.,18.);
        gl_Position=projectionMatrix*pos;
      }`,
      fragmentShader: `
      varying vec3 lit;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float r=dot(p,p);
        gl_FragColor=vec4(lit,(exp(-26.*r)+.12*exp(-4.*r)));
      }`,
    }),
  )
}

/** Convert local point features into labels in world space. */
export function londonPins(geo, collection) {
  const pins = []
  for (const { geometry, properties } of collection.features) {
    if (geometry?.type !== 'Point') continue
    const [longitude, latitude] = geometry.coordinates
    const { title, detail = '', anchorM = QUAY } = properties ?? {}
    if (!title || ![longitude, latitude, anchorM].every(Number.isFinite)) continue
    const position = projectLondon(geo, longitude, latitude, anchorM)
    if (Math.hypot(position[0], position[2]) > 185) continue
    pins.push({ title: String(title), detail: String(detail), position })
  }
  return pins
}

async function loadFile(filename) {
  const response = await fetch(import.meta.env.BASE_URL + 'london/' + filename)
  if (!response.ok) throw new Error('Docklands ' + filename + ' unavailable (' + response.status + ')')
  return response.json()
}

export async function london(
  world,
  sun = [0.77, 0.43, -0.67],
  night = false,
  rooftops = false,
  { outerGround = true, drawScale = null, footways = false } = {},
) {
  const { add, animate, pin, scene } = world
  const photo = import.meta.env.BASE_URL + 'london/rgb2008.jpg'
  const [data, landmarks, aerial, context, nightUse] = await Promise.all([
    loadFile('map.json'),
    loadFile('landmarks.geojson'),
    new THREE.TextureLoader().loadAsync(window.meridianResource?.(photo) ?? photo),
    loadFile('context.json'),
    // Use and floors of each model building for the night windows (scripts/build-night-use.mjs).
    loadFile('night-use.json').catch((error) => {
      console.warn('Night windows without data', error)
      return null
    }),
  ])
  const nightUseTable = nightTable(nightUse)
  // The footprints the world draws, for the knowledge graph (engine/kg-world.js),
  // and the night-use table (features_at reports floors and use from it).
  world.londonMap = { data, context, night: nightUseTable, bounds: LONDON_HOLE, scale: SCALE }
  aerial.flipY = false
  aerial.colorSpace = THREE.SRGBColorSpace
  aerial.userData.aerial = true
  world.aerial = aerial
  world.cleanup(() => aerial.dispose())
  function layer(id, object) {
    object.scale.setScalar(SCALE)
    add(id, object)
  }
  const lamps = new Batch()
  const quayLights = new Batch()
  layer('land', waterfront(data, scene?.background, sun, quayLights, outerGround))
  const city = towers(data, lamps, scene?.background, sun, rooftops, nightUseTable, !!drawScale)
  const reach = (metres) => drawScale && (() => {
    const f = drawScale()
    return f > 1 ? (metres * SCALE) / f : Infinity
  })
  city.add(lights(lamps), londonContext(context, reach(4000)))
  const detail = pierLights(data)
  const waterfrontLights = lights(quayLights)
  waterfrontLights.userData.quay = true
  detail.add(waterfrontLights)
  city.add(detail)
  const day = world.preset
  const afterDark = {
    ...day,
    night: true,
    sun: [0.77, -0.34, -0.67],
    fog: ['#303542', 130, 492],
    deep: '#070b12',
    light: 0.035,
    ambient: 0.072,
    top: [0.054, 0.064, 0.095],
    middle: [0.128, 0.15, 0.198],
    horizon: [0.189, 0.196, 0.224],
  }
  // Both looks, for worlds that blend them (sun-sky.js: Moglob at an instant).
  world.looks = { day, night: afterDark }
  world.setNight = (lit) => {
    detail.visible = lit
    world.preset = lit ? afterDark : day
    world.scene.fog = new THREE.Fog(...world.preset.fog)
    world.revision++
  }
  world.setNight(night)
  layer('buildings', city)
  if (footways && !rooftops) world.footways = stepSurface()
  layer('wharfDetail', wharfDetail(data, rooftops, reach(1100), world.footways))
  world.supports = movingSupports()
  layer('traffic', traffic(animate,world.supports))
  for (const label of londonPins(data.geo, landmarks)) pin({ ...label, layer: 'buildings' })
  const viewpoints = [
    { label: 'Skyline', camera: [-104, 20, -18], target: [0, 7.6, 1] },
    { label: 'Aerial', camera: [-67, 68, -84], target: [0, 5, 1] },
    { label: 'River', camera: [-127, 11, 10], target: [0, 6, 0] },
  ].map((v) => ({ ...v, min: 4, max: 214, near: 0.08, ground: 0.4, fov: 37, portraitZoom: 28 }))
  viewpoints.push({ ...pierView(data), label: 'Greenland Pier' })
  // The shared characters in a lantern market in Jubilee Park: ?chars=<n> (docs/characters-20261215.md)
  const market = !rooftops && marketOptions()
  if (market) {
    const { viewpoint, aisle } = mountLanternMarket(world, market)
    viewpoints.push(viewpoint, aisle)
  }
  const kind = !rooftops && londonSplatKind(globalThis.location?.hash)
  if (kind) {
    const index = await loadFile('splats/index.json')
    world.splatTiles = await londonSplats(world, kind, SCALE, QUAY, index)
    viewpoints.push(splatView)
    return { ...splatView, viewpoints }
  }
  return { ...viewpoints[night ? 3 : 0], viewpoints }
}
