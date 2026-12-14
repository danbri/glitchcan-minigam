// Regenerate the Voyager survey craft from its hull sections with node scripts/ship.mjs.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile } from 'node:fs/promises'

const ship = new T.Group()
ship.name = 'Voyager 07'
const paint = { name: 'Ceramic coating', roughness: 0.49, metalness: 0.08 }
const metal = { name: 'Titanium', roughness: 0.34, metalness: 0.43 }
const blue = { name: 'Plasma', emissive: 0x37dfff, emissiveIntensity: 2.2 }
const lamps = { name: 'Navigation', emissive: 0xff5005, emissiveIntensity: 2.5 }
const ice = 0xfcf4e6,
  tile = 0xcad4d4,
  vermilion = 0xf64909,
  rust = 0xb82a04,
  teal = 0x0b2332,
  graphite = 0x242c36,
  dark = 0x09101c,
  steel = 0x727d85
const groups = new Map()

// One mesh for each surface finish. Tint panels with vertex colours.
function panel(surface, hex, geo) {
  if (!groups.has(surface)) groups.set(surface, [])
  geo.deleteAttribute('uv')
  const rgba = new T.Color(hex)
  const rgb = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < rgb.length; i += 3) rgba.toArray(rgb, i)
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  groups.get(surface).push(geo.index ? geo.toNonIndexed() : geo)
}
function block(s, c, pos, size, angles = [0, 0, 0]) {
  const geo = new T.BoxGeometry(...size)
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles)))
  panel(s, c, geo.translate(...pos))
}
function duct(s, c, x, y, z, front, back, depth) {
  panel(s, c, new T.CylinderGeometry(back, front, depth, 24).rotateX(Math.PI / 2).translate(x, y, z))
}
function ring(s, c, x, y, z, r, thickness) {
  panel(s, c, new T.TorusGeometry(r, thickness, 4, 24).translate(x, y, z))
}

// Stitch flat-shaded, bevelled cross sections along the hull or an airfoil.
function loft(surface, c, sections, map, reverse = false) {
  const vertices = []
  const profile = [
    [0.57, 1],
    [1, 0.43],
    [1, -0.48],
    [0.68, -1],
    [-0.68, -1],
    [-1, -0.48],
    [-1, 0.43],
    [-0.57, 1],
  ]
  const rings = sections.map((row) => profile.map(([u, v]) => map(row, u, v)))
  function tri(a, b, c) {
    vertices.push(...a, ...(reverse ? c : b), ...(reverse ? b : c))
  }
  const front = rings[0],
    rear = rings.at(-1)
  for (let j = 1; j < front.length - 1; j++) {
    tri(front[0], front[j], front[j + 1])
    tri(rear[0], rear[j + 1], rear[j])
  }
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      tri(a[j], b[j], b[k])
      tri(a[j], b[k], a[k])
    }
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  panel(surface, c, geo)
}
// Each hull station is [z, y centre, half width, half height].
function hull(s, c, sections, x = 0) {
  loft(s, c, sections, ([z, y, w, h], u, v) => [x + w * u, y + h * v, z])
}

// Pressure hull, layered ceramic plates and flight deck.
hull(metal, graphite, [
  [-6.1, -0.14, 0.26, 0.16],
  [-4.6, -0.12, 0.75, 0.39],
  [-1.8, -0.07, 1.23, 0.73],
  [0.6, 0, 1.46, 0.74],
  [2.4, 0.08, 1.17, 0.63],
  [3.45, 0.15, 0.73, 0.43],
])
hull(paint, tile, [
  [-6.16, -0.16, 0.28, 0.1],
  [-4.25, -0.25, 0.84, 0.32],
  [-2, -0.37, 1.2, 0.41],
  [1, -0.48, 1.35, 0.39],
  [2.8, -0.19, 0.96, 0.4],
])
hull(paint, vermilion, [
  [-6.22, -0.06, 0.29, 0.086],
  [-5.64, 0.01, 0.49, 0.17],
])
hull(paint, ice, [
  [-5.61, 0.01, 0.5, 0.17],
  [-4.45, 0.07, 0.83, 0.27],
  [-3.05, 0.13, 1.03, 0.34],
])
hull(metal, teal, [
  [-4.47, 0.28, 0.72, 0.11],
  [-3.26, 0.63, 0.95, 0.45],
  [-2, 0.73, 0.94, 0.53],
  [-1.23, 0.61, 0.78, 0.23],
])
hull(paint, tile, [
  [-3.13, 0.63, 0.973, 0.49],
  [-3.03, 0.64, 0.973, 0.49],
])
hull(paint, ice, [
  [-2.35, 0.71, 0.99, 0.59],
  [-1.69, 0.65, 1.1, 0.6],
  [-0.93, 0.58, 1.26, 0.42],
])
hull(paint, vermilion, [
  [-0.9, 0.56, 1.26, 0.43],
  [-0.36, 0.52, 1.33, 0.39],
])
hull(paint, ice, [
  [-0.33, 0.5, 1.35, 0.4],
  [0.74, 0.43, 1.39, 0.37],
  [2, 0.45, 1.15, 0.32],
  [2.66, 0.42, 0.94, 0.23],
])
hull(paint, tile, [
  [2.7, 0.42, 0.93, 0.22],
  [3.46, 0.37, 0.76, 0.18],
])
hull(metal, steel, [
  [-1.87, 1.06, 0.12, 0.172],
  [-0.85, 0.96, 0.12, 0.098],
  [1.9, 0.68, 0.11, 0.097],
])
// Dorsal communications unit and aft heat exchanger.
block(metal, graphite, [0, 0.85, 1.3], [0.7, 0.15, 1.24])
for (let k = 0; k < 9; k++)
  block(metal, steel, [0, 0.94, 0.8 + 0.12 * k], [0.63, 0.08, 0.058], [-0.43, 0, 0])
