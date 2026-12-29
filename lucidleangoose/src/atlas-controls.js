import { setupAna } from './ana-controls.js'

const $ = (id) => document.getElementById('atlas-' + id)
const title = (k) => (k === 'ana' ? 'Ana' : k[0].toUpperCase() + k.slice(1))

export function setupAtlas(player, remember) {
  function mode(name) {
    const cache = player.stage?.atlas
    if (!cache) return
    cache.mode = name
    $('mode').value = cache.mode
    $('return').hidden = cache.mode === 'live'
    $('return').textContent = cache.mode === 'survey' ? 'Orbit recorded views' : 'Return to live'
    player.stillFrame = null
  }
  $('mode').onchange = (e) => mode(e.target.value)
  $('return').onclick = () => mode(player.stage?.atlas?.mode === 'survey' ? 'trail' : 'live')
  const showAna = setupAna(player, {
    live: () => mode('live'),
    setView: (name) => {
      $('view').value = name
      $('view').onchange({ target: $('view') })
    },
  })
  function show(world, q) {
    const route = world.atlas
    $('tools').hidden = !player.stage?.atlas
    $('return').hidden = true
    $('places').hidden = route?.id !== 'atlas'
    $('views').hidden = !route
    $('river').hidden = !route?.river
    const initial = q.get('surface') || new URLSearchParams(location.search).get('surface')
    mode(initial || 'live')
    // Drop closures holding resources from the last visit.
    for (const id of ['hour', 'tide', 'water']) $(id).oninput = null
    $('site').onchange = $('view').onchange = null
    const orchard = document.getElementById('orchard-actions')
    orchard.hidden = !route?.picking
    const again = document.getElementById('fruit-again')
    const wind = document.getElementById('fruit-wind')
    again.onclick = wind.onclick = null
    if (route?.picking) {
      let gust = false
      wind.setAttribute('aria-pressed', 'false')
      const wake = () => {
        mode('live')
        if (player.paused) document.getElementById('play').click()
      }
      again.onclick = () => {
        route.restart(gust ? 3.5 : 1)
        wake()
      }
      wind.onclick = () => {
        gust = !gust
        wind.setAttribute('aria-pressed', String(gust))
        route.picking.wind(gust ? 3.5 : 1)
        wake()
      }
      const phase = {
        survey: 'Looking',
        reach: 'Reaching',
        close: 'Gripping',
        pluck: 'Picking',
        lower: 'Carrying',
        open: 'Letting go',
        clear: 'Checking',
        rest: 'Resting',
      }
      route.onHarvest = (p) => {
        const place = document.getElementById('place')
        const text = p.count + ' / ' + p.fruit.length + ' · ' + phase[p.phase]
        if (place.textContent !== text) place.textContent = text
      }
    }
    showAna(route)
    if (!route) return
    function rememberView() {
      mode('live')
      q.delete('surface')
      // Ana's address is also written by her tasks and by the layer list: change only the view in it.
      if (route.ana) { q = new URLSearchParams(location.hash.split('?')[1]); q.set('view', route.view) }
      const hash = '#' + route.id + '?' + q
      history.replaceState(null, '', hash)
      remember(hash)
    }
    $('view').replaceChildren(...route.views.map((k) => new Option(title(k), k)))
    $('view').value = route.view
    $('view').onchange = (e) => {
      q.set('view', e.target.value)
      route.view = e.target.value
      route.onView?.()
      route.look?.({ face: 'face', voice: 'voice', hands: 'hands', trunk: 'trunk', feet: 'feet' }[route.view] ?? 'body')
      Object.assign(player.view, route.pose())
      rememberView()
      player.home()
    }
    if (route.id === 'atlas') {
      $('site').replaceChildren(...route.sites.map((s) => new Option(s.name, s.id)))
      $('site').value = route.site.id
      $('site').onchange = (e) => {
        for (const k of ['lat', 'lon', 'view']) q.delete(k)
        q.set('site', e.target.value)
        location.hash = route.id + '?' + q
      }
    }
    if (route.river) {
      const env = route.river
      for (const [id, key] of [
        ['hour', 'hour'],
        ['tide', 'phase'],
        ['water', 'wind'],
      ]) {
        const input = $(id)
        input.value = env[key]
        input.oninput = () => {
          env[key] = +input.value
          q.set(id, id === 'water' ? input.selectedOptions[0].text.toLowerCase() : input.value)
          rememberView()
          clock()
        }
      }
      function clock() {
        $('hour').parentElement.firstChild.textContent =
          new Date(env.hour * 3600000).toISOString().slice(11, 16) + ' UTC'
      }
      clock()
    }
  }
  return {
    show,
    mode,
    probe: (u, v) => player.stage?.atlas?.probe(u, v),
    get stats() {
      return player.stage?.atlas?.stats
    },
  }
}
