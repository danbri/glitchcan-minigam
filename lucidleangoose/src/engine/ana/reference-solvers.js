// Offline comparisons only. No hand articulation or actor support.
// The work audit reads every axis of every step. Keep this reference mode
// explicit. Never substitute another solver if an anatomical run fails.
export async function audited() {
  const [{ createPerson, createRoom }, { person }] = await Promise.all([
    import('../characters/muscle-body/solve.js'), import('../characters/muscle-body/model.js'),
  ])
  const model = person()
  let s, room, links, impulse, remaining
  const update = () => {
    links = Float32Array.from(s.kin.p.flatMap((p, b) => [...p, ...s.kin.r[b].flat()]))
  }
  return {
    rest: model.links.map(l => l.rest), note: ' · 84 paths · JS audit',
    get links() { return links }, get muscles() { return s.network.display }, get loads() { return s.force },
    get network() { return s.network }, get work() { return s.audit.step },
    get contacts() { return [] }, get down() { return !!s.tumble },
    get right() { return Number.isFinite(s.x[1]) }, get phase() { return s.stepper?.phase ?? 0 },
    stand(strength, steps) {
      s = createPerson(model, { strength, step: steps, anatomical: true, audit: true })
      room = createRoom({ people: [s] })
      remaining = 0
      update()
    },
    step(n) {
      for (let i = 0; i < Math.min(12, n); i++) {
        if (remaining) { s.ext = impulse; remaining-- }
        room.step()
      }
      if (n) update()
    },
    push(x, z) { impulse = [x/24, 0, z/24]; remaining = 24 },
    strength(v) { s.strength = v }, limp() { s.strength = s.know = 0 }, close() {},
  }
}

/** Compute shaders (characters/muscle-body/solve-gpu.js). The state is one or two pictures late. */
export async function onGpu(device, anatomical) {
  const [{ createRoomsGpu }, { createPerson }, { person }] = await Promise.all([import('../characters/muscle-body/solve-gpu.js'), import('../characters/muscle-body/solve.js'), import('../characters/muscle-body/model.js')])
  const model = person(), fresh = (strength = 1, step = true) => createPerson(model, { strength, step, anatomical })
  const seed = fresh(), g = await createRoomsGpu(device, { people: [seed] })
  const go = (n) => { const cmd = device.createCommandEncoder(); g.encode(cmd, n); device.queue.submit([cmd.finish()]) }
  let state = await g.read(), busy = false, turn = 0, owed = 0, closed = false
  await device.queue.onSubmittedWorkDone(); const t = performance.now(); go(24); await device.queue.onSubmittedWorkDone(); const ms = (performance.now() - t) / 24
  const look = async () => { const mine = turn; busy = true; try { const next = await g.read(); if (mine === turn) state = next } catch (e) { if (!closed) throw e } finally { busy = false } }
  return {
    rest: model.links.map((l) => l.rest), note: ` · GPU${anatomical ? ' · 84 paths' : ''} ${ms.toFixed(2)} ms (limit 4.2)`, contacts: [],
    get network() { return anatomical ? { ...state.network, paths: seed.network.paths } : null },
    get links() { return state.links }, get muscles() { return state.network?.display ?? state.act }, get loads() { return state.force },
    get down() { return state.down > 0 }, get right() { return Number.isFinite(state.x[1]) }, get phase() { return state.phase },
    stand(strength, steps) { turn++; owed = 0; const s = fresh(strength, steps); g.set(0, s); state = { ...state, network: s.network, down: 0, phase: 0, x: s.x, act: Float32Array.from(s.act), force: Float32Array.from(s.force), links: Float32Array.from(s.kin.p.flatMap((p, b) => [...p, ...s.kin.r[b].flat()])) } },
    // One order at a time: a slow GPU shows her slowly and does not fall behind.
    step(n) { owed = Math.min(owed + n, 12); if (busy || !owed) return; go(owed); owed = 0; look() },
    push: (x, z) => g.push(0, [x, 0, z]), strength: (v) => g.write(0, 'strength', [v]), limp() { g.write(0, 'strength', [0]); g.write(0, 'know', [0]) }, close() { closed = true; g.destroy() },
  }
}
