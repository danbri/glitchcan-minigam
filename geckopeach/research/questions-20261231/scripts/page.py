"""The page of page.sh: index.html of people-live-21 (master) without the room, with three persons, questions as examples and a new text.   python3 page.py <folder>"""
import sys
d = sys.argv[1]; f = d + '/index.html'; t = open(f).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i + len(a)); t = t[:i] + new + t[j:]
between('<meta name="description"', '\n<link rel="icon"', '<meta name="description" content="A test build: the voices of Geckospeach with questions that go up at the end. They speak any English text live in your browser.">\n<title>Test build: questions that go up, live</title>')
between('  <h1>', '  <p>Your browser makes the sound now', '''  <h1>Questions that go up at the end</h1>
  <p><strong>A trial of 31 December 2026. No person has judged these voices yet.</strong></p>
  <p><strong>Why:</strong> when you ask "Did you lock the back door?", your voice usually goes up at the end. Our woman went up in only about half of such questions. The others sounded like statements.</p>
  <p><strong>New:</strong> we measured more than 800 questions of about 200 real readers. In most of them the voice is low on the last strong word part, then goes up. Our woman and our man now do the same. Each question goes up by a different amount.</p>
  <p><strong>Question: does it sound like a person who asks?</strong> Press an example with "Woman, new questions", then the same one with "Woman, until now".</p>
  <p><strong>What does not change:</strong> statements, questions with a question word ("Where is my coat?") and the last part of a choice ("tea or coffee?"). There the voice still goes down.</p>
''')
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">Did you lock the back door?')
between('    <fieldset id="sounds"', '    <fieldset id="persons"', '')
between('      <label><input type="radio" name="person" value="mancalm" checked>', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="womanask" checked> Woman, new questions</label>
      <label><input type="radio" name="person" value="womandrift"> Woman, until now</label>
      <label><input type="radio" name="person" value="manask"> Man, new questions</label>
''')
between('      <ul class="plain" id="examples" role="list">', '    </section>', '''      <ul class="plain" id="examples" role="list">
        <li><button type="button">Is there any bread left in the kitchen?</button></li>
        <li><button type="button">Will your parents stay until Sunday?</button></li>
        <li><button type="button">Really? You sold the car?</button></li>
        <li><button type="button">It was cold last night, wasn't it?</button></li>
        <li><button type="button">Would you like to sit inside or in the garden?</button></li>
        <li><button type="button">I waited for you at the wrong entrance for half an hour.</button></li>
      </ul>
''')
between('    <summary>What did not pass', '    <p>Small networks choose', open(sys.path[0] + '/../data/what.html').read())
between('    <p><a href="https://github.com', '  </details>', '''    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-ask/geckopeach/research/questions-20261231/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-21/">The page before: the voice in a small room, or dry</a></p>
''')
# without the room the voice goes straight to the loudspeaker, as on people-live-19
between("import { Room }", "\nlet context", '')
between("let room = null", "let press", '')
sub("  Room.prepare()\n", ''); sub("const setRoom = () => room && (room.on = chosen('sound') === 'room')\n", ''); sub("    room ||= new Room(context)\n    setRoom()\n", ''); sub("NewVoice.create({ context, destination: room.input })", "NewVoice.create({ context })"); sub("$('sounds').addEventListener('change', setRoom)\n", '')
assert 'oom(' not in t and "'sound'" not in t; open(f, 'w').write(t)
import os; [os.remove(f'{d}/engine/{n}') for n in ('room.js', 'polish.js')]
