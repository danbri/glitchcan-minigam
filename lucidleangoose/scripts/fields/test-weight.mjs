// The measured grip is at the centre of the handle, 160 mm above the
// centre of this 160 mm tall calibration weight. Dimensions in metres.
export function testWeightField() {
  const enamel = { color: [0.98, 0.29, 0.028] }, boot = { color: [0.029, 0.043, 0.06] }
  const metal = { color: [0.56, 0.62, 0.67] }
  const box = (x, y, a, b, c, round, material) => ({
    type: 'box', params: { size: [a, b, c], round }, transform: { translate: [x, y, 0] }, material,
  })
  const parts = [box(0, 0, 0.114, 0.076, 0.073, 0.016, enamel),
    box(0, -0.067, 0.115, 0.013, 0.074, 0.009, boot), box(0, 0.16, 0.086, 0.012, 0.013, 0.009, metal),
    box(0, 0.16, 0.056, 0.016, 0.016, 0.009, boot)]
  for (const side of [-1, 1]) {
    parts.push(box(side * 0.075, 0.117, 0.011, 0.055, 0.011, 0.007, metal),
      box(side * 0.075, 0.012, 0.016, 0.069, 0.076, 0.006, boot))
  }
  return { title: 'Test weight', version: '2.0', fieldVersion: 1, root: { type: 'union', children: parts } }
}
