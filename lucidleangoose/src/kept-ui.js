// The "progress kept" chip of Lucid Goose opened on its own (engine/kept-vars.js): where the achievements are kept
// (this browser, or nowhere: this visit only), with Show (the kept document) and Clear. It appears once something is
// kept. In a foafos world frame it draws nothing: the shell's line under the story says where (FoafKeep).
// Design: docs/pod-achievements-20261216.md.

import './kept-ui.css'

const WORDS = {
  browser: 'Progress saved in this browser',
  memory: 'Progress NOT saved: this visit only',
}

export function installKeptUI(kept) {
  if (!kept || kept.status().mode === 'shell') return null
  const chip = document.createElement('button')
  chip.type = 'button'
  chip.className = 'kept-chip'
  chip.hidden = true
  chip.setAttribute('aria-expanded', 'false')
  const panel = document.createElement('div')
  panel.className = 'kept-panel'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', 'Saved progress')
  panel.hidden = true
  panel.innerHTML =
    '<p class="kept-line" role="status"></p>' +
    '<p class="kept-what">Only game state is kept: achievements and gates (for example the righted map and the open gate). Nothing about you.</p>' +
    '<div class="kept-buttons"><button type="button" class="kept-show">Show</button>' +
    '<button type="button" class="kept-clear">Clear</button><button type="button" class="kept-close">Close</button></div>' +
    '<pre class="kept-doc" hidden></pre>'
  document.body.append(chip, panel)
  const $ = (s) => panel.querySelector(s)

  function draw() {
    const st = kept.status()
    const on = st.count > 0 || st.cleared
    if (chip.hidden === on) chip.hidden = !on
    chip.dataset.mode = st.mode
    chip.textContent = st.cleared && !st.count ? 'Progress cleared' : (WORDS[st.mode] ?? st.mode) + ' (' + st.count + ')'
    const why =
      st.mode === 'memory'
        ? ' This page cannot write to this browser\'s storage' + (st.error ? ' (' + st.error + ')' : '') + '.'
        : st.refused === 'newer-format'
          ? ' A copy from a newer version is here; it is left as it is, and nothing is written.'
          : ''
    $('.kept-line').textContent =
      (st.cleared && !st.count ? 'Saved progress deleted.' : (WORDS[st.mode] ?? st.mode) + ': ' + st.count + ' kept' + (st.saved ? ', last saved ' + st.saved.replace('T', ' ').slice(0, 19) + ' UTC' : '') + '.') + why
    if (!$('.kept-doc').hidden) $('.kept-doc').textContent = kept.document()
  }
  chip.onclick = () => {
    panel.hidden = !panel.hidden
    chip.setAttribute('aria-expanded', String(!panel.hidden))
    draw()
  }
  $('.kept-close').onclick = () => {
    panel.hidden = true
    chip.setAttribute('aria-expanded', 'false')
  }
  $('.kept-show').onclick = () => {
    const pre = $('.kept-doc')
    pre.hidden = !pre.hidden
    draw()
  }
  $('.kept-clear').onclick = () => {
    kept.clear()
    draw()
  }
  const timer = setInterval(draw, 1000)
  draw()
  return {
    state: () => ({ chip: chip.hidden ? null : chip.textContent, open: !panel.hidden, line: $('.kept-line').textContent }),
    dispose() {
      clearInterval(timer)
      chip.remove()
      panel.remove()
    },
  }
}
