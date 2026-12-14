import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three'

// Illustrative steel service deck on the tip of One Canada Square. The centre
// and bearing come from the four spire corners in the Docklands extract.
// All dimensions are metres, with the upper tread surface at local y = 0.
export function crownPerch() {
  const root = new Group()
  root.name = 'One Canada Square · crown access'
  root.position.set(1.375, 238.8, -3.275)
  root.rotation.y = -Math.atan2(5.3, 38)

  const carbon = 0x34414d,
    steel = 0x697b89,
    zinc = 0x9daab2,
    rim = 0xb9c1c3,
    ochre = 0xc79246
  const parts = [],
    lights = []
  const up = new Vector3(0, 1, 0)
  function box(x, y, z, w, h, d, tint) {
    parts.push([new Matrix4().makeScale(w, h, d).setPosition(x, y, z), tint])
  }
  function brace(x, y, z, a, b, c, thick) {
    const axis = new Vector3(a - x, b - y, c - z)
    const scale = new Vector3(thick, axis.length(), thick)
    const q = new Quaternion().setFromUnitVectors(up, axis.normalize())
    const midpoint = new Vector3(x + a, y + b, z + c).multiplyScalar(0.5)
    parts.push([new Matrix4().compose(midpoint, q, scale), steel])
  }

  // A sleeve around the sloping cladding takes diagonal struts up to the
  // perimeter channel. Spanning members cross the core of the pyramid.
  box(0, -3.25, 0, 5.43, 0.38, 5.34, steel)
  box(0, -3.07, 0, 5.54, 0.09, 5.48, zinc)
  box(0, -0.19, 0, 8.98, 0.36, 9.98, carbon)
  for (const side of [-1, 1]) {
    box(side * 4.35, -0.345, 0, 0.16, 0.44, 9.78, steel)
    box(side * 4.35, -0.55, 0, 0.27, 0.075, 9.94, zinc)
    box(0, -0.345, side * 4.85, 8.54, 0.44, 0.16, steel)
    box(0, -0.55, side * 4.85, 8.4, 0.075, 0.27, zinc)
    box(side * 2.37, -0.52, 0, 0.24, 0.42, 9.61, steel)
    for (const end of [-1, 1]) {
      brace(2.42 * side, -3.13, 2.4 * end, 4.32 * side, -0.32, 4.8 * end, 0.25)
      brace(2.46 * side, -3.13, 0, 4.34 * side, -0.32, 2.52 * end, 0.18)
      brace(0, -3.13, 2.46 * end, 2.38 * side, -0.45, 4.8 * end, 0.18)
      // Low obstruction lamps on outboard brackets leave the deck clear.
      const x = side * 4.69,
        z = end * 4.81
      box(side * 4.5, -0.19, z, 0.82, 0.12, 0.36, carbon)
      box(x, -0.07, z, 0.31, 0.14, 0.31, zinc)
      lights.push(new Matrix4().setPosition(x, 0.139, z))
      box(x, 0.292, z, 0.28, 0.045, 0.28, carbon)
    }
  }

  // Leave a recessed seam between the galvanised plates. Keep the four
  // edge strips flush, so a foot never crosses a raised rim.
  const plates = [0x8597a3, 0x8a9ca8, 0x7f909c, 0x81939f, 0x81919b]
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 8; j++) {
      const x = (i - 2.5) * 1.44,
        z = (j - 3.5) * 1.205
      const tint = plates[(i * i + j * 3 + i * j) % plates.length]
      box(x, -0.052, z, 1.42, 0.104, 1.185, tint)
    }
  }
  for (const side of [-1, 1]) {
    box(4.415 * side, -0.073, 0, 0.17, 0.146, 10, rim)
    box(0, -0.073, 4.915 * side, 8.64, 0.146, 0.17, rim)
    for (let j = -4; j <= 4; j++) {
      box(4.494 * side, -0.222, j * 1.09, 0.024, 0.132, 0.54, ochre)
      box(j * 0.977, -0.222, 4.994 * side, 0.485, 0.132, 0.024, ochre)
    }
  }

  const frame = new InstancedMesh(
    new BoxGeometry(),
    new MeshStandardMaterial({ roughness: 0.53, metalness: 0.32 }),
    parts.length,
  )
  frame.name = 'Crown · deck and braces'
  const color = new Color()
  parts.forEach(([matrix, tint], i) => {
    frame.setMatrixAt(i, matrix)
    frame.setColorAt(i, color.set(tint))
  })
  const lamps = new InstancedMesh(
    new CylinderGeometry(0.106, 0.129, 0.28, 12),
    new MeshBasicMaterial({ color: 0xff321b }),
    lights.length,
  )
  lamps.name = 'Crown · obstruction lights'
  lights.forEach((matrix, i) => lamps.setMatrixAt(i, matrix))
  root.add(frame, lamps)
  return root
}
