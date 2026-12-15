// Drift City's guided flights on the engine (#titancity): the ship's computer flies you over the city and says what
// you are looking at, with the same words as a caption (so it works with the sound off). Drift's lines, recordings
// (public/titan/audio/computer/NN.mp3) and stops (drift-city/src/guide.js), as data and a small clock: the world
// gives `go(place)` (a glide to a place's view, find_places ids), `say(n)` (the caption and, with sound, the
// recording) and calls tick(dt). The four bars' stops of the full tour need the rooms (titan-rooms.js, section
// 11.11.2); a world without them (`rooms: false`) skips those stops.
// Docs: docs/titan-world-20261214.md, section 11.

export const GUIDE_LINES = [
  "Guided flight. I will take you over the city and tell you what you are looking at. Touch the screen to stop and look around; the tour waits for you.",
  "Below us is Lumen, the financial core. The tower with the ring is the tallest building in the city, about two hundred and sixty metres. Most of the city's money is managed here.",
  "The old town. The building with the glass dome is the Assembly Hall, where the city meets and votes. The long pools in front of it line the civic avenue.",
  "The Hive. Capsule homes, two hundred and forty metres tall, on the edge of the dorms. Most people in there seldom go out. They live, work and play under headsets. The boards on its walls sell tokes, the Hive's game credits.",
  "The pod fab, where the Hive's capsules are made. It runs on power beamed down from a station in orbit. The white line through the clouds is that beam. It runs day and night.",
  "Chinatown. Low buildings, tight streets, market stalls, and a lot of steam. The pagoda's lamps burn real flames, fed from an oxygen store that nobody has ever quite licensed.",
  "The Warmhouse. A bubble of warm Earth air, three hundred and forty metres across, held down by four cables. It floats because warm air is lighter than Titan's cold, dense air. Inside, people can take their helmets off.",
  "The spaceport, at the end of the harbour arm on Kraken Mare. Ships leave from here for Earth, and the Org pays the fare for anyone who goes. Few ships come the other way.",
  "About the airships. Every one of them is called Hindenburg. The first settlers thought that was funny: there is no oxygen in the air here, so nothing burns. The newest is number sixteen thirty-two.",
  "That is the end of the tour. You have control. To fly or walk to anything, press and hold on it.",
  "The full tour: the city from the air, and four of its bars from the inside. About eight minutes. Touch the screen to stop and look around; the tour waits for you.",
  "The signal tower. Its red lights, and the lights on the tallest masts, blink Morse code together. Tonight they send the Asters' words: ad astra per aspera.",
  "A round tower running Conway's Game of Life in its windows. Each window is a cell, coloured by how many neighbours it has, and a new generation comes four times a second. Watch the top of the tower: a glider gun there fires gliders down it.",
  "Ferry Street, in the neon quarter, at street level. Most of the city's bars are within a few streets of here.",
  "The Cold Tap: nine stools, a heater, a jukebox, and a price list older than the dome. One of the few places left where people talk face to face.",
  "The Low Orbit, by the spaceport. Ship crews drink here between shifts, and the Asters sit along the window to watch the launches.",
  "The Lantern Cellar, forty steps under Chinatown. The late jam here does not stop; players come and go, and the tune goes on.",
  "The jazz club at the centre of the Warmhouse. The air in here is Earth air, so people take their helmets off and hear the band with their own ears.",
  "One board in five on the Hive shows the Asters' poster, in katakana. The Asters will not say what it means.",
  "Standing stones on a rise outside the city. They are older than the city, and nobody agrees who put them there.",
];
// seconds, measured with ffprobe: the caption's time when the sound is off or blocked
export const GUIDE_DUR = [10.0, 13.3, 10.2, 17.2, 13.6, 14.1, 19.2, 11.8, 13.7, 8.1, 12.2, 13.8, 17.3, 7.2, 11.6, 9.8, 10.4, 9.4, 7.6, 7.4];

