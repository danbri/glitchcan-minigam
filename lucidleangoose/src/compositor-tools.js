// The compositor's tools for agents and the page: get_compositor, set_compositor, capture_view.
// Registered as WebMCP tools where the browser has WebMCP (src/webmcp.js registerTools).
// Design and rules: docs/compositor-20261215.md
import { registerTools } from './webmcp.js'
import { BROWSER_AGENT, PERSON } from './engine/cameras.js'
import { NODE_TYPES, PRESETS, lint } from './engine/compositor.js'
import { FIGURE_IDS, LAYERS, PART_OPS } from './engine/person-layers.js'

const text = (d) => ({ type: 'string', description: d })

export function compositorTools({ compositor, cameras }) {
  function mayChange(caller) {
    if (caller.kind !== 'person' && !cameras?.holds(caller, 'move_view'))
      throw new Error('The person has not let ' + (caller.label ?? caller.id) + ' change their view (move_view).')
  }
  const tools = [
    {
      name: 'get_compositor',
      readOnly: true,
      description:
        'Read the compositor graph: the node graph from cameras and drones through camera operations (vertical exaggeration, telephoto, top-down) and image operations (finish, lens, pixel, lines, vectrex, paint) to outputs (main view, inset, minimap, agent panel, record, xr). Returns the short form (the comp= value of the deep link), the graph as JSON-LD (inline @vocab), each output with its camera and style, the layers (buildings solid|ghost|off, below ground and cut, mirror, shadows), the drones, and the presets and node types.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      run: () => ({
        ...compositor.get(),
        presets: compositor.presets(),
        node_types: Object.fromEntries(
          Object.entries(NODE_TYPES).map(([k, t]) => [k, { kind: t.kind, label: t.label, webgl2: t.webgl2, params: Object.keys(t.params) }]),
        ),
      }),
    },
    {
      name: 'set_compositor',
      readOnly: false,
      description:
        'Change the compositor: give one of preset (' +
        Object.keys(PRESETS).join(', ') +
        '), short (the comp= form, e.g. "main@person.finish~mini:minimap@person.top") or graph (JSON: { nodes: [{ id, type, in, ...params }] }). It changes what the person sees, so an agent needs the move_view grant. Returns the new state, or the error and no change.',
      inputSchema: {
        type: 'object',
        properties: { preset: text('A preset id'), short: text('The short form'), graph: { type: 'object', description: 'A graph { nodes: [...] }' } },
        additionalProperties: false,
      },
      run: (args, caller) => {
        mayChange(caller)
        const given = ['preset', 'short', 'graph'].filter((k) => args[k] != null)
        if (given.length !== 1) throw new Error('Give exactly one of preset, short or graph.')
        if (args.preset != null && !PRESETS[args.preset]) throw new Error('Unknown preset ' + args.preset + '. Presets: ' + Object.keys(PRESETS).join(', ') + '.')
        return compositor.set(args.preset != null ? { preset: args.preset } : args.short != null ? String(args.short) : { graph: args.graph })
      },
    },
    {
      name: 'get_person_layers',
      readOnly: true,
      description:
        'The layers of the people in the open world, from the inside to the outside (bones, organs by name, vessels, nerves, muscles, fat, skin, wounds, tattoos, hair, eyes, jewellery, underwear, shirt, trousers, outer clothes, shoes, coat, items carried): state live, part or none (no data), how solid, and the operations on it. Also the operations with their ranges and the warnings of the linter.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      run: () => {
        const s = compositor.get()
        return { people: s.people, short: s.short, operations: Object.fromEntries(Object.entries(PART_OPS).map(([k, o]) => [k, { note: o.note, params: o.params, own_picture: o.passes > 0 }])), warnings: lint(compositor.graph(), { tier: s.tier, live: Object.fromEntries(Object.entries(s.people).map(([k, l]) => [k, Object.fromEntries(l.map((x) => [x.layer, x.state]))])) }) }
      },
    },
    {
      name: 'set_person_layer',
      readOnly: false,
      description:
        'Change one layer of one person: operation show (clear 0 to 1), grade, light, outline, cut, push, glow or blur, with its values; remove: true takes the operation away. Only that layer changes. Underwear stays when skin or fat is shown. It changes what the person sees, so an agent needs the move_view grant. Returns the new layer.',
      inputSchema: {
        type: 'object',
        properties: {
          person: { type: 'string', enum: [...FIGURE_IDS], description: 'Default ana' },
          layer: { type: 'string', enum: LAYERS.map((l) => l.id) },
          operation: { type: 'string', enum: Object.keys(PART_OPS) },
          values: { type: 'object', description: 'For example { clear: 0.4 } or { width: 2, tone: 1 }' },
          remove: { type: 'boolean' },
        },
        required: ['layer', 'operation'],
        additionalProperties: false,
      },
      run: ({ person = 'ana', layer, operation, values = {}, remove }, caller) => {
        mayChange(caller)
        compositor.setPart(person, layer, operation, remove ? null : values)
        const { state, clear, ops } = compositor.person(person).find((l) => l.id === layer)
        return { person, layer, state, clear, ops, short: compositor.get().short }
      },
    },
    {
      name: 'capture_view',
      readOnly: true,
      description:
        'A still of the main view as a JPEG data URL, with the credit strip of the world\'s sources under it (attribution travels with the picture). quality 0.3 to 0.95.',
      inputSchema: { type: 'object', properties: { quality: { type: 'number', minimum: 0.3, maximum: 0.95 } }, additionalProperties: false },
      run: (args) => compositor.capture({ quality: args.quality }),
    },
  ]

  async function call(name, args = {}, caller = PERSON) {
    const t = tools.find((x) => x.name === name)
    if (!t) throw new Error('Unknown tool ' + name + '. Tools: ' + tools.map((x) => x.name).join(', '))
    return t.run(args ?? {}, caller)
  }
  const webmcp = registerTools((signal) =>
    tools.map((t) => ({
      name: t.name,
      description: t.description + ' (Lucid Goose compositor)',
      inputSchema: t.inputSchema,
      annotations: { readOnlyHint: t.readOnly, title: t.name.replace(/_/g, ' ') },
      async execute(input) {
        if (signal?.aborted) return failure('The compositor tools are disconnected.')
        try {
          return result(await call(t.name, input ?? {}, BROWSER_AGENT))
        } catch (e) {
          return failure(String(e?.message || e))
        }
      },
    })),
  )
  return { tools: tools.map(({ name, description, inputSchema, readOnly }) => ({ name, description, inputSchema, readOnly })), call, webmcp }
}

function result(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data }
}
function failure(message) {
  return { content: [{ type: 'text', text: 'Error: ' + message }], structuredContent: { error: message }, isError: true }
}
