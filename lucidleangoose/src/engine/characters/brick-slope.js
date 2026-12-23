// The way out of a surface (slope of the distance) at every voxel of a set of bricks, with the neighbour bricks, so that light does not jump at the faces of a brick.
// A brick has 9 x 9 x 9 voxels and shares the voxels of a face with its neighbour. Record: docs/people-body/body-sdf.md, "Muscles and tendons".
const FACES = [[0, 2, 4, 6], [0, 1, 4, 5], [0, 1, 2, 3]] // corners of the low face of each axis; the high face has + 1, + 2, + 4

/** cell: 8 corners for each brick. bricks: 729 distances for each, x first. parts: number of the first brick of each group: a brick has neighbours only in its group. -> [x, y, z], each like bricks. */
export function brickSlopes({ cell, bricks, parts = [0] }) {
  const count = cell.length / 8, out = [0, 1, 2].map(() => new Int8Array(bricks.length)), starts = [...parts].sort((a, b) => a - b), step = [1, 9, 81]
  const part = (b) => { let k = 0; while (k + 1 < starts.length && starts[k + 1] <= b) k++; return k }, key = (b, axis, high) => part(b) + ':' + FACES[axis].map((c) => cell[8 * b + c + (high ? 1 << axis : 0)]).join()
  for (let axis = 0; axis < 3; axis++) {
    const low = new Map(), high = new Map(), s = step[axis], to = out[axis]; for (let b = 0; b < count; b++) { low.set(key(b, axis, false), b); high.set(key(b, axis, true), b) }
    for (let b = 0; b < count; b++) {
      const before = high.get(key(b, axis, false)), after = low.get(key(b, axis, true)), o = 729 * b
      for (let v = 0; v < 729; v++) {
        const i = Math.floor(v / s) % 9, d = bricks[o + v], next = i < 8 ? bricks[o + v + s] : after === undefined ? 2 * d - bricks[o + v - s] : bricks[729 * after + v - 7 * s], last = i > 0 ? bricks[o + v - s] : before === undefined ? 2 * d - bricks[o + v + s] : bricks[729 * before + v + 7 * s]
        to[o + v] = Math.max(-127, Math.min(127, next - last))
      }
    }
  }
  return out
}