/** Drift's tours: each stop a place (its view) and the lines said there; stay: seconds to linger after the words. */
export const GUIDE_TOURS = Object.freeze({
  short: {
    intro: 0,
    end: 9,
    stops: [
      { place: 'giant_0', lines: [1] },
      { place: 'hall_steps', lines: [2] },
      { place: 'hive', lines: [3] },
      { place: 'fab', lines: [4] },
      { place: 'pagoda_3', lines: [5] },
      { place: 'warmhouse_below', lines: [6] },
      { place: 'spaceport_apron', lines: [7, 8] },
    ],
  },
  full: {
    intro: 10,
    end: 9,
    stops: [
      { place: 'giant_0', lines: [1] },
      { place: 'tower_0', lines: [11] },
      { place: 'roof_0', lines: [12], stay: 5 },
      { place: 'hall_steps', lines: [2] },
      { place: 'street_1', lines: [13] },
      { place: 'cold_tap', room: true, lines: [14], stay: 5 },
      { place: 'pagoda_3', lines: [5] },
      { place: 'lantern_cellar', room: true, lines: [16], stay: 7 },
      { place: 'hive', lines: [3, 18] },
      { place: 'fab', lines: [4] },
      { place: 'low_orbit_bar', room: true, lines: [15], stay: 5 },
      { place: 'spaceport_apron', lines: [7, 8] },
      { place: 'stones', lines: [19] },
      { place: 'warmhouse_below', lines: [6] },
      { place: 'warmhouse_club', room: true, lines: [17], stay: 7 },
    ],
  },
})
/**
 * Drift's Grand tour (src/expedition/titan.js TOUR; titan-space.js GRAND_TOUR): Titan's orbit, its destinations,
 * the Saturn system and home, a 9 s glide to each; the caption is the place's note (no recording: Drift's tour
 * showed the note as a hint). `note` stops take their text from the world (createGuide's note).
 */
export function grandTour(places) {
  return { intro: null, end: null, stops: places.map((place) => ({ place, note: true, fly: 9, stay: 6 })) }
}
/** Seconds of a glide between stops (titan-city.js go_to). */
export const GUIDE_FLY_S = 4

/**
 * A guided flight. go(place) starts a glide (false when the place is unknown: the stop is skipped); say(n) shows
 * line n (null to clear). rooms: whether the world has the bars' rooms. onEnd(name): a tour was heard to its end
 * (not called on stop()). State for the tools: { on, tour, stop, of }.
 */
export function createGuide({ go, say, rooms = false, onEnd = null, tours = {}, note = null }) {
  const G = { on: false, tour: null, name: '', stops: [], stop: -1, phase: '', queue: [], left: 0 }
  // a line: a recording's number (GUIDE_LINES), or { text } (a place's note: read at about 3 words a second)
  const talk = (n) => {
    if (n == null) return 0
    say(n)
    return typeof n === 'object' ? 2.5 + String(n.text).split(/\s+/).length / 3 : GUIDE_DUR[n] + 0.6
  }
  function next() {
    G.stop++
    if (G.stop >= G.stops.length) {
      G.phase = 'end'
      G.left = talk(G.tour.end)
      return
    }
    const s = G.stops[G.stop]
    // go() may return the flight's real length (the shared flight system lengthens a flight that would break its
    // comfort limits): the words keep to it
    const went = go(s.place, s.fly ?? GUIDE_FLY_S)
    if (!went) return next()
    const text = s.note ? note?.(s.place) : null
    G.queue = text ? [{ text }] : [...(s.lines ?? [])]
    G.phase = 'fly'
    G.left = (typeof went === 'number' ? went : (s.fly ?? GUIDE_FLY_S)) * 0.62
  }
  return {
    start(name = 'short') {
      const tour = GUIDE_TOURS[name] ?? tours[name]
      if (!tour) throw new RangeError('Unknown tour ' + name + '; ' + [...Object.keys(GUIDE_TOURS), ...Object.keys(tours)].join(', ') + '.')
      Object.assign(G, { on: true, tour, name, stops: tour.stops.filter((s) => rooms || !s.room), stop: -1, phase: 'intro', queue: [] })
      G.left = talk(tour.intro)
    },
    stop() {
      if (!G.on) return
      G.on = false
      G.phase = ''
      say(null)
    },
    tick(dt) {
      if (!G.on) return
      G.left -= dt
      if (G.left > 0) return
      if (G.phase === 'fly' || G.phase === 'talk') {
        // the words start as the view comes in to land (Drift: at 0.62 of the glide)
        if (G.queue.length) {
          G.phase = 'talk'
          G.left = talk(G.queue.shift())
          return
        }
        G.phase = 'dwell'
        G.left = G.stops[G.stop]?.stay ?? 1.5
        return
      }
      if (G.phase === 'intro' || G.phase === 'dwell') return next()
      if (G.phase === 'end') {
        const name = G.name
        this.stop()
        onEnd?.(name)
      }
    },
    get state() {
      return { on: G.on, tour: G.on ? G.name : null, stop: G.on ? Math.max(0, G.stop) + 1 : 0, of: G.stops.length, phase: G.phase }
    },
  }
}
