import { Vector3 } from 'three'
import { fromLucid } from './sdf-lucid.js'
import { compileSDF } from './sdf-graph.js'

// Shot list for the public Lucid gallery. The same asset can be opened as
// a file, so these are keyed by original title rather than its URL. Distances
// and target offsets are in scene units. Angles are in radians from +Z and
// above the horizon respectively. The targets leave room for animated motion.
// Infinite fields have no finite bounding sphere. Aim for a few representative
// cells with enough elevation to keep the eye outside the repeated objects.
//
// [distance, azimuth, elevation, targetY, targetZ, targetX, portraitZoom]
const views = {
  'Parametric Humpback Whale': [27.9, -0.99, 0.71, -0.15, 1.45, 0, 56],
  'Humpback Whale': [27.9, -0.99, 0.71, -0.15, 1.45, 0, 56],
  'Ball Chain Pendulum': [8.5, 0.12, 0.06, 0.16, 0, 0, 14],
  'Breathing Torus': [4.8, 0.36, 0.68],
  'Orbital System': [4.12, 0.25, 0.56],
  'Pulsing Sphere': [4.45, 0.35, 0.3],
  'Walk Cycle (Rig)': [3.25, -0.89, 0.22, -0.19, 0.15],
  'Walk Cycle Test': [3.6, -0.89, 0.22, -0.22, 0.14],
  'Cobra vs Invaders': [9.5, 0.39, 0.39, 0.2],
  Draggo: [5, -0.63, 0.47, 0.12],
  'Dragon B2-H2 Restore': [6.6, 0.52, 0.26, 0.46, 0, 0.43, 43],
  'Organic Scaly Draggo': [5.85, -0.74, 0.38, 0.55],
  'Ignis Drake': [14.9, -0.94, 0.29, 2.05, -0.45, 0, 45],
  'Solaris Drake': [6.2, -0.53, 0.43, 0.85, 0, 0, 45],
  'Imported Dragon': [8.4, -0.78, 0.35, -0.1, 0.12],
  'Hippo v1': [4.95, -0.76, 0.26, -0.13, 0.42],
  'Distance Field Invaders': [5.7, 0.1, 0.18, 0, 0, 0, 45],
  'Pink Elephant': [5.85, -0.69, 0.27, -0.18, 0.5],
  Puppy: [4.05, -0.64, 0.28, -0.07, 0.33],
  'Radial Invaders': [7.4, 0.04, 0.69],
  Snowman: [4, 0.34, 0.14, 0.28],
  'Spirit Creatures': [3.5, 0.02, 0.02],
  'Fearsome Wolf': [8.15, -0.85, 0.25, 0.66, 0.71, 0, 43],
  'Chunky Animals': [11.5, -0.35, 0.29, -0.18, 0.25, 0, 55],
  'Chunky Parametric': [16.3, -0.15, 0.5, -0.26, 1, 0, 54],
  'Nested CSG': [6.1, 0.18, 0.2, 0, 0, 0, 46],
  'CSG Operations': [8.4, 0.08, 0.22, 0, 0, 0, 48],
  'Ref Parameter Overrides Demo': [5.3, 0.22, 0.26, 0.55, 0, 0, 43],
  'Smooth Intersect Demo': [5.8, 0.24, 0.23, 0, 0, 0, 45],
  'Smooth Union': [5.9, 0.2, 0.12, 0.18, 0.2, 0, 52],
  'Box & Torus Subtract': [5.05, 0.62, 0.41, -0.18],
  'Alien Planet': [4, 0.14, 0.24, 0.54, 0, 0.2],
  'Custom GLSL': [2.5, 0.54, 0.4],
  'Glowing Orb': [3.55, 0.33, 0.19, 0.5],
  'Rocky Asteroid': [4.2, 0.6, 0.21, 0.54],
  'Conic Sections': [4.4, 0.72, -0.55, 1.3],
  Celly: [3.85, 0.27, 0.31],
  'Flower Meadow': [2.6, 0.34, 0.38, -0.24],
  'Poppy Field': [3.25, 0.36, 0.6, 1.05],
  'Single Sunflower': [0.85, 0.42, 0.52, 0.26],
  'Sunflower Field (Fixed)': [5.5, -0.13, 0.22, -0.06],
  'Sunflower Field': [5.1, 0.1, 0.16, 0.34],
  Sunflower: [3, 0.28, 0.18, 0.05],
  'Box minus Torus': [4.45, 0.7, 0.6, -0.15],
  'Cylinder Array': [4.4, 0.48, 0.5, -0.1],
  'Pillar Table': [10.3, 0.61, 0.47, 0.18],
  'Bouncing Ball': [9.3, 0.5, 0.27, 0.98, 0, 0, 18],
  'Rotated Boxes': [3.05, 0.28, 0.43, -0.2],
  'Simple Table': [4.25, 0.54, 0.37, -0.1],
  'Infinite Field': [5.1, 0.56, 0.38],
  'Mirror Symmetry': [5.1, 0.38, 0.79],
  'Radial Flower': [3.65, 0.42, 1.08],
  'Bouncing Balls': [8.7, 0.42, 0.43, 0.74, 0, 0, 45],
  'Obstacle Walk': [10.5, -1.14, 0.38, -0.21, 1.45, 0, 52],
  'Bouncy Quadruped': [5.5, -0.85, 0.24, 0.42],
  'Chunky Walk': [3.75, -0.88, 0.26, -0.07, 0.13],
  'Walk Cycle + Physics': [3.75, -0.88, 0.26, -0.07, 0.13],
  'Capsule Demo': [4.42, 0.2, 0.4, 0.05, 0, 0, 43],
  'Primitives Catalogue': [5.2, 0.17, 0.29, 0.36, 0, 0, 54],
  'Ellipsoid Demo': [5.35, 0.22, 0.19, 0, 0, 0, 47],
  'Cobra Mk III': [3.3, -2.45, 0.53, 0, 0, 0, 44],
  'Elite Wireframe': [3.6, -0.53, 0.52],
  'Div Expression Test': [13.6, 0.07, 0.13, 0, 0, 0, 50],
  'Physical Constraints Tutorial': [5, 0.2, 0.28, 0.81, 0, 1.03],
  'Expressions & Animation': [3.7, 0.26, 0.35, 0.5, 0, 0, 44],
  'Grouping & Hierarchy': [3.1, -0.49, 0.25, 0.5],
  'Material & Emission': [4.3, 0.2, 0.23, 0.2, 0, 0, 46],
  'Modifiers: Round & Shell': [4.5, 0.29, 0.25, 0.5, 0, 0, 46],
  'Artist Mannequin': [3.35, 0.4, 0.16, 0.85, 0, 0, 20],
  'Rotation Methods': [6.25, 0.2, 0.23, 0.16, 0, 0, 47],
  'Transforms Tutorial': [5.25, 0.25, 0.3, 0.12],
}

