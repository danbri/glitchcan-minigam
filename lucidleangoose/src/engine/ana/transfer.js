// Output gains before excitation saturation, in the group order in paths.rs.
// No access to joint state or scene objects. The reflex still recruits paths.
export const gains = {
  dance: [1, 1, 1, 1, 1, 1, 1, 1, 0.5, 0.8],
  pick: [1.138, 0.985, 1.179, 0.763, 1.024, 0.404, 0.746, 0.863, 1.151, 1.192],
  bin: [0.951, 1.674, 1.185, 0.487, 1.206, 1.294, 0.84, 0.26, 0.423, 0.83],
}

export function tune(w, task) {
  gains[task].forEach((value, i) => w.path_gain(i, value))
}
