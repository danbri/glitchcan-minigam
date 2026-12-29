// LAM1, little endian. 4-byte magic, vertex count, f32 min/max pairs,
// then a uint16 per column per vertex, in the shared skin's vertex order.
export const castFields = [
  'x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2', 'opacity',
  'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3',
];

export function decodeCast(ab) {
  const dv = new DataView(ab);
  const fields = castFields.length;
  const start = 8 + fields * 8;
  if (ab.byteLength < start || dv.getUint32(0, true) !== 0x314d414c) throw new Error('Expected a packed LAM1 face');
  const count = dv.getUint32(4, true);
  if (!count || start + count * fields * 2 !== ab.byteLength) throw new Error('Invalid LAM1 vertex count');
  const lo = new Float32Array(fields), step = new Float32Array(fields);
  for (let k = 0; k < fields; k++) {
    lo[k] = dv.getFloat32(8 + 8 * k, true);
    step[k] = (dv.getFloat32(12 + 8 * k, true) - lo[k]) / 65535;
    if (!Number.isFinite(step[k]) || step[k] < 0) throw new Error('Invalid LAM1 range');
  }
  const out = new Float32Array(count * fields);
  for (let i = 0; i < out.length; i++) {
    const k = i % fields;
    out[i] = lo[k] + step[k] * dv.getUint16(start + 2 * i, true);
  }
  return { count, out };
}
