import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Story } from '../public/titan/ink/ink.js'
import { resolve, sep } from 'node:path'
import { assembleTitan } from '../scripts/expedition.mjs'

// Run the real city, Ink and navigation scripts without waiting for the
// renderer. A deliberately delayed Ink fetch reproduces switching worlds
// before the story panel finishes opening.
test(
  'Titan camera, venues, guided tours and both Ink episodes stay in sync',
  {
    skip: process.env.MERIDIAN_WEBGPU !== '1',
    timeout: 60000,
  },
  async () => {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    })
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 780 } })
      const root = resolve('public')
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      let waiting, unblock
      const firstLoad = new Promise((resolve) => {
        waiting = resolve
      })
      const resume = new Promise((resolve) => {
        unblock = resolve
      })
      const script = assembleTitan().replace(
        /init\(\)\.catch\(.*?\n/,
        'bridge.step = navStep; bridge.guideNext = guideNext;\n',
      )
      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (url.origin !== 'https://drift.test') return route.abort()
        if (url.pathname === '/')
          return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
        if (url.pathname === '/city.js')
          return route.fulfill({ contentType: 'text/javascript', body: script })
        const path = resolve(root, url.pathname.slice(1))
        if (!path.startsWith(root + sep) || !existsSync(path)) return route.abort()
        if (url.pathname.endsWith('lamplighter.json')) {
          waiting()
          await resume
        }
        return route.fulfill({ path })
      })
      await page.goto('https://drift.test/')
      await page.evaluate(async () => {
        const mod = await import('/city.js')
        document.body.innerHTML = mod.html
        const host = (window.host = {
          document,
          window,
          location: new URL(location.href),
          addEventListener: window.addEventListener.bind(window),
          requestAnimationFrame: window.requestAnimationFrame.bind(window),
          setInterval: window.setInterval.bind(window),
          setTimeout: window.setTimeout.bind(window),
          stop: 0,
        })
        mod.mount(host)
        window.city = host.api
        window.debugCity = host.debug
        window.stepCity = () => host.step(20, { dx: 0, dy: 0, move: 0, climb: 0, zoom: 0 })
        debugCity.gateEnter(false)
        document.getElementById('introSkipBtn').click()
      })
      await firstLoad
      await page.evaluate(() => city.jump('enceladus'))
      unblock()
      await page.waitForLoadState('networkidle')
      assert.deepEqual(
        await page.evaluate(() => [
          city.call('get_view').id,
          debugCity.TALE.on,
          debugCity.TALE.loading,
          debugCity.TALE.story,
          city.call('find_places').places.length,
          city.call('find_places', { scope: 'city' }).places.length,
          city.call('find_places', { scope: 'all' }).places.length,
        ]),
        ['enceladus', false, false, null, 24, 54, 78],
      )

      await page.evaluate(() => debugCity.taleLink('peraspera.fink.js'))
      await page.waitForFunction(() => debugCity.TALE.scene === 'street')
      const initial = await page.evaluate(() => {
        const { TALE: tale } = debugCity
        stepCity()
        return {
          here: tale.place,
          props: tale.props,
          clues: tale.hot,
          time: city.call('get_view').time,
          weather: debugCity.WX.forced,
        }
      })
      assert.equal(initial.here, 'street_1')
      assert.ok(initial.props.length >= 3 && initial.clues.length >= 1)
      await page.evaluate(() => debugCity.taleLink('episodes.fink.js'))
      await page.waitForFunction(() => debugCity.TALE.title === 'Drift city')
      await page.evaluate(() => {
        debugCity.taleChoose(1)
        debugCity.taleClose()
        debugCity.taleOpen()
      })
      await page.getByRole('button', { name: 'Go on' }).click()
      await page.waitForFunction(() => debugCity.TALE.title === 'Per Aspera')
      assert.deepEqual(
        await page.evaluate(() => {
          const { TALE: tale } = debugCity
          return {
            here: tale.place,
            props: tale.props,
            clues: tale.hot,
            time: city.call('get_view').time,
            weather: debugCity.WX.forced,
          }
        }),
        JSON.parse(JSON.stringify(initial)),
      )
      assert.equal(
        await page.evaluate(() => {
          debugCity.taleChoose(
            debugCity.TALE.story.currentChoices.findIndex((choice) => choice.text.includes('Cold Tap')),
          )
          stepCity()
          return city.call('get_view').venue
        }),
        'cold_tap',
      )
      assert.equal(
        await page.evaluate(() => {
          city.call('go_to', { place: 'Lantern Cellar' })
          stepCity()
          return city.call('get_view').venue
        }),
        'lantern_cellar',
      )
      assert.deepEqual(
        await page.evaluate(() => {
          const { TALE } = debugCity
          const closed = !TALE.on
          city.call('set_time', { time: 'day' })
          debugCity.taleOpen()
          stepCity()
          return [closed, city.call('get_view').venue, city.call('get_view').time]
        }),
        [true, 'cold_tap', 'night'],
      )
      await page.keyboard.press('t')
      assert.equal(await page.evaluate(() => debugCity.TALE.on), false)
      await page.keyboard.press('Shift+t')
      assert.notEqual(await page.evaluate(() => city.call('get_view').time), 'night')
      await page.keyboard.press('t')
      assert.equal(await page.evaluate(() => debugCity.TALE.on), true)
      const stops = await page.evaluate(() => {
        const matches = city.call('find_places', { scope: 'all' }).places
        return matches.map(({ id }) => city.call('go_to', { place: id, instant: true }))
      })
      assert.equal(stops.length, 78)
      for (const stop of stops) {
        assert.equal(stop.id, stop.found.id)
        assert.equal(stop.arriving, false)
      }
      assert.equal(stops.filter((p) => p.venue).length, 4)
      assert.deepEqual(
        await page.evaluate(() => {
          city.jump('ontario')
          city.call('start_tour', { route: 'full' })
          const visits = []
          for (let i = 0; i < 15; i++) {
            host.guideNext()
            stepCity()
            const venue = city.call('get_view').venue
            if (venue) visits.push(venue)
          }
          city.jump('rings')
          return [visits, debugCity.GUIDE.paused, debugCity.NAV.site.id, city.call('get_view').id]
        }),
        [['cold_tap', 'lantern_cellar', 'low_orbit_bar', 'warmhouse_club'], true, 'home', 'rings'],
      )
      await page.evaluate(() => {
        city.call('stop_tour')
        debugCity.taleLink('lamplighter.fink.js')
      })
      await page.waitForFunction(() => debugCity.TALE.scene === 'stall')
      assert.equal(await page.evaluate(() => debugCity.TALE.place), 'market_3')
      await page.evaluate(() => host.teardown())
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  },
)

