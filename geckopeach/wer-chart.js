// WER history chart: word error rate of the man and woman voices by engine commit, one panel per judge, with the
// bench's other engines as reference lines. One copy, used by details.html and wer-history.html.
//   import { mountWerChart } from './wer-chart.js'; mountWerChart(element, { base: './' })
// Data: wer-history.json, written by tools/wer-history.py. Styles: wer-chart.css. D3 7.9.2 vendored in vendor/
// (ISC, vendor/d3-LICENSE.txt), loaded on first use. Notes: the geckopeach skill, "Pages".
// Second part: naturalness (predicted MOS, tools/naturalness.py) of the current engine and the references, a dot
// plot per predictor, drawn when wer-history.json has a "naturalness" key.

const VOICES = ['man', 'woman']
// Reference groups: legend entry, dash pattern, short label in the plot.
const GROUPS = {
  espeak: { name: 'eSpeak NG', dash: '6 4', short: 'eSpeak' },
  chimera: { name: 'CHIMERA', dash: '2 3', short: 'CHIMERA' },
  formant: { name: 'formant backend', dash: '10 3 2 3', short: 'formant' },
  hybrid: { name: 'hybrid backend', dash: '12 3', short: 'hybrid' },
  real: { name: 'real speech', dash: '', short: 'real speech' },
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.onload = resolve
    s.onerror = () => reject(new Error('could not load ' + src))
    document.head.append(s)
  })
}

const el = (tag, attrs = {}, text) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
  if (text != null) e.textContent = text
  return e
}

// A table with a caption, in a box that scrolls to the side; the arrow keys scroll it too.
const tableIn = (d3, box, caption) => {
  const t = d3.select(box).append('div').attr('class', 'tablewrap').attr('tabindex', 0).attr('role', 'region').attr('aria-label', caption).append('table')
  t.append('caption').text(caption)
  return t
}
const refColor = (r) => (r.voice === 'mixed' ? 'var(--text-secondary)' : `var(--series-${r.voice})`)
const refLabel = (r) => `${GROUPS[r.kind]?.short || r.name}${r.voice === 'mixed' ? '' : ' ' + r.voice}`
const fmtT = (s) => s.slice(0, 10) + ' ' + s.slice(11, 16) + ' UTC'

