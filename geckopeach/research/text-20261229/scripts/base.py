"""What the engine and the losses need on a new machine: constants of the tubes, HuBERT base (sha256 checked by ci/sound/data.py), its spreads. No recording."""
import json, os, sys
C = os.path.dirname(os.path.abspath(__file__)) + '/../../../ci/sound'; sys.path.insert(0, C); sys.argv = ['data.py']
import data as D
[os.makedirs(p, exist_ok=True) for p in (D.DL, D.S + 'consts', D.S + 'data', D.W + 'signal/hubert')]; [json.dump(c, open(D.S + f'consts/{k}.json', 'w')) for k, c in json.load(open(C + '/kit/tubes.json')).items()]
open(D.W + 'signal/stats.npz', 'wb').write(open(C + '/kit/stats.npz', 'rb').read()); b = D.W + 'signal/hubert/pytorch_model.bin'
if not os.path.exists(b): os.symlink(D.get(D.HF + 'facebook/hubert-base-ls960/resolve/dba3bb02fda4248b6e082697eee756de8fe8aa8a/pytorch_model.bin', D.DL + '/hubert.bin', '062249fffb353eab67547a2fbc129f7c31a2f459faf641b19e8fb007cc5c48ad'), b)
print('base ready')
