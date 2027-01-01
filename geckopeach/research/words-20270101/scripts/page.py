"""The page of page.sh: index.html of people-live-23 with the better words, persons womanask2 and manask2, new examples and texts, and a message if the page does not load.   python3 page.py <folder>"""
import sys
f = sys.argv[1] + '/index.html'; t = open(f).read()
def sub(a, b):
    global t; assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
def between(a, b, new):
    global t; assert t.count(a) == 1, (t.count(a), a); i = t.index(a); j = t.index(b, i + len(a)); t = t[:i] + new + t[j:]
between('<meta name="description"', '\n<link rel="icon"', '<meta name="description" content="A test build: the voices of Geckospeach say more words with the right sounds. They speak any English text live in your browser.">\n<title>Test build: more words said right, live</title>')
between('  <h1>', '  <p>Your browser makes the sound now', open(sys.path[0] + '/../data/page-top.html').read())
between('aria-describedby="error">', '</textarea>', 'aria-describedby="error">Siobhan re-entered the kitchen and whimpered, "Who\'d\'ve thought it?"')
between('      <label><input type="radio" name="person" value="womanask2" checked>', '      <p id="persons-note"', '''      <label><input type="radio" name="person" value="womanask2" checked> Woman</label>
      <label><input type="radio" name="person" value="manask2"> Man</label>
''')
between('      <ul class="plain" id="examples" role="list">', '    </section>', '''      <ul class="plain" id="examples" role="list">
        <li><button type="button">Siobhan re-entered the kitchen and whimpered, "Who'd've thought it?"</button></li>
        <li><button type="button">He used to keep the records of both houses in a separate notebook.</button></li>
        <li><button type="button">The latest updates to my résumé are in your emails.</button></li>
        <li><button type="button">We sometimes use the motorway, but the coastal road is pleasanter.</button></li>
        <li><button type="button">The footballer and the cricketer have organised a picnic.</button></li>
        <li><button type="button">Visit www.example.com, or call the UN office before 5 p.m. on Mon. 4 Jan.</button></li>
      </ul>
''')
between('    <p><strong>New test sentences:', '    <p>Small networks choose', open(sys.path[0] + '/../data/page-what.html').read())
sub('The dictionary comes from CMUdict (Carnegie Mellon University).', 'The dictionary comes from CMUdict (Carnegie Mellon University), and about 700 more words from the word lists of misaki (Apache 2.0).')
between('    <p><a href="https://github.com', '  </details>', '''    <p><a href="https://github.com/danbri/glitchcan-minigam/blob/wip/geckospeach-words2/geckopeach/research/words-20270101/README.md">The record of this work</a></p>
    <p class="back"><a href="../people-live-23/">The page before: louder short questions</a></p>
''')
# If a module does not load, the script of the page does not start. This older kind of script then tells it.
sub('<script type="module">\n', '''<script>
// This script needs no other file. It speaks up if the voice script below does not start.
function notLoaded(text) {
  document.getElementById('state').textContent = ''
  const error = document.getElementById('error')
  if (!/did not load/.test(error.textContent)) error.textContent = text
}
function late() {
  if (!window.pageStarted || /^Loading/.test(document.getElementById('state').textContent)) notLoaded('Loading takes long. Check the connection, then load the page again.')
}
setTimeout(late, 20000)
document.querySelector('.live').addEventListener('click', function (e) {
  setTimeout(late, 20000)
  if (!window.pageStarted && e.target.tagName === 'BUTTON') notLoaded('The page is not ready. Wait a moment and press again. If that does not help, load the page again.')
})
</script>
<script type="module" onerror="notLoaded('A part of this page did not load. Check the connection, then load the page again.')">
''')
sub("prepare()\n</script>", "prepare()\nwindow.pageStarted = true\ncomplain('')\nif (!$('state').textContent) show('Press Say. The Escape key also stops the sound.')\n</script>")
open(f, 'w').write(t)
