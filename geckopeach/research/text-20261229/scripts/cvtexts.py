"""Free sentences (Common Voice, CC0) from the label files of the rhythm work.   python3 cvtexts.py <folder with michael-*.xz> <out.json> <h | c> <first file> <files> [most]
h = the sentences that T never learns (one in 20), c = the others."""
import glob, json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../ci/rhythm')
import pack
lab, out, kind, a, n, *most = sys.argv[1:]; o = {}
for f in sorted(glob.glob(lab + '/michael-*.xz'))[int(a):int(a) + int(n)]: o.update({r[0]: r[1] for r in pack.load(f)[1] if r[0][0] == kind})
o = dict(list(o.items())[:int(most[0])]) if most else o; json.dump(o, open(out, 'w')); print(len(o), 'texts')
