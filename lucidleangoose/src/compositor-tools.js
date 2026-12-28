// The compositor's tools for agents and the page: get_compositor, set_compositor, the layers of a
// character (get_person_layers, set_person_layer) and pictures (capture_view).
// Registered as WebMCP tools where the browser has WebMCP (src/webmcp.js registerTools).
// Design and rules: docs/compositor-20261215.md
import { registerTools } from './webmcp.js'
import { BROWSER_AGENT, PERSON } from './engine/cameras.js'
import { checkArgs } from './engine/webmcp-world.js'
import { NODE_TYPES, PRESETS, lint } from './engine/compositor.js'
import { ALWAYS_WITH_SKIN, FIGURE_IDS, LAYERS, LAYER_IDS, PART_OPS } from './engine/person-layers.js'
import { DRESSED } from './engine/shipped.js'

const text = (d) => ({ type: 'string', description: d })

const MOST = 2048
const REVISION = { type: 'integer', minimum: 0, description: 'The revision that you read (get_compositor, get_person_layers). Another one now: no change, and an error.' }

/** The size of a picture: what is asked, in the shape of the start when only one side is given, inside the limits. */
export function pictureSize({ width, height }, start, most) {
  const shape = width && height ? width / height : start.width / start.height
  let w = width ?? (height ? height * shape : start.width)
  let h = height ?? w / shape
  const k = Math.min(1, MOST / w, MOST / h, Math.sqrt(most / (w * h)))
  return { width: Math.max(16, Math.floor(w * k)), height: Math.max(16, Math.floor(h * k)), limited: k < 1 }
}

