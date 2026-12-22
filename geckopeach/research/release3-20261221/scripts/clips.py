"""Before/after clips from the confirm renders (seed 7): six fixed sentences of the fresh set (0, 25, 50, 75, 100, 125), MP3.
python3 clips.py <voice>:<name> ...   before = master 0507a5f5 with no knobs, after = the judged setting. Out: clips/."""
import json, os, subprocess, sys
import sets
S = os.environ.get('S', '/tmp/claude-0/s/771556418488/scratchpad/release3/conf') + '/fresh/'
C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'clips'); os.makedirs(C, exist_ok=True); I = [0, 25, 50, 75, 100, 125]
for a in sys.argv[1:]:
    v, n = a.split(':'); base = {'VOICES.%s.plan' % v: json.load(open(os.path.join(C, '..', 'specs/plan-master.json')))[v]}
    for lab, kn in (('before', base), ('after', json.load(open(S + n + '-s7/knobs.json')))):
        items = [{'text': sets.FRESH[i], 'voice': v, 'seed': 7, 'out': '%s/%s-%03d-%s.wav' % (C, v, i, lab)} for i in I]
        subprocess.run(['node', sets.GP + '/tools/render-batch.mjs'], input=json.dumps({'knobs': kn, 'items': items}) + '\n', text=True, check=True, stdout=subprocess.DEVNULL)
        for it in items: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', it['out'], '-ac', '1', '-ar', '24000', '-b:a', '64k', it['out'][:-4] + '.mp3'], check=True); os.remove(it['out'])