export async function mountWerChart(root, { base = './' } = {}) {
  if (!window.d3) await loadScript(base + 'vendor/d3.v7.9.2.min.js')
  const d3 = window.d3
  const data = await (await fetch(base + 'wer-history.json', { cache: 'no-cache' })).json()
  root.classList.add('viz-root')
  root.textContent = ''
  const commits = data.commits
  const byS = Object.fromEntries(commits.map((c) => [c.sha, c]))
  const judges = Object.keys(data.judges)
  const kinds = [...new Set(data.references.map((r) => r.kind))].filter((k) => GROUPS[k])
  const shown = Object.fromEntries([...VOICES, ...kinds].map((k) => [k, true]))

  root.append(el('p', { class: 'sub' }, `Lower is better. Test: ${data.test}. Each point is one engine commit, in ` +
    'commit order. Dashed lines: other engines on the same test and judges, named in the key under each panel. Press a point or a key entry to hear it. The table under the charts has all numbers and a button for each clip.'))

  // legend: series and reference groups, as toggles
  const legend = el('div', { class: 'legend', role: 'group', 'aria-label': 'Show or hide series' })
  const swatch = (color, dash, dot) => `<svg aria-hidden="true" viewBox="0 0 26 12"><line x1="1" x2="25" y1="6" y2="6" ` +
    `stroke="${color}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` +
    (dot ? `<circle cx="13" cy="6" r="3.5" fill="${color}"/>` : '') + '</svg>'
  for (const k of [...VOICES, ...kinds]) {
    const b = el('button', { type: 'button', 'data-key': k, 'aria-pressed': 'true' })
    const isV = VOICES.includes(k)
    b.innerHTML = swatch(isV ? `var(--series-${k})` : 'var(--text-secondary)', isV ? '' : GROUPS[k].dash, isV)
    b.append(isV ? k : GROUPS[k].name + (k === 'real' ? ' (different sentences)' : ''))
    b.addEventListener('click', () => {
      shown[k] = !shown[k]
      b.setAttribute('aria-pressed', String(shown[k]))
      draw()
    })
    legend.append(b)
  }
  root.append(legend)

  // player: what a tap selected
  const player = el('div', { class: 'player' })
  const cap = el('div', { class: 'cap' }, 'No clip selected.')
  const audio = el('audio', { controls: '', preload: 'none', 'aria-label': 'The selected clip' })
  player.append(cap, audio)
  root.append(player)
  const play = (src, caption) => {
    cap.textContent = caption
    if (!src) { audio.removeAttribute('src'); return }
    audio.src = base + src
    audio.play().catch((e) => { if (e.name !== 'AbortError') cap.textContent = caption + ' The clip did not play.' })
  }

  const panels = el('div', { class: 'panels' })
  root.append(panels)
  const yMax = d3.max([...data.points, ...data.references], (d) => d.wer)

  function drawPanel(div, j) {
    div.textContent = ''
    div.append(el('h3', {}, data.judges[j]))
    const W = Math.max(300, Math.round(div.clientWidth || 360))
    const H = W < 500 ? 300 : 340
    const m = { t: 12, r: 82, b: 86, l: 40 }
    const svg = d3.select(div).append('svg').attr('class', 'chart').attr('width', W).attr('height', H)
      .attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', `Word error rate by commit, judge ${data.judges[j]}; table view below`)
    const tip = d3.select(div).append('div').attr('class', 'tip')
    const x = d3.scalePoint().domain(commits.map((c) => c.sha)).range([m.l, W - m.r]).padding(0.3)
    const y = d3.scaleLinear().domain([0, Math.ceil(yMax / 10) * 10]).range([H - m.b, m.t])
    svg.append('g').attr('class', 'grid').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(6).tickSize(-(W - m.l - m.r)).tickFormat(''))
    svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(6).tickFormat((v) => v + '%'))
    const every = Math.ceil(16 / x.step()) // labels that do not lie on each other; the table has them all
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).tickValues(commits.map((c) => c.sha).filter((s, i, a) => (a.length - 1 - i) % every === 0)).tickFormat((s) => byS[s].label))
      .selectAll('text').attr('transform', 'rotate(-55)').attr('text-anchor', 'end').attr('dx', '-0.4em').attr('dy', '0.3em')

    // reference lines, under the data; named in the key under the panel (in-plot labels collided with the series)
    const refs = data.references.filter((r) => r.judge === j && shown[r.kind] && (r.voice === 'mixed' || shown[r.voice]))
      .sort((a, b) => a.wer - b.wer)
    const rg = svg.append('g').attr('class', 'ref')
    for (const r of refs) {
      rg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(r.wer)).attr('y2', y(r.wer))
        .attr('stroke', refColor(r)).attr('stroke-dasharray', GROUPS[r.kind]?.dash || null)
    }
    // commit series
    const pts = {}
    for (const v of VOICES) {
      pts[v] = commits.map((c) => data.points.find((p) => p.commit === c.sha && p.voice === v && p.judge === j)).filter(Boolean)
      if (!shown[v]) continue
      const g = svg.append('g')
      g.append('path').datum(pts[v]).attr('fill', 'none').attr('stroke', `var(--series-${v})`).attr('stroke-width', 2)
        .attr('stroke-linejoin', 'round').attr('d', d3.line().x((d) => x(d.commit)).y((d) => y(d.wer)))
      g.selectAll('circle').data(pts[v]).join('circle').attr('cx', (d) => x(d.commit)).attr('cy', (d) => y(d.wer))
        .attr('r', 4).attr('fill', `var(--series-${v})`).attr('stroke', 'var(--surface-1)').attr('stroke-width', 2)
      const last = pts[v][pts[v].length - 1]
      if (last) g.append('text').attr('class', 'endlabel').attr('x', x(last.commit) + 8).attr('y', y(last.wer))
        .attr('dy', v === 'man' ? '0.9em' : '-0.3em').text(`${v} ${last.wer.toFixed(0)}%`)
    }
    const hair = svg.append('line').attr('class', 'hair').attr('y1', m.t).attr('y2', H - m.b).style('display', 'none')
    const hit = svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b)
      .attr('fill', 'transparent').style('cursor', 'pointer')

    const nearestCommit = (px) => commits.reduce((a, b) => (Math.abs(x(b.sha) - px) < Math.abs(x(a.sha) - px) ? b : a))
    const show = (ev) => {
      const [px] = d3.pointer(ev, svg.node())
      const c = nearestCommit(px)
      hair.style('display', null).attr('x1', x(c.sha)).attr('x2', x(c.sha))
      tip.style('display', 'block').html('')
      tip.append('div').append('b').text(c.label)
      tip.append('div').attr('class', 'm').text(`${c.sha} - ${fmtT(c.time)}`)
      for (const v of VOICES) {
        if (!shown[v]) continue
        const p = pts[v].find((q) => q.commit === c.sha)
        const row = tip.append('div')
        row.append('i').style('background', `var(--series-${v})`)
        row.append('span').text(v + ' ')
        row.append('span').attr('class', 'v').text(p ? p.wer.toFixed(1) + '%' : 'no voice')
      }
      tip.append('div').attr('class', 'm').text(c.subject.replace(/^geckopeach:\s*/, '').slice(0, 70))
      const left = x(c.sha), tw = tip.node().offsetWidth
      tip.style('left', Math.max(0, Math.min(W - tw, left + (left > W / 2 ? -tw - 10 : 10))) + 'px')
        .style('top', (m.t + 30) + 'px')
    }
    // a tap plays the nearest point (commit + voice) or the nearest reference line, whichever is closer
    const pick = (ev) => {
      show(ev)
      const [px, py] = d3.pointer(ev, svg.node())
      let best = null, bd = 1e9
      for (const v of VOICES) {
        if (!shown[v]) continue
        for (const p of pts[v]) {
          const dd = Math.hypot(x(p.commit) - px, y(p.wer) - py)
          if (dd < bd) { bd = dd; best = { p, v } }
        }
      }
      let rb = null, rd = 1e9
      for (const r of refs) { const dd = Math.abs(y(r.wer) - py); if (dd < rd) { rd = dd; rb = r } }
      if (rb && rd < 12 && rd < bd) playRef(rb)
      else if (best) {
        const c = byS[best.p.commit]
        play(c.samples?.[best.v], `Commit ${c.sha} "${c.label}", ${best.v} - ` +
          `${data.judges[j].replace(/ \(.*/, '')} ${best.p.wer.toFixed(1)}%. "${data.sample_text}"`)
      }
    }
    hit.on('pointermove', show).on('click', pick)
      .on('pointerleave', () => { hair.style('display', 'none'); tip.style('display', 'none') })

    // key: one button per reference line, lowest first; a tap plays its clip
    const key = d3.select(div).append('ul').attr('class', 'refkey').attr('aria-label', 'Reference lines')
    for (const r of refs) {
      const b = key.append('li').append('button').attr('type', 'button').on('click', () => playRef(r))
      b.html(`<svg aria-hidden="true" viewBox="0 0 26 12"><line x1="1" x2="25" y1="6" y2="6" stroke="${refColor(r)}" ` +
        `stroke-width="2" ${GROUPS[r.kind]?.dash ? `stroke-dasharray="${GROUPS[r.kind].dash}"` : ''}/></svg>`)
      b.append('span').text(refLabel(r) + ' ')
      b.append('span').attr('class', 'v').text(r.wer.toFixed(1) + '%')
      if (r.sentences === 'different') b.append('span').attr('class', 'm').text(' different sentences')
    }
    function playRef(r) {
      play(r.sample, `${r.name}${r.voice === 'mixed' ? '' : ', ' + r.voice} - ${data.judges[j].replace(/ \(.*/, '')} ` +
        `${r.wer.toFixed(1)}%${r.sentences === 'different' ? ' (different sentences)' : ''}. ` +
        (r.sample ? `"${r.sample_text}"` : 'No sample clip.'))
    }
  }

  const divs = judges.map((j) => {
    const d = el('section', { class: 'panel' })
    panels.append(d)
    return [d, j]
  })
  function draw() { for (const [d, j] of divs) drawPanel(d, j) }
  draw()
  let lastW = panels.clientWidth
  new ResizeObserver(() => { if (Math.abs(panels.clientWidth - lastW) > 8) { lastW = panels.clientWidth; draw() } }).observe(panels)

  // table view
  const det = el('details')
  det.append(el('summary', {}, 'Table of word errors, with a button for each clip'))
  const t = tableIn(d3, det, 'Word errors in percent, by commit')
  const cols = judges.flatMap((j) => VOICES.map((v) => [j, v]))
  const hr = t.append('thead').append('tr')
  for (const h of ['label', 'commit', 'time (UTC)', 'hear']) hr.append('th').attr('scope', 'col').text(h)
  for (const [j, v] of cols) hr.append('th').attr('scope', 'col').text(`${j} ${v}`)
  const tb = t.append('tbody')
  for (const c of commits) {
    const tr = tb.append('tr')
    tr.append('th').attr('scope', 'row').text(c.label); tr.append('td').text(c.sha); tr.append('td').text(fmtT(c.time))
    const hear = tr.append('td')
    for (const v of VOICES) {
      if (c.samples?.[v]) hear.append('button').attr('type', 'button').attr('aria-label', `Play ${v}, ${c.label}`).text(v)
        .on('click', () => play(c.samples[v], `Commit ${c.sha} "${c.label}", ${v}. "${data.sample_text}"`))
    }
    for (const [j, v] of cols) {
      const p = data.points.find((q) => q.commit === c.sha && q.voice === v && q.judge === j)
      tr.append('td').text(p ? p.wer.toFixed(1) : '-')
    }
  }
  const seen = new Set()
  for (const r of data.references) {
    if (seen.has(r.kind)) continue
    seen.add(r.kind)
    const tr = tb.append('tr')
    tr.append('th').attr('scope', 'row').text(GROUPS[r.kind]?.name || r.name)
    tr.append('td').text('reference')
    tr.append('td').text(r.sentences === 'different' ? 'different sentences' : 'same sentences')
    tr.append('td')
    for (const [j, v] of cols) {
      const q = data.references.find((s) => s.kind === r.kind && s.judge === j && (s.voice === v || s.voice === 'mixed'))
      tr.append('td').text(q ? q.wer.toFixed(1) : '')
    }
  }
  root.append(det)
  if (data.naturalness) mountNaturalness(root, data.naturalness, d3)
  const notes = el('p', { class: 'notes' })
  notes.textContent = 'References: ' + kinds.map((k) => {
    const r = data.references.find((q) => q.kind === k)
    return `${GROUPS[k].name}: ${r.note}`
  }).join('; ') + `. Sample sentence: "${data.sample_text}". Tool: ${data.tool}.`
  root.append(notes)
  return data
}

