"""Bundle the WebGL walk and all 12 surface meshes into one offline HTML file."""
import base64
import json
import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[2] / 'docs/studies/05-figures'
base = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'
html = (root / 'stride.html').read_text()
html = re.sub(r'<a id="portable".*?</a>', '', html)
html = html.replace('href="stride.mp4" download', f'href="{base}docs/studies/05-figures/stride.mp4"')
html = html.replace('href="calf.mp4" download', f'href="{base}docs/studies/05-figures/calf.mp4"')
html = html.replace('href="carriers.html', f'href="{base}docs/studies/05-figures/carriers.html')
html = html.replace('href="../picture-house/', f'href="{base}docs/studies/picture-house/')
html = html.replace('href="../../../app/', f'href="{base}app/')
files = ['walk/cast.json'] + ['walk/' + p['name'] + '.bin' for p in json.loads((root / 'walk/cast.json').read_text())]
data = {f: base64.b64encode((root / f).read_bytes()).decode() for f in files}
js = (root / 'stride.js').read_text()
assert '</script' not in js.lower()
content = '<script id="localFiles" type="application/json">' + json.dumps(data) + '</script>'
content += '<script type="module">' + js + '</script>'
html = html.replace('<script type="module" src="stride.js"></script>', content)
assert 'id="localFiles"' in html
with zipfile.ZipFile(root / 'stride.zip', 'w') as archive:
    for name, text in [('Lucid-Goose-Inside-a-stride.html', html), ('THREE-LICENSE.txt', (root / 'THREE-LICENSE.txt').read_text())]:
        archive.writestr(zipfile.ZipInfo(name), text, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
