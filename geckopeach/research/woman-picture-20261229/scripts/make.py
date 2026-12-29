"""The data files of the forms of forms.json: new-voice-<name of the sound>.json and .bin, with own networks for the picture and the mouth.
  python3 make.py <forms.json> <folder> [forms ...]
A form: { sound: { mix: { speaker of the network: weight }, real: the same for the filters over 7 kHz, sections, loud, hz }, person: { what stands in PEOPLE of new-voice.js } }. A form without `sound` uses the files of the page.
filters: a mix (sum 1) for the fixed filters only: microphone, hiss, breath, room. Without it they follow `mix`, also past its speakers: ../../woman-repair-20261229/README.md, section 5.
hz: the middle pitch of the speakers of the mix; their pulses are made for its periods, so at another pitch they get those periods. MOUTH: another file in the form of hear.npz (../../woman-mouth-20261229/scripts/pack.py). loud: folds() of ../../../tools/make-new-voice-data.py."""
import importlib.util, json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location('data', H + '/../../../tools/make-new-voice-data.py'); M = importlib.util.module_from_spec(s); s.loader.exec_module(M)
import numpy as np
HEAR, PIC, KINDS = os.environ.get('MOUTH', H + '/../nets/hear-0-leg2.npz'), os.environ.get('PICTURE', H + '/../nets/t-heart.npz'), H + '/../data/kinds.json'
SPK = json.loads(str(np.load(HEAR)['about']))['persons']; HER = 194.7  # her middle pitch, Hz: at 1.78 the folds have it
mix = lambda m: [float(m.get(p, 0)) for p in SPK]
def make(name, o, folder):
    assert abs(sum(o['mix'].values()) - 1) < 1e-6; voice, mouth, picture, releases = M.sound(HEAR, PIC, mix(o['mix']), o['sections'], mix(o['real']) if 'real' in o else None)
    if 'filters' in o: G, w = np.load(HEAR), np.array(mix(o['filters'])); assert abs(w.sum() - 1) < 1e-6; voice['colours'] = {k: M.num(w @ np.concatenate([G['g/' + a] for a in v], 1)) for k, v in dict(microphone=('eq', 'eq2'), breath=('ea',), hiss=('ef',), room=('el',)).items()}
    voice.update(pitch=round(1.78 * o['hz'] / HER, 4), folds=M.folds(voice, o['hz'], o['loud'])); M.save('new-voice-' + name, dict(about='Made by geckopeach/research/woman-picture-20261229/scripts/make.py, form as new-voice.json. Times, melody and picture learned from Kokoro-82M (Apache-2.0), voice af_heart, a synthetic woman; the mouth from the readers of CMU ARCTIC' + (' and from af_heart' if 'heart' in SPK else '') + '. No part of Kokoro and no recording is here.', voice=voice, mouth=mouth, picture=picture, timing=M.rhythm(M.WOMAN, M.WLENGTH, M.WHIGHER, KINDS), releases=releases), folder + '/')
if __name__ == '__main__':
    F = json.load(open(sys.argv[1])); os.makedirs(sys.argv[2], exist_ok=True)
    for n in sys.argv[3:] or [n for n in F if 'sound' in F[n]]: make(n, F[n]['sound'], sys.argv[2])