// A custom Lucid camera takes precedence over art direction. Only apply a
// shot if the source still has the original distance, theta, phi, target Y/Z.
// Built-in scenes with no saved camera can also be given an explicit one.
const originalCameras = {
  'Parametric Humpback Whale': [42, 0.3, 0.35],
  'Humpback Whale': [42, 0.3, 0.35],
  'Ball Chain Pendulum': [8, 0.15, 0.35, -1.0],
  'Walk Cycle (Rig)': [4, 0.3, 0.3],
  'Walk Cycle Test': [6, 0.3, 0.3],
  'Cobra vs Invaders': [8.0, 0.0, 0.6],
  Draggo: [6, 0.3, 0.25],
  'Organic Scaly Draggo': [6, 0.35, 0.3, 0.4, 0.4],
  'Ignis Drake': [12, 0.5, 0.3, 1.5],
  'Solaris Drake': [7, 0.4, 0.25, 0.6],
  'Imported Dragon': [9, 0.5, 0.25],
  'Hippo v1': [8, 0.4, 0.35],
  'Pink Elephant': [14, 0.3, 0.35],
  Puppy: [8, 0.25, 0.3],
  Snowman: [5, 0.3, 0.5, 0.4],
  'Fearsome Wolf': [12, 0.25, 0.3, 0.5],
  'Chunky Animals': [10, 0.2, 0.3],
  'Chunky Parametric': [14, 0.15, 0.35],
  'Ref Parameter Overrides Demo': [8, 0.3, 0.4, 0.5],
  'Smooth Intersect Demo': [5, 0.3, 0.4],
  'Conic Sections': [5, 0.4, 0.5, 0.3],
  Celly: [5, 0.2, 0.3],
  'Pillar Table': [7, 0.5, 1.1, 1],
  'Bouncing Ball': [8, 0.5, 0.8],
  'Obstacle Walk': [8, 0.2, 0.4],
  'Bouncy Quadruped': [5, 0.2, 0.35],
  'Chunky Walk': [5, 0.3, 0.3],
  'Walk Cycle + Physics': [5, 0.3, 0.3],
  'Physical Constraints Tutorial': [8, 0.4, 0.3, 0.5],
  'Artist Mannequin': [6, 0.2, 0.3, 0.5],
}

