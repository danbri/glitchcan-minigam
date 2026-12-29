// Ana as an entity (src/entities.js): where she is, a camera for each part of her, what she does now, and what a tool
// can ask of her. Every request goes through the functions of the page's own controls (route.choose, wear, express).
import { SHORT } from './expression-mix.js'

const oneOf = (value, ids, what) => { if (!ids.includes(value)) throw new Error('Unknown ' + what + ' ' + JSON.stringify(value) + '. Here: ' + ids.join(', ') + '.'); return value }
const EMOTION = { happy: 'Smile', sad: 'Frown', curious: 'Raised brows', surprised: 'Raised brows', angry: 'Pressed lips', thinking: 'Puzzled', sleepy: 'Tight shut eyes' }
const kindOf = (s) => (s.write ? 'text' : s.range ? 'number' : s.choices ? 'choice' : s.set && s.get && !s.file && !s.text && !s.check ? 'switch' : s.check ? 'switch' : null)

/** needs: tasks that only one place has. */
export function anaEntity(route, { object, needs = {} }) {
  const { ana } = route, tasks = () => route.tasks.map(([id]) => id)
  const settings = () => (ana.state.settings ?? []).filter((s) => kindOf(s))
  const actions = () => [...(ana.state.actions ?? []), ...(ana.state.settings ?? []).filter((s) => s.run)]
  const label = (x) => (typeof x.label === 'function' ? x.label() : x.label)
  const text = (v) => (typeof v === 'function' ? v() : v)
  return {
    id: 'ana', name: 'Ana', figure: 'ana', tree: true, object, parts: route.views,
    at: () => ana.pivot('body'),
    frame(part, shape) {
      const f = route.frame(oneOf(part, route.views, 'part'), shape)
      // The pivot of the whole body is at the hips; a picture of all of her needs the middle, and a margin.
      if (part !== 'whole') return f
      const target = f.target.map((v, i) => v + (i === 1 ? 0.13 : 0))
      return { target, eye: f.eye.map((v, i) => target[i] + (v - f.target[i]) * 1.05) }
    },
    /** The view of the person goes to a part, as with her own buttons. */
    show(part) { oneOf(part, route.views, 'part'); route.onAsk?.(part, false) },
    cues: () => actions().map((a) => a.id),
    state: () => ({
      task: ana.state.name, tasks: route.tasks.map(([id, name]) => ({ id, name, ...(needs[id] ? { only_at: needs[id] } : {}) })),
      place: route.place, places: route.places.map(([id, name]) => ({ id, name })),
      wears: { ...ana.wearing }, wardrobe: Object.fromEntries(Object.entries(route.wardrobe).map(([k, { choices }]) => [k, choices.map(([id]) => id)])),
      expressions: { held: { ...ana.mix.held }, names: route.expressions, short_s: +(SHORT.come + SHORT.stay + SHORT.go).toFixed(2) },
      cues: actions().map((a) => ({ id: a.id, name: text(label(a)) })),
      settings: settings().map((s) => ({ id: s.id, name: text(label(s)), kind: kindOf(s), value: s.get(), ...(s.range ? { min: s.range[0], max: s.range[1] } : {}), ...(s.write ? { longest: s.write } : {}), ...(s.choices ? { choices: text(s.choices).map(([id]) => id) } : {}) })),
      view: route.view, slow: !!route.slow, says: ana.state.says ?? null,
    }),
    /** Does this request open the world again at another place? */
    moves: (a) => (a.place != null && a.place !== route.place) || (a.task != null && !!needs[a.task] && needs[a.task] !== route.place),
    /** All arguments are checked before the first one is done. */
    async steer(a) {
      const did = [], jobs = []
      if (a.task != null) { oneOf(a.task, tasks(), 'task'); jobs.push(async () => { await route.choose(a.task); if (!needs[a.task] && ana.state.name !== a.task) throw new Error('The task ' + a.task + ' did not load.'); did.push('task') }) }
      if (a.wear != null) {
        for (const [k, v] of Object.entries(a.wear)) oneOf(v, route.wardrobe[oneOf(k, Object.keys(route.wardrobe), 'garment')].choices.map(([id]) => id), k)
        jobs.push(async () => { await route.wear(a.wear); for (const [k, v] of Object.entries(a.wear)) if (ana.wearing[k] !== v) throw new Error('The clothes did not load.'); did.push('wear') })
      }
      if (a.expressions != null) {
        for (const [k, v] of Object.entries(a.expressions)) { oneOf(k, route.expressions, 'expression'); if (!(typeof v === 'number' && v >= 0 && v <= 1)) throw new Error('The amount of ' + k + ' must be 0 to 1.') }
        jobs.push(() => { route.express(a.expressions); route.onView?.(); did.push('expressions') })
      }
      const flash = a.expression ?? (a.emotion != null ? EMOTION[a.emotion] : null)
      if (a.expression != null) oneOf(a.expression, route.expressions, 'expression')
      if (flash) jobs.push(() => { ana.mix.flash(flash, a.size ?? 1); did.push('short expression ' + flash) })
      if (a.settings != null) for (const [k, v] of Object.entries(a.settings)) {
        const s = settings().find((x) => x.id === oneOf(k, settings().map((x) => x.id), 'setting')), kind = kindOf(s)
        if (kind === 'number' && !(typeof v === 'number' && v >= s.range[0] && v <= s.range[1])) throw new Error(k + ' must be a number from ' + s.range[0] + ' to ' + s.range[1] + '.')
        if (kind === 'switch' && typeof v !== 'boolean') throw new Error(k + ' must be true or false.')
        if (kind === 'text' && !(typeof v === 'string' && v.length <= s.write)) throw new Error(k + ' must be a text of at most ' + s.write + ' characters.')
        if (kind === 'choice') oneOf(String(v), text(s.choices).map(([id]) => id), k)
        jobs.push(() => { s.set(kind === 'choice' ? String(v) : v); route.onView?.(); did.push('setting ' + k) })
      }
      if (a.cue != null) { const act = actions().find((x) => x.id === oneOf(a.cue, actions().map((x) => x.id), 'cue')); jobs.push(async () => { await act.run(ana); did.push('cue ' + a.cue) }) }
      if (a.place != null) { oneOf(a.place, route.places.map(([id]) => id), 'place'); jobs.push(() => { route.move(a.place, a.task ?? ana.state.name); did.push('place') }) }
      if (!jobs.length) throw new Error('Ana takes task, place, wear, expressions, expression with size, emotion, settings or cue. list_characters with id ana gives the values.')
      if (a.task != null && a.cue != null) throw new Error('Give the cue after the task has changed: each task has its own cues.')
      if (a.task != null && a.settings != null) throw new Error('Give the settings after the task has changed: each task has its own settings.')
      for (const job of a.place != null ? jobs.slice(-1) : jobs) await job()
      return { done: did }
    },
  }
}
