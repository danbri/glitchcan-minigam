"""The page of page.sh: index.html of people-live-22 (master) with the persons womanask2, womanask, manask2, very short questions as examples and new texts.   python3 page.py <folder>"""
import sys
f = sys.argv[1] + '/index.html'; t = open(f).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i + len(a)); t = t[:i] + new + t[j:]
between('<meta name="description"', '\n<link rel="icon"', '<meta name="description" content="A test build: the voices of Geckospeach with louder very short questions. They speak any English text live in your browser.">\n<title>Test build: very short questions, live</title>')
between('  <h1>', '  <p>Your browser makes the sound now', '''  <h1>Very short questions, louder</h1>
  <p><strong>A trial of 31 December 2026. No person has judged these voices yet.</strong></p>
  <p><strong>Why:</strong> on the last page our voices learned to go up at the end of a question. But some questions of one to three words, such as "Yes?" and "Ready?", started too low. There the voice was very soft.</p>
  <p><strong>New:</strong> we measured very short questions of many real readers. They start near the usual pitch of the person, and they are as loud as other speech. Our woman and our man now do the same.</p>
  <p><strong>Question: is the short question clear enough, and does it sound like a person who asks?</strong> Press an example with "Woman, newest questions", then the same one with "Woman, until now".</p>
  <p><strong>What does not change:</strong> statements, and all questions of four words or more. In about one in four very short questions the change is large. In the others it is small.</p>
''')
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">Ready?')
between('      <label><input type="radio" name="person" value="womanask" checked>', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="womanask2" checked> Woman, newest questions</label>
      <label><input type="radio" name="person" value="womanask"> Woman, until now</label>
      <label><input type="radio" name="person" value="manask2"> Man, newest questions</label>
''')
between('      <ul class="plain" id="examples" role="list">', '    </section>', '''      <ul class="plain" id="examples" role="list">
        <li><button type="button">Ready?</button></li>
        <li><button type="button">Water?</button></li>
        <li><button type="button">Yes?</button></li>
        <li><button type="button">On foot?</button></li>
        <li><button type="button">I will take the big one. Honestly?</button></li>
        <li><button type="button">I left my umbrella on the train this morning.</button></li>
      </ul>
''')
between('    <p><strong>New test sentences:', '    <p>Small networks choose', open(sys.path[0] + '/../data/what.html').read())
between('    <p><a href="https://github.com', '  </details>', '''    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-ask2/geckopeach/research/questions2-20261231/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-22/">The page before: questions that go up at the end</a></p>
''')
open(f, 'w').write(t)
