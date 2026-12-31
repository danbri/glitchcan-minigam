"""The page of page.sh: index.html of people-live-20 with the choice of the sound (small room, dry), the four persons of ../data/persons.json and a shorter text.   python3 page.py <folder of engine.sh>"""
import sys
f = sys.argv[1] + '/index.html'; t = open(f).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i + len(a)); t = t[:i] + new + t[j:]
V = '20261231room1'; REC = 'https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-room/geckopeach/research/small-room-20261231/README.md'
between('<meta name="description"', '\n<link rel="icon"', '<meta name="description" content="A test build: the man and the woman of Geckospeach, dry or in a small room, with two melodies. They speak any English text live in your browser.">\n<title>Test build: a small room behind the voices, live</title>')
sub('legend { padding: 0 0.4rem; font-weight: 600; }\n', 'legend { padding: 0 0.4rem; font-weight: 600; }\ndetails { margin: 1.5rem 0; }\nsummary { display: list-item; padding: 0.7rem 0; font-size: 1.15rem; font-weight: 600; cursor: pointer; }\n')
between('  <h1>', '</header>', open(sys.path[0] + '/../data/head.html').read())
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">The village shop closes at noon on Wednesdays. Nobody remembers why. Visitors knock on the door, look at their watches, and walk away.')
between('    <fieldset id="persons"', '    <div class="row">\n      <button type="button" id="say"', '''    <fieldset id="sounds" aria-describedby="sounds-note">
      <legend>Sound</legend>
      <label><input type="radio" name="sound" value="room" checked> In a small room</label>
      <label><input type="radio" name="sound" value="dry"> Dry, no room</label>
      <p id="sounds-note" class="soft">You can change this while the voice speaks.</p>
    </fieldset>
    <fieldset id="persons" aria-describedby="persons-note">
      <legend>Person</legend>
      <label><input type="radio" name="person" value="mantunecalm" checked> Man, new melody</label>
      <label><input type="radio" name="person" value="mancalm"> Man, melody until now</label>
      <label><input type="radio" name="person" value="womantunedrift"> Woman, new melody</label>
      <label><input type="radio" name="person" value="womandrift"> Woman, melody until now</label>
      <p id="persons-note" class="soft">A change starts with the next press of Say.</p>
    </fieldset>
''')
between('      <p>One press puts the text', '    </section>', '''      <p>One press puts the text in the field and speaks it.</p>
      <ul class="plain" id="examples" role="list">
        <li><button type="button">I waited for you at the wrong entrance for half an hour.</button></li>
        <li><button type="button">Would you mind watering the tomatoes while we are away?</button></li>
        <li><button type="button">Our train stopped outside the city for no clear reason. After ten minutes the driver told us that there was a cow on the line. Everybody laughed. The cow, he said, was in no hurry at all.</button></li>
      </ul>
''')
between('    <section aria-labelledby="dials-h">', '      <p>1.00 is the normal', '    <details>\n      <summary>Speed and pitch</summary>\n')
sub('Put speed and pitch back</button>\n    </section>', 'Put speed and pitch back</button>\n    </details>')
between('  <section aria-labelledby="what-h">', '</main>', open(sys.path[0] + '/../data/what.html').read())
# the room
sub("import { $, newContext, show, tell, complain, dials, onEscape } from './engine/page.js'\n", f"import {{ $, newContext, show, tell, complain, dials, onEscape }} from './engine/page.js'\nimport {{ Room }} from './engine/room.js?v={V}'\n")
sub('let context = null\n', "let context = null\nlet room = null // between the voice and the loudspeaker: also makes the echo\n")
sub("  NewVoice.preload().then((s) => (speaker = s), () => {}) // a fault is told at the press\n", "  NewVoice.preload().then((s) => (speaker = s), () => {}) // a fault is told at the press\n  Room.prepare()\n")
sub("    if (context.state !== 'running') context.resume()\n", "    if (context.state !== 'running') context.resume()\n    room ||= new Room(context)\n    setRoom()\n")
sub("NewVoice.create({ context })", "NewVoice.create({ context, destination: room.input })")
sub("// While nothing sounds, the voice makes", "const setRoom = () => room && (room.on = chosen('sound') === 'room')\n// While nothing sounds, the voice makes")
sub("onEscape(stop)\n", "onEscape(stop)\n$('sounds').addEventListener('change', setRoom)\n")
t = t.replace('@REC@', REC); assert '@' not in t.replace('@media', ''), 'a mark is left'; open(f, 'w').write(t)
