export function reserveCases() {
  const rows = []
  for (const top of [1.2, 1.42, 1.64, 1.86]) {
    for (const hz of [60, 72, 90]) {
      for (const phase of [3 / 32, 7 / 16, 25 / 32]) {
        for (const side of [-1, 1]) rows.push({ top, phase, side, hz })
      }
    }
  }
  return rows
}
