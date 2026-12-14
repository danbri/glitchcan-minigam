// Shared by Lucid Goose's in-page API and WebMCP. Preserve Drift's seven
// tool names and destination listing while exposing city addresses as well.
const WORLD_API = 'drift-1'
function worldWhere() {
  const [lead, where, far] = statusParts(true)
  const visit = NAV.mode === 'visit' ? NAV.visit : null
  const space = NAV.mode === 'space' ? NAV.space : null
  const trip = NAV.mode === 'trip' ? NAV.trip : null
  const destination = space
    ? DESTS.find((d) => d.space === space.kind && (d.space !== 3 || d.moon === space.moon))
    : trip?.dest || visit?.to || NAV.site
  return {
    app: 'drift',
    api_version: WORLD_API,
    id: destination?.id ?? null,
    place: visit?.to.name || where || NAV.siteName,
    doing: lead || 'Here',
    altitude: far || null,
    site: NAV.site.id,
    mode: NAV.mode,
    arriving: !!trip || !!(visit && visit.t < visit.T),
    venue: roomNow()?.id ?? null,
    time: ['day', 'dusk', 'night', 'snow'][todIdx],
    world: 'Titan',
  }
}
function worldFind(query, scope) {
  const q = String(query || '')
    .trim()
    .toLowerCase()
  scope ??= q ? 'all' : 'destinations'
  if (!['destinations', 'city', 'all'].includes(scope)) throw new Error('Unknown place scope.')
  const matches = (p) => !q || p.id.includes(q) || p.name.toLowerCase().includes(q)
  const places = []
  if (scope !== 'city') {
    for (const d of DESTS)
      if (matches(d)) places.push({ id: d.id, name: d.name, kind: d.space ? 'space' : 'surface' })
  }
  if (scope !== 'destinations') {
    for (const p of PLACES)
      if (matches(p)) places.push({ id: p.id, name: p.name, kind: p.room ? 'venue' : 'city' })
  }
  return places
}
function worldGo(args) {
  const q = String(args.place ?? '')
    .trim()
    .toLowerCase()
  if (!q) throw new Error('Give a place name or id.')
  const results = worldFind(q, 'all')
  const found = results.find((x) => x.id === q || x.name.toLowerCase() === q) || results[0]
  if (!found) throw new Error('Unknown place. Use find_places.')
  // Reject bad requests before interrupting the opening, guide or story.
  depart()
  if (args.instant) jump(found.id)
  else if (found.kind === 'city' || found.kind === 'venue') visitAddress(found.id)
  else goTo(found.id)
  return { ...worldWhere(), found }
}
const WORLD_TOOLS = [
  {
    name: 'get_view',
    readOnly: true,
    description: 'Current camera, destination id, arrival state, venue and time.',
    inputSchema: { type: 'object', properties: {} },
    run: () => worldWhere(),
  },
  {
    name: 'describe_view',
    readOnly: true,
    description: 'Describe the view in one sentence.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      const w = worldWhere()
      const when = w.time === 'snow' ? 'in the snow' : w.time === 'day' ? 'by day' : 'at ' + w.time
      const target = w.mode === 'trip' ? NAV.trip.dest : w.mode === 'space' ? destById(w.id) : null
      const place = target?.name || w.place
      const motion = w.arriving ? 'Flying to ' : 'At '
      const detail = target?.space ? '' : ' on Titan, ' + when
      return { ...w, text: motion + place + detail + '.' }
    },
  },
  {
    name: 'find_places',
    readOnly: true,
    description:
      'List destinations. Search by name or id across city venues, Titan and space. Use scope all for every address.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        scope: { type: 'string', enum: ['destinations', 'city', 'all'] },
      },
    },
    run: (a) => ({ places: worldFind(a.query, a.scope) }),
  },
  {
    name: 'go_to',
    description: 'Travel to any place returned by find_places. Set instant for a direct jump.',
    inputSchema: {
      type: 'object',
      properties: { place: { type: 'string' }, instant: { type: 'boolean' } },
      required: ['place'],
    },
    run: worldGo,
  },
  {
    name: 'set_time',
    description: 'Choose day, dusk, night or snow lighting.',
    inputSchema: {
      type: 'object',
      properties: { time: { type: 'string', enum: ['day', 'dusk', 'night', 'snow'] } },
      required: ['time'],
    },
    run: (a) => {
      if (!['day', 'dusk', 'night', 'snow'].includes(a.time))
        throw new Error('Use day, dusk, night or snow.')
      taleWantTime(a.time)
      return worldWhere()
    },
  },
  {
    name: 'start_tour',
    description:
      'Start the Grand tour of Titan and Saturn, or a short or full narrated tour of Drift City.',
    inputSchema: {
      type: 'object',
      properties: { route: { type: 'string', enum: ['grand', 'short', 'full'] } },
    },
    run: ({ route = 'grand' }) => {
      if (!['grand', 'short', 'full'].includes(route)) throw new Error('Unknown tour.')
      depart()
      if (route === 'grand') goTo('tour')
      else guideStart(route)
      return worldWhere()
    },
  },
  {
    name: 'stop_tour',
    description: 'End the narrated flight or pause the Grand tour.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      if (GUIDE.on) guideStop(false)
      tourHold()
      return worldWhere()
    },
  },
]
function worldToolCall(name, args) {
  const t = WORLD_TOOLS.find((x) => x.name === name)
  if (!t) throw new Error('Unknown Titan tool.')
  return t.run(args && typeof args === 'object' ? args : {})
}
