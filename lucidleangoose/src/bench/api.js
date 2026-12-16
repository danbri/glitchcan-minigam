// window.lucidGoose.bench: the measurement harness API. The runner loads only
// when it is used, so a normal page pays one small module.
// ?bench=<scenario> in the address starts a run at load. docs/bench-20261214.md.
import { abToggle, listToggles } from '../engine/ab-toggles.js'

export function benchApi(player) {
  const state = { status: 'idle', result: null, text: '', error: null }
  let runner = null
  const load = () => (runner ??= import('./runner.js'))
  const api = {
    get status() {
      return state.status
    },
    get result() {
      return state.result
    },
    get text() {
      return state.text
    },
    get error() {
      return state.error
    },
    /** The scenario list: id, route, about, warm-up and measured seconds. */
    scenarios: async () => (await load()).listScenarios(),
    /** The page address that runs a scenario; variant '' or 'gputime=split'. */
    url: async (id, variant = '') => (await load()).scenarioUrl(id, variant),
    /** Run a scenario here (moves the page first when its route differs). */
    run: async (id, options) => (await load()).run(player, state, id, options),
    /** The registered A/B switches (ab-toggles.js): name, about, on. */
    toggles: () => listToggles(),
    /** Set an A/B switch for scripts that compare pictures (scripts/half-field-browser.mjs); false if unknown. */
    setToggle(name, on) {
      const t = abToggle(name)
      if (!t) return false
      t.set(!!on)
      return true
    },
    /** Device-independent counts of the current frame state (scripts/bench.mjs --census and --gate). */
    census: async (options) => (await load()).census(player, options),
    /** The text summary and the JSON, as "Copy results" gives them. */
    report: async () => (state.result ? (await load()).resultReport(state.result) : ''),
  }
  const id = new URLSearchParams(location.search).get('bench')
  // ?bench=headset: the one-tap headset test (headset.js), not a page scenario.
  if (id === 'headset') {
    import('./headset.js').then((m) => (api.headset = m.start(player)))
    return api
  }
  if (id)
    api.run(id, { auto: true }).catch((e) => {
      state.status = 'error'
      state.error = String(e?.message || e)
    })
  return api
}
