import { createElement, LoaderCircle, Volume2, VolumeX } from 'lucide'

// These buttons own their scenes' audio sessions. The common transport forwards
// the original gesture and observes their state without opening a second graph.
// Patrol has a dragon too, so inspect the more specific capability first.
const channels = [
  ['patrol', 'patrol-sound'],
  ['dragon', 'dragon-sound'],
  ['speaker', 'portrait-sound'],
  ['whaleRun', 'whale-sound'],
  ['sparring', 'spar-sound'],
  ['rooks', 'rook-sound'],
  ['titanSound', 'titan-sound'],
]

export function sceneSound() {
  const button = document.getElementById('scene-sound')
  let source, glyph
  function paint() {
    const busy = !!source && (source.disabled || source.getAttribute('aria-busy') === 'true')
    const on = !busy && source?.getAttribute('aria-pressed') === 'true'
    button.hidden = !source
    button.disabled = busy
    button.setAttribute('aria-busy', String(busy))
    button.setAttribute('aria-pressed', String(on))
    // Keep the toggle's accessible name stable. Bramble's voice action also
    // starts a line, and its title can report a browser speech failure.
    button.title = busy
      ? 'Starting sound…'
      : source?.id === 'portrait-sound'
        ? source.title
        : on
          ? 'Mute sound'
          : 'Enable sound'
    button.setAttribute('aria-description', button.title)
    const next = busy ? LoaderCircle : on ? Volume2 : VolumeX
    if (glyph !== next) {
      glyph = next
      button.replaceChildren(createElement(glyph, { 'aria-hidden': 'true' }))
    }
  }
  const observer = new MutationObserver(paint)
  button.onclick = () => {
    if (!source || button.disabled) return
    // Rookstorm alone can unlock itself on a cast. Respect an explicit mute
    // from any scene for the rest of this visit, until the next sound gesture.
    document
      .getElementById('rook-sound')
      .toggleAttribute('data-user-muted', source.getAttribute('aria-pressed') === 'true')
    source.click()
    paint()
  }
  return {
    set(world) {
      observer.disconnect()
      source = null
      for (const [flag, id] of channels) {
        const control = document.getElementById(id)
        control.hidden = true
        if (!source && world[flag]) source = control
      }
      if (source)
        observer.observe(source, {
          attributes: true,
          attributeFilter: ['aria-pressed', 'aria-busy', 'disabled', 'title'],
        })
      paint()
    },
  }
}
