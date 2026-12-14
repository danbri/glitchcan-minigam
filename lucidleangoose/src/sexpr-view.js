// Only the parser's exact number spans carry editing authority. This lexer
// supplies the colours, outline and cross-references for the original text.
const tokenPattern = /;[^\n]*|[:$]?"(?:[^"\\]|\\.)*"|[()[\]]|[^\s()[\]";]+/gu
const decode = (s) => (s.startsWith('"') ? JSON.parse(s) : s)
const sections = {
  params: 'Parameters',
  defs: 'Definitions',
  root: 'Output',
  camera: 'Camera',
  physics: 'Physics',
  rig: 'Rig',
  channels: 'Channels',
}
export function* syntaxTokens(text, numbers) {
  const stack = []
  const calls = new Map()
  let i = 0
  for (const { 0: raw, index: start } of text.matchAll(tokenPattern)) {
    const token = { start, end: start + raw.length }
    const parent = stack.at(-1)
    if (raw === '(' || raw === '[') {
      stack.push({ name: raw === '(' ? null : '[', keyOrigin: parent?.key })
      if (parent) parent.key = null
      continue
    }
    if (raw === ')' || raw === ']') {
      stack.pop()
      continue
    }
    if (raw[0] === ';') token.kind = 'comment'
    else if (parent?.name === null) {
      const name = (parent.name = decode(raw))
      const container = stack.at(-2)?.name
      token.kind = 'operator'
      if (stack.length === 1) token.anchor = ['Scene', 'scene']
      else if (stack.length === 2 && !parent.keyOrigin && Object.hasOwn(sections, name))
        token.anchor = ['Scene', name]
      else if (stack.length === 3 && (container === 'params' || container === 'defs')) {
        token.kind = 'name'
        token.anchor = [sections[container], name]
      }
    } else if (raw[0] === ':') {
      const key = decode(raw.slice(1))
      token.kind = 'keyword'
      if (parent) parent.key = key
      if (stack.length === 1 && key === 'channels') token.anchor = ['Scene', 'channels']
      else if (stack.length === 2 && parent?.name === 'map' && parent?.keyOrigin === 'channels')
        token.anchor = ['Channels', key]
    } else {
      if (numbers[i]?.start === start && numbers[i].end === token.end) {
        token.kind = 'number'
        token.literal = i++
      } else if (raw[0] === '$') {
        token.kind = 'variable'
        token.target = ['Parameters', decode(raw.slice(1))]
      } else if (parent?.name === 'ref' && ((!parent.hasArg && !parent.key) || parent.key === 'id')) {
        token.kind = 'variable'
        const name = decode(raw)
        token.target = ['Definitions', name]
        const number = (calls.get(name) ?? 0) + 1
        calls.set(name, number)
        token.anchor = ['Instances', name + ' · ' + number]
        const caption = stack
          .at(-2)
          ?.comment?.split(/ [–—-] /)[0]
          .trim()
        if (caption) token.caption = caption.slice(0, 48) + ' · ' + name
      } else token.kind = raw[0] === '"' ? 'string' : 'atom'
      if (parent) {
        if (parent.key === 'comment' && raw.startsWith('"')) parent.comment = decode(raw)
        parent.hasArg = true
        parent.key = null
      }
    }
    yield token
  }
}

