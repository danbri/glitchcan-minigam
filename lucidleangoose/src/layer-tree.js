// The parts of the fields in a world as a tree, and their visibility: the scene layer list (scene-layers.js) and the
// layer tools of an entity (entities.js) use the same rows. No DOM.
const text = (value) =>
  String(value)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')

// A field can be attached to the layer itself or nested under a moving actor.
// Walk only into unregistered children. Another layer owns its own subtree.
export function layersOf(world, names = {}) {
  const owners = new Map()
  for (const [id, members] of world.layers) for (const object of members) owners.set(object, id)
  const roots = [],
    rows = [],
    programs = new Set()
  for (const [id, members] of world.layers) {
    const fallback = { donkey: 'Bramble', squibb: 'Squibb' }
    const name = Object.hasOwn(names, id)
      ? names[id]
      : Object.hasOwn(fallback, id)
        ? fallback[id]
        : text(id)
    const root = {
      name,
      id,
      key: JSON.stringify([id]),
      children: [],
      visible: () => [...members].some((object) => object.visible !== false),
    }
    roots.push(root)
    rows.push(root)
    const seen = new Set()
    function visit(object) {
      if (seen.has(object) || (owners.has(object) && owners.get(object) !== id)) return
      seen.add(object)
      const program = object.program?.layerTree ? object.program : object.definitionLayers
      if (program?.layerTree?.length && !programs.has(program)) {
        programs.add(program)
        const instance = programs.size
        function add(parent, part) {
          const row = {
            parent,
            program,
            root,
            id: part.id,
            name: text(part.name),
            cutterOnly: part.cutterOnly,
            children: [],
            key: JSON.stringify([id, instance, part.id]),
            visible: () => part.visible !== false,
          }
          rows.push(row)
          parent.children.push(row)
          for (const child of part.children ?? []) add(row, child)
        }
        for (const part of program.layerTree) add(root, part)
      }
      for (const child of object.children ?? []) visit(child)
    }
    for (const object of members) visit(object)
  }
  // Put expandable definitions in reach even when the city has many
  // environment layers and the phone sheet can only show three rows.
  roots.sort((a, b) => Number(!!b.children.length) - Number(!!a.children.length))
  return { roots, rows, programs }
}
export function contains(parent, row) {
  for (let node = row; node; node = node.parent) if (node === parent) return true
  return false
}

// A normal toggle leaves descendant preferences untouched. Revealing a deep
// selection reopens its ancestors. Solo is a reversible scene-wide operation.
export function visibility(world, { rows, programs }, changed = () => {}) {
  let solo = null,
    saved
  function apply(states) {
    const batches = new Map()
    for (const [row, value] of states) {
      if (row.visible() === value) continue
      if (!row.program) world.show(row.id, value)
      else {
        if (!batches.has(row.program)) batches.set(row.program, new Map())
        batches.get(row.program).set(row.id, value)
      }
    }
    for (const [program, batch] of batches) {
      if (program.setLayerVisibility) program.setLayerVisibility(batch)
      else for (const [id, value] of batch) program.setLayerVisible(id, value)
    }
  }
  function restore() {
    if (!solo) return
    solo.program?.setLayerSolo?.(null)
    apply(saved)
    solo = saved = null
  }
  return {
    get solo() {
      return solo
    },
    restore,
    visible(row) {
      if (solo && !contains(solo, row) && !contains(row, solo)) return false
      for (let n = row; n; n = n.parent) if (!n.visible()) return false
      return true
    },
    toggle(row, value) {
      restore()
      const edits = new Map([[row, value]])
      if (value) for (let n = row.parent; n; n = n.parent) edits.set(n, true)
      apply(edits)
      changed()
    },
    isolate(row) {
      const same = row === solo
      restore()
      if (!same) {
        saved = new Map(rows.map((n) => [n, n.visible()]))
        solo = row
        const states = new Map()
        for (const n of rows) {
          if (!n.parent) states.set(n, n === (row.root ?? row))
          else if (contains(row, n) || contains(n, row)) states.set(n, true)
          else if (row.program && (!row.program.setLayerSolo || row.program !== n.program))
            states.set(n, false)
        }
        apply(states)
        row.program?.setLayerSolo?.(row.id)
      }
      changed()
    },
    reset() {
      if (solo) restore()
      else {
        for (const program of programs) program.setLayerSolo?.(null)
        apply(rows.map((row) => [row, true]))
      }
      changed()
    },
  }
}
