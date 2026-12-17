import { PLACED, placedLink } from './engine/placed-scenes.js'
import './picture-house-entry.css'

const ID = 'picture-house'
const LABEL = 'Enter Picture House'
const STUDY = 'docs/studies/picture-house/'
const HOSTED = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/' + STUDY

export function installPictureHouseEntry({ player, container, rememberRoute }) {
  const button = document.createElement('button')
  button.id = 'enter-picture-house'
  button.type = 'button'
  button.className = 'glass'
  button.textContent = LABEL
  button.hidden = true
  container.append(button)

  const onEarth1 = () => player.world?.body === 'earth-1' && !!player.world.moglob?.placed

  function enter() {
    if (!onEarth1()) return false
    const [route, query] = location.hash.split('?')
    const options = new URLSearchParams(query)
    if (route !== '#moglob' || options.get('body') !== 'earth-1') {
      // A crossing through Parkie can leave the original Earth address in the bar.
      history.replaceState(history.state, '', placedLink(PLACED.find((entry) => entry.id === ID)))
    } else if (options.get('panel') === 'cinema') {
      // Returning with Back should show the exterior instead of entering again.
      options.delete('panel')
      history.replaceState(history.state, '', route + '?' + options)
    }
    rememberRoute(location.hash)
    const fromApp = /\/app\/(?:index\.html)?$/.test(location.pathname)
    const target = location.protocol === 'file:' || window.meridianResource ? HOSTED : (fromApp ? '../' : './') + STUDY
    location.assign(target)
    return true
  }
  button.onclick = enter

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
      button.hidden = !(onEarth1() && focus?.id === ID)
    },
    tap: (hit) => isEntrance(hit) && enter(),
    cardActions: (hit) => (isEntrance(hit) ? [{ label: LABEL, run: enter }] : []),
    enter,
  }
}