block(paint, vermilion, [0, 0.62, 2.89], [0.46, 0.1, 0.57])
block(metal, dark, [0, 0.09, 3.46], [1.32, 0.45, 0.16])
for (let k = -4; k <= 4; k++) block(metal, steel, [k * 0.14, 0.08, 3.55], [0.056, 0.36, 0.06])
block(blue, ice, [0, 0.405, 3.49], [0.83, 0.053, 0.059])

for (const side of [-1, 1]) {
  // Swept wing and split, canted stabilizer. Each row is
  // [span, leading Z, trailing Z, thickness, rise].
  const wing = (surface, c, rows) =>
    loft(
      surface,
      c,
      rows,
      ([x, a, b, h, y], u, v) => [side * x, y + h * v, (a + b - u * (b - a)) / 2],
      side < 0,
    )
  const fin = (surface, c, rows) =>
    loft(
      surface,
      c,
      rows,
      ([y, a, b, w, x], u, v) => [side * (x + w * v), y, (a + b - u * (b - a)) / 2],
      side > 0,
    )
  wing(paint, ice, [
    [0.58, -3.66, 2.44, 0.4, -0.09],
    [1.87, -2.21, 2.5, 0.35, -0.09],
    [2.83, -0.68, 2.82, 0.18, -0.07],
    [3.83, 0.75, 3, 0.117, -0.01],
  ])
  wing(paint, vermilion, [
    [3.85, 0.78, 3, 0.115, -0.01],
    [4.37, 1.51, 3.18, 0.094, 0.05],
  ])
  wing(paint, ice, [
    [4.39, 1.54, 3.19, 0.092, 0.05],
    [5.13, 2.52, 3.34, 0.07, 0.17],
  ])
  wing(metal, graphite, [
    [5.135, 2.49, 3.39, 0.082, 0.17],
    [5.28, 2.57, 3.53, 0.087, 0.21],
  ])
  wing(paint, vermilion, [
    [5.17, 2.67, 3.51, 0.062, 0.22],
    [5.34, 3.05, 3.64, 0.048, 0.6],
  ])
  wing(metal, graphite, [
    [2.64, 2.62, 2.96, 0.092, -0.04],
    [4.36, 3.05, 3.37, 0.047, 0.057],
  ])
  wing(paint, tile, [
    [2.67, 2.95, 3.31, 0.061, -0.04],
    [4.21, 3.32, 3.51, 0.038, 0.043],
  ])
  block(lamps, ice, [side * 5.31, 0.56, 3.58], [0.09, 0.069, 0.17])
  fin(metal, graphite, [
    [0.13, -0.98, 2.52, 0.18, 1.25],
    [1.24, 0.71, 2.91, 0.069, 1.85],
    [2.43, 2.73, 3.41, 0.033, 2.49],
  ])
  fin(paint, ice, [
    [0.5, -0.55, 2.1, 0.174, 1.45],
    [1.93, 1.72, 2.89, 0.089, 2.23],
  ])
  fin(paint, rust, [
    [1.94, 1.74, 2.9, 0.09, 2.23],
    [2.03, 1.89, 2.96, 0.088, 2.28],
  ])
  fin(paint, vermilion, [
    [2.04, 1.9, 2.96, 0.087, 2.29],
    [2.51, 2.66, 3.37, 0.062, 2.54],
  ])
  block(lamps, ice, [side * 2.55, 2.51, 3.3], [0.08, 0.064, 0.19])
  fin(metal, steel, [
    [-1.05, 1.78, 2.58, 0.05, 1.71],
    [-0.17, 0.01, 2.32, 0.11, 1.17],
  ])
  hull(
    paint,
    ice,
    [
      [-3.89, 0.02, 0.041, 0.13],
      [-2.7, 0.05, 0.205, 0.34],
      [-1.2, 0.09, 0.31, 0.37],
      [0.31, 0.05, 0.33, 0.3],
    ],
    side * 1.02,
  )
  block(metal, graphite, [side * 1.1, 0.1, -2.11], [0.27, 0.32, 0.66])
  // Nose lights.
  block(blue, ice, [side * 0.31, 0.04, -6.07], [0.065, 0.067, 0.19])

  const x = side * 2.18
  // Turbine nacelle, compressor inlet and bypass bands.
  duct(metal, dark, x, 0, 0.62, 0.654, 0.664, 5.55)
  duct(paint, vermilion, x, 0, -2.19, 0.597, 0.734, 0.41)
  duct(metal, graphite, x, 0, -2.4, 0.535, 0.535, 0.04)
  ring(metal, steel, x, 0, -2.401, 0.548, 0.051)
  duct(metal, steel, x, 0, -2.47, 0.14, 0.23, 0.18)
  duct(paint, ice, x, 0, -1.27, 0.745, 0.84, 1.39)
  duct(paint, tile, x, 0, -0.12, 0.84, 0.87, 0.856)
  duct(paint, vermilion, x, 0, 0.613, 0.885, 0.872, 0.547)
  duct(paint, ice, x, 0, 1.445, 0.875, 0.838, 1.045)
  duct(metal, graphite, x, 0, 2.56, 0.793, 0.676, 1.196)
  for (let j = 0; j < 6; j++) ring(metal, steel, x, 0, 2.06 + j * 0.173, 0.79 - j * 0.018, 0.035)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    const bar = (s, c, r, z, size) =>
      block(s, c, [x - r * Math.sin(a), r * Math.cos(a), z], size, [0, 0, a])
    bar(paint, j % 3 ? tile : vermilion, 0.78, 2.48, [0.246, 0.116, 1.03])
    bar(metal, graphite, 0.863, 1.47, [0.12, 0.03, 0.53])
    bar(metal, steel, 0.722, 3.38, [0.117, 0.093, 0.59])
    bar(metal, graphite, 0.851, -0.25, [0.04, 0.053, 0.36])
  }
  // Thrust cone, segmented exhaust shield and ionized plume.
  duct(metal, steel, x, 0, 3.26, 0.665, 0.71, 0.54)
  duct(metal, graphite, x, 0, 3.69, 0.74, 0.64, 0.508)
  ring(metal, dark, x, 0, 3.94, 0.606, 0.065)
  duct(blue, ice, x, 0, 3.961, 0.55, 0.51, 0.119)
  ring(blue, ice, x, 0, 4.007, 0.498, 0.042)
  duct(metal, teal, x, 0, 4.016, 0.38, 0.38, 0.03)
  duct(blue, ice, x, 0, 4.047, 0.318, 0.279, 0.03)
  ring(blue, ice, x, 0, 3.52, 0.717, 0.019)
  block(metal, graphite, [x, 0.836, 1.36], [0.48, 0.07, 0.78])
  for (let j = 0; j < 5; j++)
    block(metal, steel, [x, 0.883, 1.03 + j * 0.16], [0.41, 0.067, 0.068], [-0.33, 0, 0])
}

for (const [surface, geometries] of groups) {
  const geometry = mergeVertices(mergeGeometries(geometries))
  const colors = geometry.attributes.color.array
  geometry.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      Uint8Array.from(colors, (v) => Math.round(255 * v)),
      3,
      true,
    ),
  )
  const material = new T.MeshStandardMaterial({ ...surface, vertexColors: true })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = surface.name
  ship.add(mesh)
}

// The exporter uses browser FileReader for packing the binary buffers.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const glb = await new GLTFExporter().parseAsync(ship, { binary: true })
const dir = new URL('../public/titan/', import.meta.url)
await mkdir(dir, { recursive: true })
await writeFile(new URL('voyager.glb', dir), new Uint8Array(glb))
