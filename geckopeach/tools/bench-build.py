"""Build the listening bench (geckopeach/bench/): the same words and sentences
from Geckopeach, eSpeak NG and CHIMERA, as small MP3 files, plus bench.json.
Needs: node, espeak-ng, ffmpeg, a built CHIMERA CLI (MIT, github.com/jamesondh/chimera-vocal-synth).

  python3 -I geckopeach/tools/bench-build.py all <intel-dir> <chimera-binary> [--asr asr.txt] [--whisper whisper.json]
      Render every column again (the first build; frozen columns are kept).
  python3 -I geckopeach/tools/bench-build.py freeze [--tag gecko-v1]
      Copy the current gecko-man/gecko-woman clips to <tag>-man/<tag>-woman and add them as frozen
      columns (no rendering). Do this BEFORE the engine changes are rendered.
  python3 -I geckopeach/tools/bench-build.py gecko <intel-dir> [--asr asr.txt] [--whisper whisper.json]
      Render only the current gecko-man/gecko-woman columns again (words from <intel-dir>, made by
      tools/intelligibility.mjs with the new engine; sentences rendered here). Other columns are kept.
  python3 -I geckopeach/tools/bench-build.py backends [--voice man] [--ids birch,glue,well]
      Render the sentences with the formant and hybrid backends (src/formant.js) as the columns
      gecko-formant-<voice> and gecko-hybrid-<voice>; other columns are kept.
  python3 -I geckopeach/tools/bench-build.py scores [--asr asr.txt] [--whisper whisper.json] [--label name]
      Only replace the machine scores in bench.json.

--judges takes a multi-judge WER table (JSON: label, sha, judges, augments, engines, wer[engine][judge][augment],
n[engine]; made by scoring every engine with several harness judges and augments) and adds it to bench.json under
'judges' (same label: replaced). --live names the build of the live gecko-man/gecko-woman columns (shown on the page).

--whisper takes the JSON of tools/whisper-score.py. Each call adds it to bench.json under its --label
(default: the date and model), so scores of the old and new engine can stand side by side.
<intel-dir> is the output of tools/intelligibility.mjs with the CHIMERA words added
(see the geckopeach skill, "Checks", and docs/geckopeach-landscape-20261215.md)."""
import argparse, json, os, re, shutil, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'bench', 'audio')
BENCH = os.path.join(ROOT, 'bench', 'bench.json')
SENTENCES = [
    ('hello', 'Hello, how are you today?'),
    ('birch', 'The birch canoe slid on the smooth planks.'),
    ('glue', 'Glue the sheet to the dark blue background.'),
    ('well', "It's easy to tell the depth of a well."),
    ('gnats', 'Seven quick gnats sat on a sunny hat.'),
]
GECKO = ['gecko-man', 'gecko-woman']
OTHERS = ['espeak', 'chimera-male', 'chimera-female']
NAMES = {'gecko-man': 'Gecko man', 'gecko-woman': 'Gecko woman', 'espeak': 'eSpeak NG',
         'chimera-male': 'CHIMERA male', 'chimera-female': 'CHIMERA female', 'librispeech': 'Real speech',
         'gecko-boy': 'Gecko boy', 'gecko-girl': 'Gecko girl',
         'gecko-formant-man': 'Gecko man, formant backend', 'gecko-hybrid-man': 'Gecko man, hybrid backend',
         'gecko-formant-woman': 'Gecko woman, formant backend', 'gecko-hybrid-woman': 'Gecko woman, hybrid backend',
         'espeak-f3': 'eSpeak NG (en-us+f3)'}
BACKENDS = ['formant', 'hybrid']

def mp3(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', '24000',
                    '-af', 'loudnorm=I=-20:TP=-2', '-b:a', '48k', dst], check=True)

def load():
    b = json.load(open(BENCH)) if os.path.exists(BENCH) else {'engines': [], 'items': [], 'asr': ''}
    b.setdefault('names', {})
    b.setdefault('whisper', [])
    b.setdefault('judges', [])
    return b

def save(b):
    # Frozen columns sit just left of the live column they copy, so A and B are neighbours.
    eng = [e for e in b['engines'] if e not in GECKO + OTHERS]
    order = []
    for g in GECKO:
        order += [e for e in eng if e.endswith(g[len('gecko'):]) and e not in order] + [g]
    order += [e for e in eng if e not in order] + OTHERS
    b['engines'] = [e for e in order if any(i['engine'] == e for i in b['items'])]
    for e, n in NAMES.items():
        b['names'].setdefault(e, n)
    for v in ['boy', 'girl']:
        b['names'].setdefault('gecko-v1-' + v, 'Gecko %s (v1)' % v)
    json.dump(b, open(BENCH, 'w'), indent=1)
    print(len(b['items']), 'clips;', ' '.join(b['engines']))

def words(intel, engines):
    items = []
    for m in json.load(open(os.path.join(intel, 'manifest.json'))):
        if m.get('kind') == 'sentence' or m['engine'] not in engines: continue
        rel = '%s/%s-%s.mp3' % (m['engine'], m['list'], m['word'].replace("'", ''))
        mp3(m['file'], os.path.join(OUT, rel))
        items.append({'kind': 'word', 'list': m['list'], 'text': m['word'], 'engine': m['engine'], 'src': 'audio/' + rel})
    return items

