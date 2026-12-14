// A producer is a live channel or a previously compiled operation. Keep
// only direct edges so a chain of nested templates never expands into a
// copy of every ancestor's dependencies at every leaf. Literals, fixed
// transforms and mirror signs have no sources.
export function dependsOn(result, inputs) {
  let sources
  for (const input of inputs) {
    if (!input?.sources) continue
    if (!sources) sources = input.sources
    else if (sources !== input.sources) sources = [...new Set([...sources, ...input.sources])]
  }
  if (sources) result.sources = sources
  return result
}

// Animation and live editing may either replace or mutate a shared vector.
// Snapshot values, never references. Object.is also preserves signed zeros.
function changed(slot, value) {
  if (Array.isArray(value)) {
    if (
      slot.length === value.length &&
      Object.is(slot.value[0], value[0]) &&
      Object.is(slot.value[1], value[1]) &&
      Object.is(slot.value[2], value[2])
    )
      return false
    slot.length = value.length
    // A cached ref may outlive its caller's array. Keep an owned snapshot
    // even when the next update replaces a vector with an equal value.
    if (value.length === 3) {
      const v = (slot.vector ??= [0, 0, 0])
      v[0] = value[0]
      v[1] = value[1]
      v[2] = value[2]
      slot.value = v
    } else slot.value = value
  } else {
    if (slot.length === -1 && Object.is(slot.value, value)) return false
    slot.length = -1
    slot.value = value
  }
  return true
}

export function fieldSchedule(signals) {
  const byName = new Map()
  const channels = []
  const steps = []
  let epoch = 0,
    retry = true
  function channel(name) {
    let read = byName.get(name)
    if (!read) {
      const slot = { name, stamp: 0, length: -2, value: 0, vector: null }
      channels.push(slot)
      read = () => slot.value
      read.sources = [slot]
      byName.set(name, read)
    }
    return read
  }
  function schedule(inputs, run, output) {
    const step = dependsOn({ run, stamp: 0 }, inputs)
    if (!step.sources) {
      run()
      return
    }
    steps.push(step)
    if (output) output.sources = [step]
  }
  function update() {
    const force = retry
    epoch++
    let dirty = force
    for (const slot of channels) {
      if (changed(slot, signals[slot.name])) {
        slot.stamp = epoch
        dirty = true
      }
    }
    if (!dirty) return false
    // A failed evaluation may have written part of the pose. Retry all
    // dynamic operations before declaring the next snapshot current.
    retry = true
    // The compiler emits operations in dependency order. Stamp producers
    // once; every dependent sees the same epoch, even on a shared branch.
    for (const step of steps) {
      if (!force) {
        const inputs = step.sources
        let i = 0
        while (i < inputs.length && inputs[i].stamp !== epoch) i++
        if (i === inputs.length) continue
      }
      step.run()
      step.stamp = epoch
    }
    retry = false
    return true
  }
  return { channel, schedule, update }
}
