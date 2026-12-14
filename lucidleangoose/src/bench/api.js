// window.lucidGoose.bench: the measurement harness API. The runner loads only
// when it is used, so a normal page pays one small module.
// ?bench=<scenario> in the address starts a run at load. docs/bench-20261214.md.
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
    /** The text summary and the JSON, as "Copy results" gives them. */
    report: async () => (state.result ? (await load()).resultReport(state.result) : ''),
  }
  const id = new URLSearchParams(location.search).get('bench')
  if (id)
    api.run(id, { auto: true }).catch((e) => {
      state.status = 'error'
      state.error = String(e?.message || e)
    })
  return api
}
