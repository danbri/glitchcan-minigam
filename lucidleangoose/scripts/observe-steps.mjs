// The solver increments the counter after each impulse solve. Splitting step()
// into smaller calls would also change the control and soft tissue clocks.
export function observeSteps(sim, observe) {
  let steps = sim.stats.steps
  Object.defineProperty(sim.stats, 'steps', {
    get() { return steps },
    set(value) {
      steps = value
      observe()
    },
  })
}