// Naturalness: one dot plot per predictor (UTMOS22, DNSMOS SIG), a row per system and voice, MOS 1-5 (higher is
// better), +- 1 standard error over clips. Only the current engine: no history yet.
const NAT_SHOWN = ['utmos22', 'dnsmos-sig']
function mountNaturalness(root, nat, d3) {
  const box = el('section', { class: 'natural' })
  box.append(el('h3', {}, 'Naturalness: ' + nat.title))
  box.append(el('p', { class: 'sub' }, `Engine ${nat.engine}. Test: ${nat.test}. Bars: +- 1 standard error.`))
  const panels = el('div', { class: 'panels' })
  box.append(panels)
  const rowsOf = (p) => {
    const g = nat.points.filter((q) => q.predictor === p)
      .map((q) => ({ label: `Gecko tube ${q.voice}`, voice: q.voice, mos: q.mos, se: q.se, gecko: true }))
    const short = (q) => q.kind === 'formant' || q.kind === 'hybrid' ? `Gecko ${q.kind} ${q.voice}`
      : q.kind === 'real' ? q.name.replace(/^real speech, (CMU )?/, '').replace(/ dev-clean.*/, '')
        : q.name.replace(/^eSpeak NG /, 'eSpeak ')
    const r = nat.references.filter((q) => q.predictor === p)
      .map((q) => ({ label: short(q), voice: q.voice, mos: q.mos, se: q.se,
        gecko: q.kind === 'formant' || q.kind === 'hybrid', diff: q.sentences === 'different' }))
    return [...g, ...r].sort((a, b) => b.mos - a.mos)
  }
  const preds = NAT_SHOWN.filter((p) => nat.predictors[p])
  function draw() {
    panels.textContent = ''
    for (const p of preds) {
      const div = el('section', { class: 'panel' })
      panels.append(div)
      div.append(el('h3', {}, `${p}: ${nat.predictors[p].name}`))
      const rows = rowsOf(p)
      const W = Math.max(300, Math.round(div.clientWidth || 360)), rh = 20
      const m = { t: 6, r: 44, b: 28, l: 140 }
      const H = m.t + m.b + rows.length * rh
      const svg = d3.select(div).append('svg').attr('class', 'chart').attr('width', W).attr('height', H)
        .attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', `Predicted MOS by system, ${p}; table below`)
      const x = d3.scaleLinear().domain([1, 5]).range([m.l, W - m.r])
      const y = (i) => m.t + i * rh + rh / 2
      svg.append('g').attr('class', 'grid').attr('transform', `translate(0,${H - m.b})`)
        .call(d3.axisBottom(x).ticks(4).tickSize(-(H - m.t - m.b)).tickFormat(''))
      svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(4))
      rows.forEach((r, i) => {
        const c = r.voice === 'mixed' ? 'var(--text-secondary)' : `var(--series-${r.voice})`
        svg.append('text').attr('class', 'rowlabel' + (r.gecko ? ' gecko' : '')).attr('x', m.l - 6).attr('y', y(i))
          .attr('dy', '0.35em').attr('text-anchor', 'end').text(r.label + (r.diff ? ' *' : ''))
        svg.append('line').attr('x1', x(r.mos - r.se)).attr('x2', x(r.mos + r.se)).attr('y1', y(i)).attr('y2', y(i))
          .attr('stroke', c).attr('stroke-width', 2)
        svg.append('circle').attr('cx', x(r.mos)).attr('cy', y(i)).attr('r', r.gecko ? 5 : 4)
          .attr('fill', r.diff ? 'var(--surface-1)' : c).attr('stroke', c).attr('stroke-width', 2)
        svg.append('text').attr('class', 'endlabel').attr('x', W - m.r + 6).attr('y', y(i)).attr('dy', '0.35em')
          .text(r.mos.toFixed(2))
      })
    }
  }
  draw()
  let lastW = panels.clientWidth
  new ResizeObserver(() => { if (Math.abs(panels.clientWidth - lastW) > 8) { lastW = panels.clientWidth; draw() } }).observe(panels)
  const lic = {}
  for (const [k, v] of Object.entries(nat.predictors)) (lic[v.licence] = lic[v.licence] || []).push(k)
  box.append(el('p', { class: 'notes' }, '* real speech on other sentences (open dot). Gecko = Geckospeach. Predictors: ' +
    Object.entries(lic).map(([l, ks]) => `${ks.join(', ')} (${l})`).join('; ') + `. Tool: ${nat.tool}.`))
  // table: every predictor
  const det = el('details')
  det.append(el('summary', {}, 'Naturalness table'))
  const t = tableIn(d3, det, 'Predicted naturalness by system and voice')
  const ps = Object.keys(nat.predictors)
  const hr = t.append('thead').append('tr')
  for (const h of ['system', 'voice', ...ps]) hr.append('th').attr('scope', 'col').text(h)
  const tb = t.append('tbody')
  const sys = [...nat.points.map((q) => ({ id: q.commit, name: 'Geckospeach tube', voice: q.voice, src: nat.points })),
    ...nat.references.map((q) => ({ id: q.engine, name: q.name, voice: q.voice, src: nat.references }))]
  const seen = new Set()
  for (const s of sys) {
    const k = s.id + s.voice
    if (seen.has(k)) continue
    seen.add(k)
    const tr = tb.append('tr')
    tr.append('th').attr('scope', 'row').text(s.name); tr.append('td').text(s.voice)
    for (const p of ps) {
      const q = s.src.find((v) => (v.commit || v.engine) === s.id && v.voice === s.voice && v.predictor === p)
      tr.append('td').text(q ? q.mos.toFixed(2) : '')
    }
  }
  box.append(det)
  root.append(box)
}