/** entities: the registry of the characters (entities.js). shipped: the rule about underwear (engine/shipped.js). */
export function compositorTools({ compositor, cameras, entities = null, shipped = DRESSED }) {
  function fresh(revision) {
    if (revision != null && revision !== compositor.revision) throw new Error('The layers changed: the revision is ' + compositor.revision + ' now. Read them again.')
  }
  const layersOf = (figure) => compositor.person(figure).map(({ id, state, clear, ops }) => ({ layer: id, state, clear, ops }))
  /** A character, or a figure of the compositor by its own name: { entity, figure }. */
  function target(person) {
    const entity = entities?.find(person) ?? null
    if (entity) return { entity, figure: entity.own?.figure ?? (entity.provider && !entity.provider.overlay ? 'character' : null) }
    if (FIGURE_IDS.includes(person)) return { entity: null, figure: person }
    if (entities) entities.need(person)
    throw new Error('Unknown person ' + JSON.stringify(person) + '. Here: ' + FIGURE_IDS.join(', ') + '.')
  }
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
        '), short (the comp= form, e.g. "main@person.finish~mini:minimap@person.top"), graph (JSON: { nodes: [{ id, type, in, ...params }] }), undo: true or redo: true (the last change of the graph or of a layer of a character, 24 steps). With revision: no change when somebody else changed it. It changes what the person sees, so an agent needs the move_view grant. Returns the new state, or the error and no change.',
      inputSchema: {
        type: 'object',
        properties: { preset: text('A preset id'), short: text('The short form'), graph: { type: 'object', description: 'A graph { nodes: [...] }' }, undo: { type: 'boolean' }, redo: { type: 'boolean' }, revision: REVISION },
        additionalProperties: false,
      },
      run: (args, caller) => {
        mayChange(caller)
        const given = ['preset', 'short', 'graph', 'undo', 'redo'].filter((k) => args[k] != null && args[k] !== false)
        if (given.length !== 1) throw new Error('Give exactly one of preset, short, graph, undo or redo.')
        fresh(args.revision)
        if (args.undo || args.redo) return compositor[given[0]]()
        if (args.preset != null && !PRESETS[args.preset]) throw new Error('Unknown preset ' + args.preset + '. Presets: ' + Object.keys(PRESETS).join(', ') + '.')
        return compositor.set(args.preset != null ? { preset: args.preset } : args.short != null ? String(args.short) : { graph: args.graph })
      },
    },
    {
      name: 'get_person_layers',
      readOnly: true,
      description:
        'The layers of a character in the open world. With no person: every person with layers (Ana), from the inside to the outside (bones, organs by name, vessels, nerves, muscles, fat, skin, wounds, tattoos, hair, eyes, jewellery, underwear, shirt, trousers, outer clothes, shoes, coat, items carried): state live, part or none (no data), how solid, and the operations on it. With person (an id from list_characters, for example ana, squibb, fox, crumble): its layers, and the parts of its field with on or off (search, offset and limit for the parts). Also the operations with their ranges, the revision for set_person_layer, and the warnings of the linter.',
      inputSchema: {
        type: 'object',
        properties: {
          person: text('A character id or name from list_characters'),
          search: text('Only layers and parts with this text in the id or name'),
          offset: { type: 'integer', minimum: 0, description: 'First part to give (default 0)' },
          limit: { type: 'integer', minimum: 1, maximum: 500, description: 'The most parts to give (default 60)' },
        },
        additionalProperties: false,
      },
      run: ({ person, search, offset = 0, limit = 60 }) => {
        const s = compositor.get()
        const operations = Object.fromEntries(Object.entries(PART_OPS).map(([k, o]) => [k, { note: o.note, params: o.params, own_picture: o.passes > 0 }]))
        if (person != null) {
          const { entity, figure } = target(person), q = search?.trim().toLowerCase(), has = (...words) => !q || words.some((w) => String(w).toLowerCase().includes(q))
          const parts = (entity ? entities.rows(entity) : []).filter((r) => has(r.part, r.name))
          return {
            person: entity?.id ?? person,
            figure,
            revision: s.revision,
            layers: figure ? layersOf(figure).filter((l) => has(l.layer)) : [],
            parts: { total: parts.length, offset, limit, next: offset + limit < parts.length ? offset + limit : null, list: parts.slice(offset, offset + limit) },
            operations: figure ? operations : { show: operations.show },
            ...(figure ? {} : { note: 'No bones or muscles are made for this character. Its parts can be shown (clear 1) or taken away (clear 0).' }),
            short: s.short,
          }
        }
        return { people: s.people, characters: entities?.list().map((e) => ({ id: e.id, name: e.name })) ?? [], revision: s.revision, short: s.short, operations, warnings: lint(compositor.graph(), { tier: s.tier, live: Object.fromEntries(Object.entries(s.people).map(([k, l]) => [k, Object.fromEntries(l.map((x) => [x.layer, x.state]))])) }) }
      },
    },
    {
      name: 'set_person_layer',
      readOnly: false,
      description:
        'Change one layer of one character: operation show (clear 0 to 1), grade, light, outline, cut, push, glow or blur, with its values; remove: true takes the operation away. person: an id from list_characters. layer: a layer or a part from get_person_layers; a part of a field takes operation show with clear 0 or 1 only. Only that layer changes. In a shipped app the underwear stays when realistic skin is shown. Give the revision from get_person_layers to refuse the change when somebody else changed the layers. set_compositor with undo: true takes it back. It changes what the person sees, so an agent needs the move_view grant. Returns the new layer.',
      inputSchema: {
        type: 'object',
        properties: {
          person: { type: 'string', description: 'A character id or name from list_characters (default ana)' },
          layer: { type: 'string', description: 'A layer (' + LAYERS.map((l) => l.id).join(', ') + ') or a part id from get_person_layers' },
          operation: { type: 'string', enum: Object.keys(PART_OPS) },
          values: { type: 'object', description: 'For example { clear: 0.4 } or { width: 2, tone: 1 }' },
          remove: { type: 'boolean' },
          revision: REVISION,
        },
        required: ['layer', 'operation'],
        additionalProperties: false,
      },
      run: ({ person = 'ana', layer, operation, values = {}, remove, revision }, caller) => {
        mayChange(caller)
        fresh(revision)
        if (!Object.hasOwn(PART_OPS, operation ?? '')) throw new Error('Unknown operation ' + JSON.stringify(operation) + '. Operations: ' + Object.keys(PART_OPS).join(', ') + '.')
        const { entity, figure } = target(person)
        const states = figure ? layersOf(figure) : [], known = LAYER_IDS.includes(layer) && (states.some((l) => l.layer === layer) || figure === 'ana')
        if (!known) {
          if (!entity) throw new Error('Unknown layer ' + JSON.stringify(layer) + '.')
          const clear = remove ? 1 : values.clear
          if (operation !== 'show' || (clear !== 0 && clear !== 1)) throw new Error('A part of a field takes operation show with clear 0 or 1 only.')
          const { row, undo, redo } = entities.setPart(entity, layer, clear === 1)
          compositor.record({ undo, redo })
          return { person: entity.id, layer: row.part, name: row.name, on: row.on, clear, revision: compositor.revision }
        }
        if (shipped && layer === ALWAYS_WITH_SKIN && operation !== 'grade' && figure !== 'character' && compositor.person(figure).some((l) => l.id === 'skin' && l.clear > 0)) throw new Error('The underwear stays on with realistic skin. Its colour is adjustable.')
        // The look goes on the character of the Anatomy panel, so it is that one from now on.
        if (entity && figure === 'character') entities.page.panel?.(entity.id)
        compositor.setPart(figure, layer, operation, remove ? null : values)
        const { state, clear, ops } = compositor.person(figure).find((l) => l.id === layer)
        return { person: entity?.id ?? person, layer, state, clear, ops, short: compositor.get().short, revision: compositor.revision }
      },
    },
    {
      name: 'capture_view',
      readOnly: true,
      description:
        'A picture, with the credit strip of the world\'s sources under it (attribution travels with the picture). With no other argument: a still of the main view as the person sees it. character: a picture of that character (an id from list_characters) from a camera of its own; part: of one part of it (Ana: whole, above, trunk, face, hands, feet; others: a part id from get_anatomy); turn_deg goes round it, zoom goes nearer. camera: from a camera of list_cameras, for example your own look camera. width and height up to 2048 pixels each (a phone gives at most 1 million pixels, a computer 2.5 million: larger ones are made smaller in the same shape). format jpeg or png, quality 0.3 to 0.95 for jpeg. look: a preset or short form of the compositor for this picture only. The view of the person does not move, and no layer changes. The picture is image content; data_url: true gives it in the text also. Other things can stand between the camera and the character.',
      inputSchema: {
        type: 'object',
        properties: {
          character: text('A character id or name'),
          part: text('One part of the character'),
          turn_deg: { type: 'number', minimum: -360, maximum: 360, description: 'Degrees round the character (default 0: from the front where that is known)' },
          zoom: { type: 'number', minimum: 0.25, maximum: 8, description: '2 is twice as near (default 1)' },
          camera: text('A camera id from list_cameras (person: their view)'),
          width: { type: 'integer', minimum: 64, maximum: MOST },
          height: { type: 'integer', minimum: 64, maximum: MOST },
          format: { type: 'string', enum: ['jpeg', 'png'] },
          quality: { type: 'number', minimum: 0.3, maximum: 0.95 },
          look: text('A preset id (' + Object.keys(PRESETS).join(', ') + ') or a short form'),
          data_url: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      run: async (args) => {
        const { character, part, camera, look, quality, format = 'jpeg', turn_deg: turn = 0, zoom = 1 } = args
        if (!['character', 'part', 'camera', 'look', 'width', 'height', 'turn_deg', 'zoom'].some((k) => args[k] != null)) return compositor.capture({ quality, format })
        if (character != null && camera != null) throw new Error('Give a character or a camera, not both.')
        if (character == null && (part != null || args.turn_deg != null || args.zoom != null)) throw new Error('part, turn_deg and zoom go with a character.')
        const size = pictureSize(args, character != null ? { width: 960, height: 720 } : compositor.size(), compositor.stillLimit())
        const pose = { camera: undefined }
        if (camera != null) {
          pose.camera = cameras?.get(camera)?.object
          if (!pose.camera) throw new Error('Unknown camera ' + JSON.stringify(camera) + ', or it has no pose now (list_cameras).')
        }
        let of = null
        if (character != null) {
          if (!entities) throw new Error('No characters here.')
          const e = entities.need(character)
          of = { character: e.id, ...(part != null ? { part } : {}) }
          Object.assign(pose, entities.frame(e, { part, shape: size.width / size.height, turn, zoom, fov: compositor.fov?.() ?? 45, from: compositor.way?.() }))
        }
        const out = await compositor.still({ ...pose, width: size.width, height: size.height, look, quality, format })
        return { ...out, ...of, ...(size.limited ? { limited: 'Made smaller: this device gives at most ' + compositor.stillLimit() + ' pixels.' } : {}) }
      },
    },
  ]

  async function call(name, args = {}, caller = PERSON) {
    const t = tools.find((x) => x.name === name)
    if (!t) throw new Error('Unknown tool ' + name + '. Tools: ' + tools.map((x) => x.name).join(', '))
    const problem = checkArgs(t.inputSchema, args ?? {})
    if (problem) throw new Error(problem)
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
          return result(await call(t.name, input ?? {}, BROWSER_AGENT), { url: input?.data_url === true })
        } catch (e) {
          return failure(String(e?.message || e))
        }
      },
    })),
  )
  return { tools: tools.map(({ name, description, inputSchema, readOnly }) => ({ name, description, inputSchema, readOnly })), call, webmcp }
}

/** A picture goes as MCP image content; its data URL stays in the text only when the caller asks for it. */
export function result(data, { url = false } = {}) {
  const [, mimeType, base64] = /^data:([^;,]+);base64,(.*)$/s.exec(data?.image ?? '') ?? []
  if (!base64) return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data }
  const { image, ...rest } = data, about = url ? data : rest
  return { content: [{ type: 'text', text: JSON.stringify(about) }, { type: 'image', data: base64, mimeType }], structuredContent: about }
}
function failure(message) {
  return { content: [{ type: 'text', text: 'Error: ' + message }], structuredContent: { error: message }, isError: true }
}