function hasOriginalCamera(title, source) {
  if (!source) return true
  if (!Object.hasOwn(originalCameras, title)) return false
  const [distance, theta, phi, y = 0, z = 0] = originalCameras[title]
  const [tx, ty, tz] = Array.isArray(source.target) ? source.target : [0, 0, 0]
  return (
    distance === source.distance &&
    theta === source.theta &&
    phi === source.phi &&
    tx === 0 &&
    ty === y &&
    tz === z
  )
}

const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback)

function autoFrame(doc) {
  const source = doc.camera ?? {}
  let distance = 5
  const center = new Vector3()
  if (!Number.isFinite(source.distance)) {
    // For custom finite fields use the same conservative bounds as the
    // portable SDF compiler. Procedural / infinite scenes need a default.
    try {
      const { bounds } = compileSDF(fromLucid(doc))
      const extent = bounds.getSize(new Vector3()).length()
      if (Number.isFinite(extent) && extent > 0) {
        distance = extent * 1.5
        bounds.getCenter(center)
      }
    } catch {
      // The extended Lucid renderer also supports e.g. unbounded tiling.
    }
  }
  return [
    finite(source.distance, distance),
    finite(source.theta, 0.3),
    // Lucid phi is a polar angle measured from +Y.
    Number.isFinite(source.phi) ? Math.PI / 2 - source.phi : 0.36,
    finite(source.target?.[1], center.y),
    finite(source.target?.[2], center.z),
    finite(source.target?.[0], center.x),
  ]
}

export function lucidCamera(doc) {
  let title = doc.title ?? doc.name
  // Two different source files have the title Cylinder Array.
  if (title === 'Cylinder Array' && doc.params?.pillarHeight) title = 'Pillar Table'
  if (!title && doc.physics?.bodies?.[0]?.name === 'ball') title = 'Bouncing Ball'
  const shot =
    typeof title === 'string' && Object.hasOwn(views, title) && hasOriginalCamera(title, doc.camera)
      ? views[title]
      : autoFrame(doc)
  const [distance, theta, phi, y = 0, z = 0, x = 0, portraitZoom = 36] = shot
  const d = Math.max(0.001, Math.min(distance, 1e6))
  const lateral = d * Math.cos(phi)
  const radius = d * Math.tan((21 * Math.PI) / 180)
  return {
    target: [x, y, z],
    camera: [x + lateral * Math.sin(theta), y + d * Math.sin(phi), z + lateral * Math.cos(theta)],
    fov: 42,
    portraitZoom,
    min: d * 0.035,
    max: d * 6,
    near: d * 0.001,
    far: d * 48,
    free: true,
    radius,
  }
}