// Use actual text nodes throughout. Selecting, copying and searching code
// reads the identical text returned by the S-expression exporter.
export function createSexprView({ code, jump, back, bindNumber }) {
  code.classList.add('sx-code')
  const history = []
  let numbers, selected, anchors, target
  const id = ([group, name]) => group + '/' + name
  function highlight(key) {
    selected?.classList.remove('sx-current')
    selected = anchors.get(key)
    selected?.classList.add('sx-current')
    target = selected ? key : ''
    jump.value = target
  }
  function scrollTo(el) {
    const bounds = code.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    code.scrollTop += rect.top - bounds.top - Math.max(12, code.clientHeight * 0.27)
    code.scrollLeft += rect.left - bounds.left - Math.min(code.clientWidth * 0.25, 62)
  }
  function visit(key) {
    if (!anchors.has(key)) return
    history.push([target, code.scrollLeft, code.scrollTop])
    if (history.length > 64) history.shift()
    back.disabled = false
    highlight(key)
    scrollTo(selected)
  }
  jump.onchange = () => visit(jump.value)
  back.onclick = () => {
    if (!history.length) return
    const [key, x, y] = history.pop()
    back.disabled = history.length === 0
    highlight(key)
    code.scrollTo(x, y)
  }
  code.addEventListener('click', (e) => {
    const link = e.target.closest('[data-jump]')
    if (link) visit(link.dataset.jump)
  })
  code.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.jump) {
      e.preventDefault()
      visit(e.target.dataset.jump)
    }
  })
  // Avoid allocating thousands of gesture handlers on a complex model.
  code.addEventListener(
    'pointerdown',
    (e) => {
      const el = e.target.closest('[data-literal]')
      if (el && !el.hasAttribute('data-scrub')) bindNumber(el, numbers[el.dataset.literal].slot)
    },
    true,
  )

  function render(text, locations) {
    numbers = locations
    const fragment = document.createDocumentFragment()
    const groups = new Map()
    anchors = new Map()
    const links = []
    let pos = 0
    for (const token of syntaxTokens(text, numbers)) {
      const el = document.createElement('span')
      el.className = 'sx-' + token.kind
      el.textContent = text.slice(token.start, token.end)
      if (token.start > pos) fragment.append(text.slice(pos, token.start))
      fragment.append(el)
      pos = token.end
      if (token.literal != null) {
        const slot = numbers[token.literal].slot
        if (slot.pointer === '/fieldVersion' || slot.pointer === '/meridianLayout/version') {
          el.title = 'Format version (read-only)'
        } else {
          el.dataset.literal = token.literal
          el.dataset.path = slot.path
        }
      }
      if (token.anchor) {
        const [group, name] = token.anchor
        const key = id(token.anchor)
        anchors.set(key, el)
        if (!groups.has(group)) {
          const opt = document.createElement('optgroup')
          opt.label = group
          groups.set(group, opt)
        }
        const label = group === 'Scene' ? (name === 'scene' ? 'Top' : sections[name] || name) : name
        groups.get(group).append(new Option(token.caption ?? label, key))
      }
      if (token.target) links.push([el, token.target])
    }
    for (const [el, [group, name]] of links) {
      let key = id([group, name])
      if (group === 'Parameters' && !anchors.has(key)) key = id(['Channels', name])
      if (!anchors.has(key)) continue
      el.dataset.jump = key
      el.title = 'Jump to ' + name
      el.setAttribute('role', 'link')
      el.tabIndex = 0
    }
    if (pos < text.length) fragment.append(text.slice(pos))
    const placeholder = new Option('Jump to…', '')
    placeholder.disabled = true
    jump.replaceChildren(
      placeholder,
      ...['Scene', 'Parameters', 'Definitions', 'Channels', 'Instances']
        .map((key) => groups.get(key))
        .filter(Boolean),
    )
    code.replaceChildren(fragment)
    highlight(target)
  }
  function mark(start, end, scroll = true) {
    for (const old of code.querySelectorAll('mark')) {
      const parent = old.parentNode
      old.replaceWith(old.textContent)
      parent.normalize()
    }
    if (start < 0 || end <= start) return
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT)
    const parts = []
    let at = 0
    while (at < end && walker.nextNode()) {
      const text = walker.currentNode
      const last = at + text.length
      if (last > start) parts.push([text, Math.max(start - at, 0), Math.min(end - at, text.length)])
      at = last
    }
    for (const [text, a, b] of parts) {
      const range = document.createRange()
      range.setStart(text, a)
      range.setEnd(text, b)
      range.surroundContents(document.createElement('mark'))
    }
    const first = code.querySelector('mark')
    if (scroll && first) scrollTo(first)
  }
  function reset() {
    numbers = anchors = selected = target = null
    history.length = 0
    back.disabled = true
    code.replaceChildren()
    jump.replaceChildren()
    code.scrollTo(0, 0)
  }
  reset()
  return { render, mark, reset }
}
