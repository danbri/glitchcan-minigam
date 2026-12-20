import { PLACED, placedLink } from './engine/placed-scenes.js'
import { films, studies, thumbnail } from '../scripts/picture-house/programme.mjs'
import './picture-house-entry.css'

const ID = 'picture-house'
const LABEL = 'Enter Picture House'
const STUDY = 'docs/studies/picture-house/'
const HOSTED = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/' + STUDY

function theatre() {
  const fromApp = /\/app\/(?:index\.html)?$/.test(location.pathname)
  const path = location.protocol === 'file:' || window.meridianResource ? HOSTED : (fromApp ? '../' : './') + STUDY
  return new URL(path, location.href)
}

export function installPictureHouseEntry({ player, container, rememberRoute }) {
  const dock = document.createElement('section')
  dock.id = 'dock-films'
  dock.setAttribute('aria-label', 'Picture House films')
  dock.hidden = true
  dock.innerHTML = `
    <div class="dock-reel">
      <button type="button" aria-label="Previous film"></button>
      <button type="button" id="dock-play">
        <span class="dock-frame" aria-hidden="true"></span>
        <span class="dock-caption" aria-live="polite" aria-atomic="true"><small></small><strong></strong></span>
      </button>
      <button type="button" aria-label="Next film"></button>
    </div>
    <div class="dock-links">
      <button type="button" id="enter-picture-house">${LABEL}</button>
      <button type="button" data-programme="films">${films.length} films</button>
      <button type="button" data-programme="studies">${studies.filter(item => item.id).length} studies</button>
    </div>`
  const [prev, play, next] = dock.querySelectorAll('.dock-reel button')
  const frame = play.querySelector('.dock-frame')
  container.append(dock)

  const onEarth1 = () => player.world?.body === 'earth-1' && !!player.world.moglob?.placed
  let sub = null, index = -1, pending = null

  function route(change) {
    let [path, query] = location.hash.split('?')
    // A crossing through Parkie can leave the original Earth address in the bar.
    if (path !== '#moglob' || new URLSearchParams(query).get('body') !== 'earth-1')
      [path, query] = placedLink(PLACED.find(entry => entry.id === ID)).split('?')
    const options = new URLSearchParams(query)
    if (options.get('panel') === 'cinema') options.delete('panel')
    if (change) {
      if (index === -1) options.delete('show')
      else options.set('show', films[index].id)
    }
    history.replaceState(history.state, '', path + '?' + options)
    rememberRoute(location.hash)
  }

  function enter(options) {
    if (!onEarth1()) return false
    route(false)
    const target = theatre()
    if (options) target.search = new URLSearchParams(options)
    location.assign(target)
    return true
  }

  function select(i, change = true) {
    index = i < -1 ? films.length - 1 : i >= films.length ? -1 : i
    const film = films[index]
    if (change) route(true)
    if (!film) {
      pending = null
      frame.replaceChildren()
      sub.projectPoster?.(null)
      play.setAttribute('aria-label', 'Live balance')
      play.querySelector('strong').textContent = 'Live balance'
      play.querySelector('small').textContent = 'Hampstead Heath · GPU'
      dock.dataset.ready = 'live'
      return
    }
    play.setAttribute('aria-label', 'Open ' + film.title + ', ' + film.time)
    play.querySelector('strong').textContent = film.title
    play.querySelector('small').textContent = 'Film ' + (index + 1) + ' / ' + films.length + ' · ' + film.time
    frame.replaceChildren()
    delete dock.dataset.ready
    const image = pending = new Image()
    image.alt = ''
    image.onload = image.onerror = () => {
      if (pending !== image || !sub) return
      pending = null
      const loaded = image.naturalWidth > 0
      sub.projectPoster?.(loaded ? image : null)
      if (loaded) {
        frame.append(image)
        dock.dataset.ready = film.id
      }
    }
    const name = thumbnail(film)
    image.src = window.meridianResource?.(STUDY + name) || new URL(name, theatre()).href
  }

  prev.onclick = () => select(index - 1)
  next.onclick = () => select(index + 1)
  function openScreen() {
    if (!onEarth1()) return false
    if (index >= 0) return enter({ film: films[index].id })
    route(false)
    location.assign(new URL('reflex.html', theatre()))
    return true
  }
  play.onclick = openScreen
  dock.querySelector('#enter-picture-house').onclick = () => enter()
  for (const tab of dock.querySelectorAll('[data-programme]'))
    tab.onclick = () => enter({ programme: tab.dataset.programme })

  function isEntrance(hit) {
    if (!onEarth1()) return false
    for (const root of [hit?.object, hit?.owner]) {
      for (let object = root; object; object = object.parent) {
        if (object.userData?.pictureHouse) return true
      }
    }
    return false
  }

  return {
    setFocus(focus) {
      const active = onEarth1() && focus?.id === ID ? focus.sub : null
      if (sub === active) return
      sub = active
      pending = null
      dock.hidden = !sub
      if (sub) {
        const show = new URLSearchParams(location.hash.split('?')[1]).get('show')
        select(films.findIndex(item => item.id === show), false)
      }
    },
    tap: (hit) => isEntrance(hit) && openScreen(),
    cardActions: (hit) => (isEntrance(hit) ? [{ label: LABEL, run: () => enter() }] : []),
    enter,
  }
}