def sentences(engines, chimera=None, ids=None):
    items, tmp = [], tempfile.mkdtemp()
    def add(engine, sid, text, wav):
        rel = '%s/s-%s.mp3' % (engine, sid); mp3(wav, os.path.join(OUT, rel))
        items.append({'kind': 'sentence', 'id': sid, 'text': text, 'engine': engine, 'src': 'audio/' + rel})
    for sid, text in SENTENCES:
        if ids and sid not in ids: continue
        for e in engines:
            w = os.path.join(tmp, '%s-%s.wav' % (e, sid))
            if e.startswith('gecko-'):
                parts = e.split('-')  # gecko-<voice> or gecko-<backend>-<voice>
                args = [parts[2], parts[1]] if parts[1] in BACKENDS else [parts[1]]
                subprocess.run(['node', os.path.join(HERE, 'render.mjs'), text, w] + args, check=True, capture_output=True)
            elif e == 'espeak':
                subprocess.run(['espeak-ng', '-v', 'en-us', '-w', w, text], check=True)
            elif e.startswith('chimera-'):
                stem = w[:-4]
                subprocess.run([chimera, 'render', 'text', stem, text, e[len('chimera-'):]], check=True, capture_output=True)
            add(e, sid, text, w)
    return items

def scores(b, a):
    if a.asr:
        txt = open(a.asr).read()
        for x in a.rename:
            o, n = x.split('=', 1)
            txt = re.sub(r'(?m)^%s(?= )' % re.escape(o), n, txt)
        b['asr'] = txt
    if a.whisper:
        w = json.load(open(a.whisper))
        ren = dict(x.split('=', 1) for x in a.rename)
        w['summary'] = {ren.get(e, e): v for e, v in w['summary'].items()}
        w['conditions'] = {c: {ren.get(e, e): v for e, v in by.items()} for c, by in w.get('conditions', {}).items()}
        for r in w['rows']: r['engine'] = ren.get(r['engine'], r['engine'])
        label = a.label or '%s, Whisper %s' % (w.get('date', ''), w['model'])
        sent = {}
        for r in w['rows']:
            if r['kind'] == 'sentence' and r.get('cond', 'clean') == 'clean': sent.setdefault(r['engine'], []).append({'ref': r['ref'], 'hyp': r['hyp']})
        conds = {c: {e: round(v['sentences']['wer'], 4) for e, v in by.items() if 'sentences' in v}
                 for c, by in w.get('conditions', {}).items()}
        entry = {'label': label, 'model': w['model'], 'date': w.get('date'), 'summary': w['summary'],
                 'conditions': conds, 'sentences': sent}
        b['whisper'] = [x for x in b['whisper'] if x['label'] != label] + [entry]
    if a.judges:
        t = json.load(open(a.judges))
        b['judges'] = [x for x in b['judges'] if x['label'] != t['label']] + [t]
    if a.live:
        b['live'] = a.live

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['all', 'freeze', 'gecko', 'backends', 'scores'])
    ap.add_argument('--voice', default='man'); ap.add_argument('--ids', default='birch,glue,well')
    ap.add_argument('intel', nargs='?')
    ap.add_argument('chimera', nargs='?')
    ap.add_argument('--asr'); ap.add_argument('--whisper'); ap.add_argument('--label')
    ap.add_argument('--judges'); ap.add_argument('--live')
    ap.add_argument('--tag', default='gecko-v1')
    ap.add_argument('--rename', action='append', default=[],
                    help='old=new: file a score under another engine, e.g. gecko-man=gecko-v1-man')
    a = ap.parse_args()
    b = load()
    if a.cmd == 'freeze':
        for g in GECKO:
            tag = a.tag + g[len('gecko'):]
            src, dst = os.path.join(OUT, g), os.path.join(OUT, tag)
            if os.path.exists(dst): raise SystemExit(dst + ' exists; pick another --tag')
            shutil.copytree(src, dst)
            b['items'] += [dict(i, engine=tag, src=i['src'].replace('audio/%s/' % g, 'audio/%s/' % tag))
                           for i in b['items'] if i['engine'] == g]
            b['engines'].append(tag)
            b['names'][tag] = NAMES[g] + ' (' + a.tag[len('gecko-'):] + ')'
    elif a.cmd == 'gecko':
        new = words(a.intel, GECKO) + sentences(GECKO)
        b['items'] = [i for i in b['items'] if i['engine'] not in GECKO] + new
        for g in GECKO:
            if g not in b['engines']: b['engines'].append(g)
    elif a.cmd == 'backends':
        cols = ['gecko-%s-%s' % (k, a.voice) for k in BACKENDS]
        new = sentences(cols, ids=a.ids.split(','))
        b['items'] = [i for i in b['items'] if i['engine'] not in cols] + new
        for c in cols:
            if c not in b['engines']: b['engines'].append(c)
    elif a.cmd == 'all':
        keep = [i for i in b['items'] if i['engine'] not in GECKO + OTHERS]
        b['items'] = keep + words(a.intel, GECKO + OTHERS) + sentences(GECKO + OTHERS, a.chimera)
        b['engines'] = list(dict.fromkeys(b['engines'] + GECKO + OTHERS))
    scores(b, a)
    save(b)

if __name__ == '__main__':
    main()