// Replay visible choices in text-clue mode to reach all nine endings.

const addresses = new Set(
  JSON.parse(readFileSync(new URL('../src/expedition/places.json', import.meta.url))).map((p) => p.id),
)
const ferry = ['Look around', 'Take the ticket', 'Ask her to take you across']
const stones = ['Cross, and follow', 'Look around']
const decision = ['Follow the fliers into the forest', 'Decide what to do']
const vote = ['Tell them what you saw', 'Finish, and let them vote']
const lastSet = ['Ask her to play one last set', 'Go up to the Warmhouse', 'Ride up', 'Play the set']
const reunion = [
  'Look around',
  'Go down to the Lantern',
  'Look around',
  'Back to Ferry Street',
  'Take the tube',
  'Look around',
  'Back to Ferry Street',
  'Go to the emigration gate',
  'Give her the cracked',
  'Show her the setlist',
  'Hand her the other',
  ...lastSet,
]
const bar = ['Go into the Cold Tap', 'Thank her and go']
const alone = ['Ride up to the Warmhouse', 'Ride up', 'Play the set']
const endings = {
  lamplighter: {
    'WARM LAMPS': [
      ...ferry,
      'Find Dr Sato',
      'Look around',
      'Ask what the recording',
      'Go north-east',
      ...decision,
      'Leave it with the eggs',
      'Play Sato',
      ...vote,
    ],
    'THE QUIET KEEPING': [...ferry, ...stones, ...decision, 'Leave it with the eggs', ...vote],
    'COLD LAMPS': [
      'Go to the Assembly Hall',
      'Ask Obi about the vote',
      'See what Lumen',
      'Accept his offer',
      'Back to your stall',
      ...ferry,
      ...stones,
      ...decision,
      'Take the lamp-heart to Castellane',
    ],
    'THE SPOTLIGHT': [
      ...ferry,
      ...stones,
      'Back to the city',
      'Go to the radio dish',
      'Promise her the first',
      'Back to your stall',
      'Follow the fliers north-east',
      ...decision,
      'Signal Dr Sato',
    ],
  },
  peraspera: {
    'THE EMPTY CHAIR': [...bar, ...alone],
    'PASSAGE PAID': ['Look around', 'Go to the emigration gate', ...lastSet],
    'PER ASPERA': [...reunion, 'Play it inside'],
    'THE LOW NOTE': [...reunion, 'Open the deck hatch'],
    'THE COLD SET': [
      ...bar,
      'Take the tube',
      'Ask Dex about the Asters',
      'Back to Ferry Street',
      'Take the tube',
      'Ask Dex about the Org',
      'Back to Ferry Street',
      'Climb to',
      'Look under',
      'Back to Ferry Street',
      'Go to the signal tower',
      'Key the date',
      'Back to the booth',
      'Back to Ferry Street',
      'Think it over',
      'Back into the snow',
      ...alone,
    ],
  },
}

for (const [episode, routes] of Object.entries(endings)) {
  test(episode + ' reaches each ending through its choices and offers a restart', () => {
    const ink = readFileSync(
      new URL('../public/titan/story/' + episode + '.json', import.meta.url),
      'utf8',
    )
    for (const [ending, path] of Object.entries(routes)) {
      const story = new Story(ink)
      let outcome
      const advance = () => {
        while (story.canContinue) {
          const line = story.Continue()
          if (line.includes('THE END:')) outcome = line.trim()
          for (const tag of story.currentTags) {
            if (tag.startsWith('place:')) assert.ok(addresses.has(tag.slice(6).trim()), tag)
          }
        }
      }
      advance()
      for (const prefix of path) {
        const options = story.currentChoices.map((c) => c.text)
        const choice = options.findIndex((label) => label.startsWith(prefix))
        assert.notEqual(choice, -1, ending + ' expected ' + prefix + ' in ' + options.join(' | '))
        story.ChooseChoiceIndex(choice)
        advance()
      }
      assert.equal(outcome, 'THE END: ' + ending + '.')
      assert.equal(story.currentChoices[0].text, 'Play again')
      story.ChooseChoiceIndex(0)
      story.Continue()
      assert.ok(story.currentTags.includes('restart'))
    }
  })
}
